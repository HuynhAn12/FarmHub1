import pool  from '../config/db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { ensureProfileColumns } from '../utils/userHelpers.js';
const SALT_ROUNDS = 10;

export async function changePassword(userId, password) {
  const hashed = await bcrypt.hash(password, SALT_ROUNDS);
  await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashed, userId]);
}

export async function getUserProfile(userId) {
  await ensureProfileColumns();
  const [rows] = await pool.query('SELECT id, username, fullname, email, phone_number as phone, dob, gender, avatar, role FROM users WHERE id = ? LIMIT 1', [userId]);
  return rows && rows[0];
}

export async function updateUserProfile(userId, data) {
  await ensureProfileColumns();
  const fields = [];
  const params = [];
  if (data.fullname !== undefined) { fields.push('fullname = ?'); params.push(data.fullname || null); }
  if (data.email !== undefined) { fields.push('email = ?'); params.push(data.email || null); }
  if (data.phone !== undefined) { fields.push('phone_number = ?'); params.push(data.phone || null); }
  if (data.dob !== undefined) { fields.push('dob = ?'); params.push(data.dob || null); }
  if (data.gender !== undefined) { fields.push('gender = ?'); params.push(data.gender || null); }
  if (data.avatarData !== undefined) { fields.push('avatar = ?'); params.push(data.avatarData || null); }
  if (fields.length === 0) return null;

  params.push(userId);
  const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
  await pool.query(sql, params);

  return getUserProfile(userId);
}