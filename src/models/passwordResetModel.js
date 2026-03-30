// models/passwordResetModel.js
import pool from '../config/db.js';

export async function ensureResetTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_resets (
      id INT AUTO_INCREMENT PRIMARY KEY,
      phone VARCHAR(64) NULL,
      code VARCHAR(32) NOT NULL,
      expires_at DATETIME NOT NULL,
      used TINYINT(1) DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
}

export async function createResetCode(phone, code) {
  return pool.query(
    'INSERT INTO password_resets (phone, code, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))',
    [phone, code]
  );
}

export async function getValidReset(phone, code) {
  const [rows] = await pool.query(
    'SELECT * FROM password_resets WHERE phone = ? AND code = ? AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
    [phone, code]
  );
  return rows[0];
}

export async function markResetUsed(id) {
  return pool.query('UPDATE password_resets SET used = 1 WHERE id = ?', [id]);
}