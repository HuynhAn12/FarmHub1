// controllers/auth/loginHandler.js
import pool from '../../config/db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { normalizeVnPhone } from '../utils/phoneUtils.js';

export async function loginUser(req, res) {
  try {
    const { usernameOrEmail, password } = req.body;
    if (!usernameOrEmail || !password) {
      return res.status(400).json({ message: 'Vui lòng nhập thông tin' });
    }
    // normalize input for phone lookup so local VN numbers starting with 0 match +84 in DB
    const phoneLookup = normalizeVnPhone(usernameOrEmail);
    console.log('loginUser: lookup using', { raw: usernameOrEmail, phoneLookup });
    // allow login by username or phone (normalized)
    const [rows] = await pool.query('SELECT * FROM users WHERE username = ? OR phone_number = ? LIMIT 1', [usernameOrEmail, phoneLookup]);
    const user = rows[0];
    if (!user) {
      console.log('loginUser: no user found for', usernameOrEmail);
      return res.status(401).json({ message: 'Tài khoản không tồn tại' });
    }

    // log user lookup for debugging (do not log sensitive data)
    console.log(`loginUser: found user id=${user.id} username=${user.username} phone=${user.phone_number}`);
    const match = await bcrypt.compare(password, user.password);
    console.log(`loginUser: bcrypt.compare result for user ${user.id}: ${match}`);
    if (!match) return res.status(401).json({ message: 'Mật khẩu không đúng' });

    // tạo JWT (include role)
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

    return res.json({ message: 'Đăng nhập thành công', token, user: { id: user.id, username: user.username, phone: user.phone_number, role: user.role } });
  } catch (err) {
    console.error('loginUser error', err);
    return res.status(500).json({ message: 'Lỗi server' });
  }
}
