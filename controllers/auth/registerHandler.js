// controllers/auth/registerHandler.js
import pool from '../../config/db.js';
import bcrypt from 'bcrypt';
import { normalizeVnPhone } from '../utils/phoneUtils.js';
import { tryEnsurePhoneColumn } from '../utils/dbHelpers.js';

const SALT_ROUNDS = 10;

export async function registerUser(req, res) {
  try {
    const { username, phone, password } = req.body;
    if (!username || !phone || !password) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin' });
    }

    // best-effort ensure phone column exists
    await tryEnsurePhoneColumn();

    // normalize phone to consistent +84 format if user entered local VN number
    const phoneNorm = normalizeVnPhone(phone);

    // check username/phone already exist
    const [exists] = await pool.query('SELECT id FROM users WHERE username = ? OR phone_number = ? LIMIT 1', [username, phoneNorm]);
    if (exists.length) {
      return res.status(409).json({ message: 'Tên đăng nhập hoặc số điện thoại đã tồn tại' });
    }

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const [result] = await pool.query('INSERT INTO users (username, phone_number, password) VALUES (?, ?, ?)', [username, phoneNorm, hashed]);

    return res.status(201).json({ message: 'Đăng ký thành công', userId: result.insertId });
  } catch (err) {
    console.error('registerUser error', err);
    return res.status(500).json({ message: 'Lỗi server' });
  }
}
