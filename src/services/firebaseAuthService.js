// services/firebaseAuthService.js
import { verifyFirebaseIdToken } from '../utils/firebaseAdmin.js';
import * as userModel from '../models/userModel.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const SALT_ROUNDS = 10;

function phoneVariants(p) {
  const s = String(p || '').trim();
  const v = new Set();
  if (!s) return [];
  v.add(s);
  const digits = s.replace(/\D/g, '');
  if (digits) v.add(digits);
  if (s.startsWith('+84')) { v.add('0'+s.slice(3)); v.add(s.slice(1)); }
  if (s.startsWith('0')) { v.add('+84'+s.slice(1)); v.add(s.slice(1)); }
  if (s.startsWith('84')) { v.add('+'+s); v.add('0'+s.slice(2)); }
  return Array.from(v);
}

export async function authenticateWithFirebase(idToken) {
  const decoded = await verifyFirebaseIdToken(idToken);
  const phone = decoded.phone_number;
  if (!phone) throw new Error('No phone number in token');

  const variants = phoneVariants(phone);
  const digitsOnly = phone.replace(/\D/g, '');
  
  let user = await userModel.findByPhoneOrUsername(variants, digitsOnly);
  if (!user) {
    const username = `u_${digitsOnly}`;
    const randomPass = Math.random().toString(36).slice(2,12) + Date.now();
    const hashed = await bcrypt.hash(randomPass, SALT_ROUNDS);
    user = await userModel.createUser({ username, phone, password: hashed });
  }

  const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
  return { token, user };
}