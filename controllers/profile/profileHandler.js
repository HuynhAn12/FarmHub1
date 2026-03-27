// controllers/profile/profileHandler.js
import pool from '../../config/db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { ensureProfileColumns } from '../utils/dbHelpers.js';

const SALT_ROUNDS = 10;

export async function getProfile(req, res) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return res.status(401).json({ message: 'Unauthorized' });
    const token = authHeader.split(' ')[1];
    let payload;
    try { payload = jwt.verify(token, process.env.JWT_SECRET); } catch (err) { return res.status(401).json({ message: 'Invalid token' }); }
    const userId = payload && payload.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    await ensureProfileColumns();
    const [rows] = await pool.query('SELECT id, username, fullname, email, phone_number as phone, dob, gender, avatar, role FROM users WHERE id = ? LIMIT 1', [userId]);
    if (!rows || rows.length === 0) return res.status(404).json({ message: 'User not found' });
    const user = rows[0];
    return res.json({ user });
  } catch (err) {
    console.error('getProfile error', err);
    return res.status(500).json({ message: 'Lỗi server' });
  }
}

export async function updateProfile(req, res) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return res.status(401).json({ message: 'Unauthorized' });
    const token = authHeader.split(' ')[1];
    let payload;
    try { payload = jwt.verify(token, process.env.JWT_SECRET); } catch (err) { return res.status(401).json({ message: 'Invalid token' }); }
    const userId = payload && payload.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const { fullname, email, phone, dob, gender, avatarData } = req.body || {};
    await ensureProfileColumns();

    // build update query dynamically
    const fields = [];
    const params = [];
    if (fullname !== undefined) { fields.push('fullname = ?'); params.push(fullname || null); }
    if (email !== undefined) { fields.push('email = ?'); params.push(email || null); }
    if (phone !== undefined) { fields.push('phone_number = ?'); params.push(phone || null); }
    if (dob !== undefined) { fields.push('dob = ?'); params.push(dob || null); }
    if (gender !== undefined) { fields.push('gender = ?'); params.push(gender || null); }
    if (avatarData !== undefined) { fields.push('avatar = ?'); params.push(avatarData || null); }

    if (fields.length === 0) return res.status(400).json({ message: 'No fields to update' });
    params.push(userId);
    const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
    const [result] = await pool.query(sql, params);

    // return updated profile
    const [rows] = await pool.query('SELECT id, username, fullname, email, phone_number as phone, dob, gender, avatar FROM users WHERE id = ? LIMIT 1', [userId]);
    return res.json({ message: 'Profile updated', user: rows && rows[0] });
  } catch (err) {
    console.error('updateProfile error', err);
    return res.status(500).json({ message: 'Lỗi server' });
  }
}

export async function changePasswordAuthenticated(req, res) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return res.status(401).json({ message: 'Unauthorized' });
    const token = authHeader.split(' ')[1];
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({ message: 'Invalid token' });
    }
    const userId = payload && payload.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const { password } = req.body;
    if (!password) return res.status(400).json({ message: 'password is required' });

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const [result] = await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashed, userId]);
    console.log(`changePasswordAuthenticated: updated userId=${userId}, affectedRows=${result.affectedRows || (result && result.affectedRows)}`);

    // sanity-check: fetch stored hash length
    try {
      const [checkRows] = await pool.query('SELECT id, phone_number, password FROM users WHERE id = ? LIMIT 1', [userId]);
      if (checkRows && checkRows[0]) {
        const stored = checkRows[0];
        console.log(`changePasswordAuthenticated: stored hash for id=${stored.id} length=${(stored.password||'').length} phone=${stored.phone_number}`);
      }
    } catch (e) {
      console.warn('changePasswordAuthenticated: post-update check failed', e && e.message);
    }

    return res.json({ message: 'Mật khẩu đã được cập nhật' });
  } catch (err) {
    console.error('changePasswordAuthenticated error', err);
    return res.status(500).json({ message: 'Lỗi server' });
  }
}
