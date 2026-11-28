const { pool } = require('../config/db');

/**
 * GET /api/staff/queue
 * View all WAITING tokens in the queue (staff view)
 * Sorted by priority (HIGH first) then by creation time (oldest first)
 */
const viewQueue = async (req, res, next) => {
  try {
    const [tokens] = await pool.query(
      `SELECT 
         t.id, t.token_number, t.priority, t.status, t.created_at,
         s.name AS service,
         u.name AS customer_name
       FROM tokens t
       JOIN services s ON t.service_id = s.id
       JOIN users u ON t.user_id = u.id
       WHERE t.status = 'WAITING'
       ORDER BY 
         CASE t.priority WHEN 'HIGH' THEN 1 ELSE 2 END ASC,
         t.created_at ASC`
    );

    return res.status(200).json({
      success: true,
      totalWaiting: tokens.length,
      data: tokens
    });

  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/staff/tokens/next
 * Staff calls the next token from the queue
 *
 * Queue logic (priority-based):
 * 1. HIGH priority tokens come first
 * 2. Within the same priority, oldest token is served first
 * 3. Only WAITING tokens are eligible
 */
const callNextToken = async (req, res, next) => {
  try {
    // Find the highest-priority + oldest WAITING token
    const [tokens] = await pool.query(
      `SELECT t.id, t.token_number, t.priority, t.service_id, s.name AS service
       FROM tokens t
       JOIN services s ON t.service_id = s.id
       WHERE t.status = 'WAITING'
       ORDER BY
         CASE t.priority WHEN 'HIGH' THEN 1 ELSE 2 END ASC,
         t.created_at ASC
       LIMIT 1`
    );

    if (tokens.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No tokens waiting in the queue.'
      });
    }

    const nextToken = tokens[0];

    // Mark this token as SERVING and record the called_at time
    await pool.query(
      "UPDATE tokens SET status = 'SERVING', called_at = NOW() WHERE id = ?",
      [nextToken.id]
    );

    return res.status(200).json({
      success: true,
      message: `Now serving token: ${nextToken.token_number}`,
      data: {
        tokenId: nextToken.id,
        tokenNumber: nextToken.token_number,
        service: nextToken.service,
        priority: nextToken.priority,
        status: 'SERVING'
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/staff/tokens/:id/serving
 * Mark a specific token as SERVING
 * (Used when staff manually selects a token to serve)
 */
const markServing = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [tokens] = await pool.query(
      'SELECT * FROM tokens WHERE id = ?',
      [id]
    );

    if (tokens.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Token not found.'
      });
    }

    const token = tokens[0];

    // Only WAITING tokens can be marked as SERVING
    if (token.status !== 'WAITING') {
      return res.status(400).json({
        success: false,
        message: `Token cannot be marked as SERVING. Current status: ${token.status}`
      });
    }

    await pool.query(
      "UPDATE tokens SET status = 'SERVING', called_at = NOW() WHERE id = ?",
      [id]
    );

    return res.status(200).json({
      success: true,
      message: 'Token marked as SERVING.',
      data: { tokenId: id, status: 'SERVING' }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/staff/tokens/:id/complete
 * Mark a token as COMPLETED (service finished)
 */
const completeToken = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [tokens] = await pool.query(
      'SELECT * FROM tokens WHERE id = ?',
      [id]
    );

    if (tokens.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Token not found.'
      });
    }

    const token = tokens[0];

    // Only SERVING tokens can be marked as COMPLETED
    if (token.status !== 'SERVING') {
      return res.status(400).json({
        success: false,
        message: `Token cannot be completed. Current status: ${token.status}. Only SERVING tokens can be completed.`
      });
    }

    await pool.query(
      "UPDATE tokens SET status = 'COMPLETED', completed_at = NOW() WHERE id = ?",
      [id]
    );

    return res.status(200).json({
      success: true,
      message: 'Token marked as COMPLETED.',
      data: { tokenId: id, status: 'COMPLETED' }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/staff/tokens/:id/skip
 * Skip a token (token is not served, moves to SKIPPED status)
 * Only WAITING or SERVING tokens can be skipped
 */
const skipToken = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [tokens] = await pool.query(
      'SELECT * FROM tokens WHERE id = ?',
      [id]
    );

    if (tokens.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Token not found.'
      });
    }

    const token = tokens[0];

    // Cannot skip a COMPLETED or already SKIPPED token
    if (token.status === 'COMPLETED' || token.status === 'SKIPPED') {
      return res.status(400).json({
        success: false,
        message: `Token cannot be skipped. Current status: ${token.status}`
      });
    }

    await pool.query(
      "UPDATE tokens SET status = 'SKIPPED' WHERE id = ?",
      [id]
    );

    return res.status(200).json({
      success: true,
      message: 'Token skipped.',
      data: { tokenId: id, status: 'SKIPPED' }
    });

  } catch (error) {
    next(error);
  }
};

module.exports = { viewQueue, callNextToken, markServing, completeToken, skipToken };
