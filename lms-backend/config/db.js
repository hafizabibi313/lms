// config/db.js
// MySQL connection pool — used by all models

const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host:               process.env.DB_HOST     || 'localhost',
  port:               process.env.DB_PORT     || 3306,
  user:               process.env.DB_USER     || 'root',
  password:           process.env.DB_PASSWORD || '',
  database:           process.env.DB_NAME     || 'lms_db',
  waitForConnections: true,
  connectionLimit:    10,       // max 10 connections at once
  queueLimit:         0,        // unlimited queue
  timezone:           'Z',      // store timestamps in UTC
  charset:            'utf8mb4' // supports emojis / Arabic text
});

// Test connection on startup
async function testConnection() {
  try {
    const conn = await pool.getConnection();
    console.log('✅  MySQL Connected — Database:', process.env.DB_NAME);
    conn.release();
  } catch (err) {
    console.error('❌  MySQL Connection Failed:', err.message);
    process.exit(1); // stop server if DB is unreachable
  }
}

testConnection();

module.exports = pool;
