const { pool } = require('../config/db');
const { generateTokenNumber } = require('../utils/tokenGenerator');
const { validationResult } = require('express-validator');

/**
 * POST /api/tokens
 * Customer creates a new token for a service
 *
 * Uses a MySQL transaction to safely generate token numbers.
 * If anything fails, the transaction is rolled back.
 */
const createToken = async (req, res, next) => {
  // Get a connection from the pool so we can use transactions
  const connection = await pool.getConnection();

  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      connection.release();
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { service_id, priority = 'NORMAL' } = req.body;
    const userId = req.user.id; // from JWT token (set by authMiddleware)

    // --- BEGIN TRANSACTION ---
    // We use a transaction here because:
    // 1. We COUNT existing tokens to generate the next token number
    // 2. Then we INSERT the new token
    // If two customers hit this endpoint at the same time, the transaction
    // prevents them from getting the same token number.
    await connection.beginTransaction();

    // Step 1: Check that the service exists and is active
    const [services] = await connection.query(
      'SELECT id, name, average_service_time FROM services WHERE id = ? AND is_active = TRUE',
      [service_id]
    );

    if (services.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({
        success: false,
        message: 'Service not found or is currently inactive.'
      });
    }

    const service = services[0];

    // Step 2: Generate the next token number (e.g., "A023")
    const tokenNumber = await generateTokenNumber(connection, service_id);

    // Step 3: Insert the new token into the database
    const [result] = await connection.query(
      `INSERT INTO tokens (token_number, user_id, service_id, priority, status) 
       VALUES (?, ?, ?, ?, 'WAITING')`,
      [tokenNumber, userId, service_id, priority]
    );

    // --- COMMIT TRANSACTION ---
    await connection.commit();

    return res.status(201).json({
      success: true,
      message: 'Token generated successfully.',
      data: {
        tokenId: result.insertId,
        tokenNumber,
        service: service.name,
        status: 'WAITING',
        priority
      }
    });

  } catch (error) {
    // --- ROLLBACK on error ---
    await connection.rollback();
    next(error);
  } finally {
    connection.release(); // Always release connection back to the pool
  }
};

/**
 * GET /api/tokens/my
 * Get all tokens belonging to the logged-in customer
 */
const getMyTokens = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [tokens] = await pool.query(
      `SELECT t.id, t.token_number, s.name AS service, t.priority, t.status, 
              t.created_at, t.called_at, t.completed_at
       FROM tokens t
       JOIN services s ON t.service_id = s.id
       WHERE t.user_id = ?
       ORDER BY t.created_at DESC`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      data: tokens
    });

  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/tokens/:id
 * Get a single token by ID (customer can only view their own token)
 */
const getTokenById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const [tokens] = await pool.query(
      `SELECT t.id, t.token_number, s.name AS service, t.priority, t.status, 
              t.created_at, t.called_at, t.completed_at
       FROM tokens t
       JOIN services s ON t.service_id = s.id
       WHERE t.id = ? AND t.user_id = ?`,
      [id, userId]
    );

    if (tokens.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Token not found.'
      });
    }

    return res.status(200).json({
      success: true,
      data: tokens[0]
    });

  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/tokens/:id/cancel
 * Customer cancels their token (only WAITING tokens can be cancelled)
 */
const cancelToken = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Find the token and make sure it belongs to this customer
    const [tokens] = await pool.query(
      'SELECT * FROM tokens WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (tokens.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Token not found.'
      });
    }

    const token = tokens[0];

    // Only WAITING tokens can be cancelled
    if (token.status !== 'WAITING') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a token with status: ${token.status}`
      });
    }

    // Mark the token as SKIPPED (cancelled by customer)
    await pool.query(
      "UPDATE tokens SET status = 'SKIPPED' WHERE id = ?",
      [id]
    );

    return res.status(200).json({
      success: true,
      message: 'Token cancelled successfully.'
    });

  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/tokens/:id/waiting-time
 * Calculate estimated waiting time for a token
 *
 * Formula: estimated waiting time = people ahead x average service time
 *
 * "People ahead" means tokens that will be served BEFORE this token:
 *   - All HIGH priority tokens (if this token is NORMAL)
 *   - Tokens with the same priority but created BEFORE this token
 */
const getWaitingTime = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Get token details along with service info
    const [tokens] = await pool.query(
      `SELECT t.id, t.token_number, t.service_id, t.priority, t.status,
              t.created_at, s.name AS service_name, s.average_service_time
       FROM tokens t
       JOIN services s ON t.service_id = s.id
       WHERE t.id = ?`,
      [id]
    );

    if (tokens.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Token not found.'
      });
    }

    const token = tokens[0];

    if (token.status !== 'WAITING') {
      return res.status(400).json({
        success: false,
        message: `Waiting time is only available for WAITING tokens. Current status: ${token.status}`
      });
    }

    // Count how many tokens are ahead of this one in the queue.
    // A token is "ahead" if:
    //   1. It has HIGH priority and the current token has NORMAL priority
    //   2. It has the same priority but was created before the current token
    const [aheadResult] = await pool.query(
      `SELECT COUNT(*) AS count FROM tokens
       WHERE service_id = ?
         AND status = 'WAITING'
         AND id != ?
         AND (
           (priority = 'HIGH' AND ? = 'NORMAL')
           OR (priority = ? AND created_at < ?)
         )`,
      [token.service_id, token.id, token.priority, token.priority, token.created_at]
    );

    const peopleAhead = aheadResult[0].count;
    const averageServiceTime = token.average_service_time;
    const estimatedWaitingTime = peopleAhead * averageServiceTime;

    return res.status(200).json({
      success: true,
      data: {
        tokenNumber: token.token_number,
        service: token.service_name,
        peopleAhead,
        averageServiceTime,         // in minutes
        estimatedWaitingTime        // in minutes
      }
    });

  } catch (error) {
    next(error);
  }
};

module.exports = { createToken, getMyTokens, getTokenById, cancelToken, getWaitingTime };
