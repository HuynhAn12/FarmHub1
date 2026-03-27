// controllers/utils/email.js
import nodemailer from 'nodemailer';

export function createTransporter() {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  return nodemailer.createTransport({
    host: host,
    port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

// dev endpoint: test SMTP config quickly (kept for backward compatibility)
export async function testSmtp(req, res) {
  try {
    const transporter = createTransporter();
    if (!transporter) return res.status(400).json({ ok: false, message: 'SMTP chưa được cấu hình (SMTP_HOST missing)' });
    const v = await transporter.verify();
    if (!v) return res.status(500).json({ ok: false, message: 'SMTP verify failed' });
    return res.json({ ok: true, message: 'SMTP OK' });
  } catch (err) {
    console.error('testSmtp error', err);
    return res.status(500).json({ ok: false, message: 'Lỗi khi kiểm tra SMTP', error: err && err.message });
  }
}
