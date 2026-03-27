// controllers/password/passwordResetHandler.js
import pool from '../../config/db.js';
import bcrypt from 'bcrypt';
import { createTwilioClient } from '../utils/twilio.js';
import { ensureResetTable } from '../utils/dbHelpers.js';

const SALT_ROUNDS = 10;

export async function sendPasswordReset(req, res) {
  try {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ message: 'Số điện thoại bắt buộc' });

    const phoneNorm = String(phone).trim();

    // check user exists (do not leak whether phone exists in response)
    const [rows] = await pool.query('SELECT id FROM users WHERE phone_number = ? LIMIT 1', [phoneNorm]);
    if (!rows || rows.length === 0) {
      console.log(`sendPasswordReset: request for non-existing phone ${phoneNorm}`);
      return res.json({ message: 'Nếu tài khoản tồn tại, mã xác nhận sẽ được gửi.' });
    }

    await ensureResetTable();
    const code = String(Math.floor(100000 + Math.random() * 900000)); // 6-digit
    await pool.query('INSERT INTO password_resets (phone, code, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))', [phoneNorm, code]);
    console.log(`sendPasswordReset: created reset code for ${phoneNorm} -> ${code}`);

    // try Twilio first
    const tw = createTwilioClient();
    // support either TWILIO_FROM or TWILIO_PHONE_NUMBER env names
    const twFrom = process.env.TWILIO_FROM || process.env.TWILIO_PHONE_NUMBER;
    const messageBody = `Mã xác nhận đặt lại mật khẩu của bạn là: ${code}. Mã có hiệu lực trong 15 phút.`;
    if (tw && twFrom) {
      try {
        await tw.messages.create({ body: messageBody, from: twFrom, to: phoneNorm });
        console.log(`sendPasswordReset: SMS sent to ${phoneNorm}`);
        return res.json({ message: 'Nếu tài khoản tồn tại, mã xác nhận sẽ được gửi.' });
      } catch (err) {
        console.error('Twilio send error', err);
        // fall through to return dev fallback
      }
    }

    // fallback: if no Twilio or send failed, include dev code in non-production
    console.log(`[dev] Password reset code for ${phoneNorm}: ${code}`);
    const resp = { message: 'Mã đã được tạo (dev mode). Kiểm tra console hoặc SMS.' };
    if (process.env.NODE_ENV !== 'production') resp.code = code;
    return res.json(resp);
  } catch (err) {
    console.error('sendPasswordReset error', err);
    return res.status(500).json({ message: 'Lỗi server' });
  }
}

export async function verifyReset(req, res) {
  try {
    const { phone, code } = req.body;
    if (!phone || !code) return res.status(400).json({ message: 'Số điện thoại và mã là bắt buộc' });
    await ensureResetTable();
    const [rows] = await pool.query('SELECT * FROM password_resets WHERE phone = ? AND code = ? AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1', [phone, code]);
    console.log('verifyReset attempt for', phone, 'code=', code, 'found=', (rows && rows.length) ? rows.length : 0);
    if (rows && rows.length) return res.json({ valid: true });
    return res.status(400).json({ valid: false, message: 'Mã không hợp lệ hoặc đã hết hạn' });
  } catch (err) {
    console.error('verifyReset error', err);
    return res.status(500).json({ message: 'Lỗi server' });
  }
}

export async function resetPassword(req, res) {
  try {
    const { phone, code, password } = req.body;
    if (!phone || !code || !password) return res.status(400).json({ message: 'Thiếu thông tin' });
    await ensureResetTable();
    const [rows] = await pool.query('SELECT * FROM password_resets WHERE phone = ? AND code = ? AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1', [phone, code]);
    console.log('resetPassword attempt for', phone, 'code=', code, 'found=', (rows && rows.length) ? rows.length : 0);
    if (!rows || rows.length === 0) return res.status(400).json({ message: 'Mã không hợp lệ hoặc đã hết hạn' });
    const resetRow = rows[0];

    // update users password
    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    await pool.query('UPDATE users SET password = ? WHERE phone_number = ?', [hashed, phone]);

    // mark reset used
    await pool.query('UPDATE password_resets SET used = 1 WHERE id = ?', [resetRow.id]);

    return res.json({ message: 'Đặt lại mật khẩu thành công' });
  } catch (err) {
    console.error('resetPassword error', err);
    return res.status(500).json({ message: 'Lỗi server' });
  }
}
