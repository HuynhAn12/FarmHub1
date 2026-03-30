// services/smsService.js
import twilio from 'twilio';

export function createTwilioClient() {
  try {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    if (!sid || !token) return null;
    return twilio(sid, token);
  } catch (err) {
    console.error('Twilio init error', err);
    return null;
  }
}

export async function sendSMS(to, message) {
  const client = createTwilioClient();
  const from = process.env.TWILIO_FROM || process.env.TWILIO_PHONE_NUMBER;
  if (!client || !from) return false;

  await client.messages.create({ body: message, from, to });
  return true;
}