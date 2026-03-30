// services/passwordResetService.js
import * as passwordResetModel from '../models/passwordResetModel.js';
import * as smsService from './smsService.js';
import bcrypt from 'bcrypt';

export async function generateAndSendCode(phone) {
  await passwordResetModel.ensureResetTable();

  const code = String(Math.floor(100000 + Math.random() * 900000)); // 6 chữ số
  await passwordResetModel.createResetCode(phone, code);

  // Gửi SMS
  try {
    await smsService.sendSMS(phone, `Mã xác nhận đặt lại mật khẩu của bạn là: ${code}. Mã có hiệu lực trong 15 phút.`);
    return { success: true };
  } catch (err) {
    console.error('SMS send failed', err);
    return { success: false, code }; // fallback dev
  }
}

export async function verifyCode(phone, code) {
  const resetRow = await passwordResetModel.getValidReset(phone, code);
  return !!resetRow;
}

export async function resetUserPassword(phone, code, password) {
  const resetRow = await passwordResetModel.getValidReset(phone, code);
  if (!resetRow) return false;

  const hashed = await bcrypt.hash(password, 10); // SALT_ROUNDS
  await pool.query('UPDATE users SET password = ? WHERE phone_number = ?', [hashed, phone]);
  await passwordResetModel.markResetUsed(resetRow.id);
  return true;
}