// utils/userHelpers.js
import  pool  from '../config/db.js';

export async function tryEnsurePhoneColumn() {
  try {
    await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_number VARCHAR(64) UNIQUE");
  } catch (err) {
    try { await pool.query("ALTER TABLE users ADD COLUMN phone_number VARCHAR(64) UNIQUE"); } catch(e){}
  }
}

export async function ensureProfileColumns() {
  try {
    await pool.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS fullname VARCHAR(255) NULL,
      ADD COLUMN IF NOT EXISTS email VARCHAR(255) NULL,
      ADD COLUMN IF NOT EXISTS dob DATE NULL,
      ADD COLUMN IF NOT EXISTS gender VARCHAR(32) NULL,
      ADD COLUMN IF NOT EXISTS avatar LONGTEXT NULL
    `);
  } catch (err) {
    try { await pool.query("ALTER TABLE users ADD COLUMN fullname VARCHAR(255) NULL"); } catch(e){}
    try { await pool.query("ALTER TABLE users ADD COLUMN email VARCHAR(255) NULL"); } catch(e){}
    try { await pool.query("ALTER TABLE users ADD COLUMN dob DATE NULL"); } catch(e){}
    try { await pool.query("ALTER TABLE users ADD COLUMN gender VARCHAR(32) NULL"); } catch(e){}
    try { await pool.query("ALTER TABLE users ADD COLUMN avatar LONGTEXT NULL"); } catch(e){}
  }
}