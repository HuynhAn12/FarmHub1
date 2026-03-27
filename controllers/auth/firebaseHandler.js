// controllers/auth/firebaseHandler.js
import pool from '../../config/db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { initFirebaseAdmin } from '../utils/firebase.js';
import { tryEnsurePhoneColumn } from '../utils/dbHelpers.js';
import { phoneVariants } from '../utils/phoneUtils.js';

const SALT_ROUNDS = 10;

export async function firebaseAuth(req, res) {
  try {
    const { idToken } = req.body;
    if (!idToken) return res.status(400).json({ message: 'idToken missing' });

    const adminSdk = initFirebaseAdmin();
    const decoded = await adminSdk.auth().verifyIdToken(idToken);
    // decoded contains phone_number and uid
    const phone = decoded.phone_number;
    if (!phone) return res.status(400).json({ message: 'No phone number in token' });

    // ensure phone column exists
    await tryEnsurePhoneColumn();

    const variants = phoneVariants(phone);
    // also try matching username equal to digits-only phone (some old accounts used that)
    const digitsOnly = phone.replace(/\D/g, '');

    // build parameterized IN query
    let user = null;
    if (variants.length) {
      const placeholders = variants.map(() => '?').join(',');
      const sql = `SELECT * FROM users WHERE phone_number IN (${placeholders}) LIMIT 1`;
      const [rows] = await pool.query(sql, variants);
      if (rows && rows.length) user = rows[0];
    }
    // fallback: try username = digitsOnly
    if (!user && digitsOnly) {
      const [rows2] = await pool.query('SELECT * FROM users WHERE username = ? LIMIT 1', [digitsOnly]);
      if (rows2 && rows2.length) user = rows2[0];
    }

    if (!user) {
      // create a local user record. username derived from phone to avoid clash.
      const username = `u_${phone.replace(/[^0-9]/g, '')}`;
      // generate a random password (not used) so DB constraints satisfied
      const randomPass = Math.random().toString(36).slice(2, 12) + Date.now();
      const hashed = await bcrypt.hash(randomPass, SALT_ROUNDS);
      const [ins] = await pool.query('INSERT INTO users (username, phone_number, password) VALUES (?, ?, ?)', [username, phone, hashed]);
      const [newRows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [ins.insertId]);
      user = newRows && newRows[0];
    }

    // create local JWT
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    return res.json({ message: 'Authenticated', token, user: { id: user.id, username: user.username, phone: user.phone_number } });
  } catch (err) {
    console.error('firebaseAuth error', err && err.stack ? err.stack : err);
    return res.status(500).json({ message: 'Lỗi xác thực Firebase', error: err && err.message });
  }
}
