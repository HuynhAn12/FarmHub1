// controllers/utils/twilio.js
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
