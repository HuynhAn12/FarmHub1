import pool from '../config/db.js';

export async function findByUsernameOrPhone(username, phone) {
  const [rows] = await pool.query(
    'SELECT * FROM users WHERE username = ? OR phone_number = ? LIMIT 1',
    [username, phone]
  );
  return rows[0];
}

export async function createUser(username, phone, password) {
  const [result] = await pool.query(
    'INSERT INTO users (username, phone_number, password) VALUES (?, ?, ?)',
    [username, phone, password]
  );
  return result.insertId;
}

export async function updatePassword(phone, password) {
  return pool.query(
    'UPDATE users SET password = ? WHERE phone_number = ?',
    [password, phone]
  );
}