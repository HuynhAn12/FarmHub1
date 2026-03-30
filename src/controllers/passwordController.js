import { normalizeVnPhone } from '../utils/phone.js';
import { sendSMS } from '../services/smsService.js';

export async function sendReset(req, res) {
  const phone = normalizeVnPhone(req.body.phone);

  const code = Math.floor(100000 + Math.random() * 900000);

  await sendSMS(phone, `Code: ${code}`);

  res.json({ message: 'Sent' });
}