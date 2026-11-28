const mysql = require('mysql2/promise');
require('dotenv').config();

// Create a connection pool
// A pool manages multiple connections so we do not create a new connection on every request
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'tokenx_db',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,     // max 10 simultaneous connections
  queueLimit: 0            // unlimited queue
});

// Test the connection when the server starts
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('? MySQL connected successfully');
    connection.release(); // always release the connection back to the pool
  } catch (error) {
    console.error('? MySQL connection failed:', error.message);
    process.exit(1); // exit the app if DB fails to connect
  }
}

module.exports = { pool, testConnection };
