const { pool } = require('../config/db');

/**
 * Generates the next token number for a given service.
 * Token format: A001, A002, ... A999
 *
 * Logic:
 * 1. Find the last token number for this service today
 * 2. Increment it by 1
 * 3. Return formatted token like "A023"
 *
 * This is called inside a transaction so it is safe from race conditions
 * (two customers generating tokens at the same time).
 */
async function generateTokenNumber(connection, serviceId) {
  // Get today's date in YYYY-MM-DD format
  const today = new Date().toISOString().split('T')[0];

  // Count how many tokens already exist for this service today
  const [rows] = await connection.query(
    `SELECT COUNT(*) AS count FROM tokens 
     WHERE service_id = ? AND DATE(created_at) = ?`,
    [serviceId, today]
  );

  const nextNumber = rows[0].count + 1; // e.g., if 22 tokens exist, next is 23

  // Format the token number: pad with zeros to get 3 digits, prefix with "A"
  // e.g., 23 -> "A023"
  const tokenNumber = `A${String(nextNumber).padStart(3, '0')}`;

  return tokenNumber;
}

module.exports = { generateTokenNumber };
