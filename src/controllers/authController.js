// controllers/authController.js
import { normalizeVnPhone } from '../utils/phone.js';
import * as userModel from '../models/userModel.js';
import * as authService from '../services/authService.js';
import * as passwordResetService from '../services/passwordResetService.js';
import * as firebaseAuthService from '../services/firebaseAuthService.js';

export async function registerUser(req, res) {
  try {
    const { username, phone, password } = req.body;
    if (!username || !phone || !password) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin' });
    }

    const phoneNorm = normalizeVnPhone(phone);

    const existing = await userModel.findByUsernameOrPhone(username, phoneNorm);
    if (existing) return res.status(409).json({ message: 'Tên đăng nhập hoặc số điện thoại đã tồn tại' });

    const userId = await authService.register(username, phoneNorm, password);
    return res.status(201).json({ message: 'Đăng ký thành công', userId });
  } catch (err) {
    console.error('registerUser error', err);
    return res.status(500).json({ message: 'Lỗi server' });
  }
}

export async function loginUser(req, res) {
  try {
    const { usernameOrEmail, password } = req.body;
    if (!usernameOrEmail || !password) return res.status(400).json({ message: 'Vui lòng nhập thông tin' });

    const phoneNorm = normalizeVnPhone(usernameOrEmail);

    const user = await userModel.findByUsernameOrPhone(usernameOrEmail, phoneNorm);
    if (!user) return res.status(401).json({ message: 'Tài khoản không tồn tại' });

    const token = await authService.login(user, password);
    if (!token) return res.status(401).json({ message: 'Mật khẩu không đúng' });

    return res.json({ message: 'Đăng nhập thành công', token, user: { id: user.id, username: user.username, phone: user.phone_number, role: user.role } });
  } catch (err) {
    console.error('loginUser error', err);
    return res.status(500).json({ message: 'Lỗi server' });
  }
}


export async function sendPasswordReset(req, res) {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ message: 'Số điện thoại bắt buộc' });

  const result = await passwordResetService.generateAndSendCode(phone);

  if (result.success) {
    return res.json({ message: 'Nếu tài khoản tồn tại, mã xác nhận sẽ được gửi.' });
  } else {
    // dev fallback
    const resp = { message: 'Mã đã được tạo (dev mode). Kiểm tra console hoặc SMS.' };
    if (process.env.NODE_ENV !== 'production') resp.code = result.code;
    return res.json(resp);
  }
}

export async function verifyReset(req, res) {
  const { phone, code } = req.body;
  if (!phone || !code) return res.status(400).json({ message: 'Số điện thoại và mã là bắt buộc' });

  const valid = await passwordResetService.verifyCode(phone, code);
  if (valid) return res.json({ valid: true });
  return res.status(400).json({ valid: false, message: 'Mã không hợp lệ hoặc đã hết hạn' });
}

export async function resetPassword(req, res) {
  const { phone, code, password } = req.body;
  if (!phone || !code || !password) return res.status(400).json({ message: 'Thiếu thông tin' });

  const success = await passwordResetService.resetUserPassword(phone, code, password);
  if (success) return res.json({ message: 'Đặt lại mật khẩu thành công' });
  return res.status(400).json({ message: 'Mã không hợp lệ hoặc đã hết hạn' });
}


export async function firebaseAuth(req, res) {
  try {
    const { idToken } = req.body;
    if (!idToken) return res.status(400).json({ message: 'idToken missing' });

    const { token, user } = await firebaseAuthService.authenticateWithFirebase(idToken);
    return res.json({ message: 'Authenticated', token, user });
  } catch (err) {
    console.error('firebaseAuth error', err);
    return res.status(500).json({ message: 'Lỗi xác thực Firebase', error: err.message });
  }
}