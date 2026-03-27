// controllers/utils/dbHelpers.js
import pool from '../../config/db.js';

// helper: attempt to add phone_number column if missing (best-effort)
export async function tryEnsurePhoneColumn() {
  try {
    await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_number VARCHAR(64) UNIQUE");
  } catch (err) {
    // some MySQL versions don't support IF NOT EXISTS on ADD COLUMN; ignore error
    try {
      // fallback: try simple add without IF NOT EXISTS
      await pool.query("ALTER TABLE users ADD COLUMN phone_number VARCHAR(64) UNIQUE");
    } catch (e) {
      // ignore - schema migration can be done manually if needed
    }
  }
}

// Helper: ensure password_resets table exists and has phone column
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

// Ensure profile-related columns exist (best-effort)
export async function ensureProfileColumns() {
  try {
    await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS fullname VARCHAR(255) NULL, ADD COLUMN IF NOT EXISTS email VARCHAR(255) NULL, ADD COLUMN IF NOT EXISTS dob DATE NULL, ADD COLUMN IF NOT EXISTS gender VARCHAR(32) NULL, ADD COLUMN IF NOT EXISTS avatar LONGTEXT NULL");
  } catch (err) {
    try {
      await pool.query("ALTER TABLE users ADD COLUMN fullname VARCHAR(255) NULL");
    } catch (e) {}
    try { await pool.query("ALTER TABLE users ADD COLUMN email VARCHAR(255) NULL"); } catch(e){}
    try { await pool.query("ALTER TABLE users ADD COLUMN dob DATE NULL"); } catch(e){}
    try { await pool.query("ALTER TABLE users ADD COLUMN gender VARCHAR(32) NULL"); } catch(e){}
    try { await pool.query("ALTER TABLE users ADD COLUMN avatar LONGTEXT NULL"); } catch(e){}
  }
}
