// controllers/userController.js
import pool from '../config/db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import twilio from 'twilio';
dotenv.config();

const SALT_ROUNDS = 10;

// Normalize Vietnamese phone numbers for storage
function normalizeVnPhone(p) {
  const s = String(p || '').trim();
  if (!s) return s;
  // if starts with 0, convert to +84...
  if (s.startsWith('0')) return '+84' + s.slice(1);
  // if already E.164, keep as-is
  if (s.startsWith('+')) return s;
  // if starts with 84 (no +), add +
  if (s.startsWith('84')) return '+' + s;
  return s;
}

// helper: attempt to add phone_number column if missing (best-effort)
async function tryEnsurePhoneColumn() {
  try {
    await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_number VARCHAR(64) UNIQUE");
  } catch (err) {
    // some MySQL versions don't support IF NOT EXISTS on ADD COLUMN; ignore error
    try {
      // fallback: try simple add without IF NOT EXISTS
      await pool.query("ALTER TABLE users ADD COLUMN phone_number VARCHAR(64) UNIQUE");
    } catch (e) {
      // ignore - schema migration can be done manually if needed
    }
  }
}

export async function registerUser(req, res) {
  try {
    const { username, phone, password } = req.body;
    if (!username || !phone || !password) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin' });
    }

    // best-effort ensure phone column exists
    await tryEnsurePhoneColumn();

  // normalize phone to consistent +84 format if user entered local VN number
  const phoneNorm = normalizeVnPhone(phone);

    // check username/phone already exist
    const [exists] = await pool.query('SELECT id FROM users WHERE username = ? OR phone_number = ? LIMIT 1', [username, phoneNorm]);
    if (exists.length) {
      return res.status(409).json({ message: 'Tên đăng nhập hoặc số điện thoại đã tồn tại' });
    }

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const [result] = await pool.query('INSERT INTO users (username, phone_number, password) VALUES (?, ?, ?)', [username, phoneNorm, hashed]);

    return res.status(201).json({ message: 'Đăng ký thành công', userId: result.insertId });
  } catch (err) {
    console.error('registerUser error', err);
    return res.status(500).json({ message: 'Lỗi server' });
  }
}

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

// --- Password reset flow (phone + Twilio) ---
// Helper: ensure password_resets table exists and has phone column
async function ensureResetTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_resets (
      id INT AUTO_INCREMENT PRIMARY KEY,
      phone VARCHAR(64) NULL,
      code VARCHAR(32) NOT NULL,
      expires_at DATETIME NOT NULL,
      used TINYINT(1) DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
}

function createTransporter() {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  return nodemailer.createTransport({
    host: host,
    port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT,10) : 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

function createTwilioClient() {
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

// --- Firebase Admin: verify ID token and issue local JWT ---
import fs from 'fs';
import path from 'path';
import admin from 'firebase-admin';

function initFirebaseAdmin() {
  if (admin.apps && admin.apps.length) return admin;
  // try credentials from env JSON or from file path
  try {
    let credObj = null;
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      credObj = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    } else if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
      const p = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
      const abs = path.isAbsolute(p) ? p : path.join(process.cwd(), p);
      const raw = fs.readFileSync(abs, 'utf8');
      credObj = JSON.parse(raw);
    } else {
      // try default file in project root
      const tryPath = path.join(process.cwd(), 'serviceAccountKey.json');
      if (fs.existsSync(tryPath)) {
        credObj = JSON.parse(fs.readFileSync(tryPath, 'utf8'));
      }
    }
    if (!credObj) throw new Error('Firebase service account not provided. Set FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_SERVICE_ACCOUNT_PATH');
    admin.initializeApp({ credential: admin.credential.cert(credObj) });
    return admin;
  } catch (err) {
    console.error('initFirebaseAdmin error', err && err.message ? err.message : err);
    throw err;
  }
}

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

    // Helper: generate likely variants for lookup so we don't create duplicate accounts
    function phoneVariants(p) {
      const s = String(p || '').trim();
      const v = new Set();
      if (!s) return [];
      // canonical E.164
      v.add(s);
      // digits only
      const digits = s.replace(/\D/g, '');
      if (digits) v.add(digits);
      // if starts with +84 -> add 0-prefix
      if (s.startsWith('+84')) {
        v.add('0' + s.slice(3));
        v.add(s.slice(1)); // 84...
      }
      // if starts with 0 -> add +84
      if (s.startsWith('0')) {
        v.add('+84' + s.slice(1));
        v.add(s.slice(1)); // without leading 0
      }
      // if starts with 84 -> add +84 and 0
      if (s.startsWith('84')) {
        v.add('+' + s);
        v.add('0' + s.slice(2));
      }
      return Array.from(v);
    }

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

export async function changePasswordAuthenticated(req, res) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return res.status(401).json({ message: 'Unauthorized' });
    const token = authHeader.split(' ')[1];
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({ message: 'Invalid token' });
    }
    const userId = payload && payload.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const { password } = req.body;
    if (!password) return res.status(400).json({ message: 'password is required' });

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const [result] = await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashed, userId]);
    console.log(`changePasswordAuthenticated: updated userId=${userId}, affectedRows=${result.affectedRows || (result && result.affectedRows)}`);

    // sanity-check: fetch stored hash length
    try {
      const [checkRows] = await pool.query('SELECT id, phone_number, password FROM users WHERE id = ? LIMIT 1', [userId]);
      if (checkRows && checkRows[0]) {
        const stored = checkRows[0];
        console.log(`changePasswordAuthenticated: stored hash for id=${stored.id} length=${(stored.password||'').length} phone=${stored.phone_number}`);
      }
    } catch (e) {
      console.warn('changePasswordAuthenticated: post-update check failed', e && e.message);
    }

    return res.json({ message: 'Mật khẩu đã được cập nhật' });
  } catch (err) {
    console.error('changePasswordAuthenticated error', err);
    return res.status(500).json({ message: 'Lỗi server' });
  }
}

// Ensure profile-related columns exist (best-effort)
async function ensureProfileColumns() {
  try {
    await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS fullname VARCHAR(255) NULL, ADD COLUMN IF NOT EXISTS email VARCHAR(255) NULL, ADD COLUMN IF NOT EXISTS dob DATE NULL, ADD COLUMN IF NOT EXISTS gender VARCHAR(32) NULL, ADD COLUMN IF NOT EXISTS avatar LONGTEXT NULL, ADD COLUMN IF NOT EXISTS address VARCHAR(1024) NULL, ADD COLUMN IF NOT EXISTS latitude DOUBLE NULL, ADD COLUMN IF NOT EXISTS longitude DOUBLE NULL");
  } catch (err) {
    try {
      await pool.query("ALTER TABLE users ADD COLUMN fullname VARCHAR(255) NULL");
    } catch (e) {}
    try { await pool.query("ALTER TABLE users ADD COLUMN email VARCHAR(255) NULL"); } catch(e){}
    try { await pool.query("ALTER TABLE users ADD COLUMN dob DATE NULL"); } catch(e){}
    try { await pool.query("ALTER TABLE users ADD COLUMN gender VARCHAR(32) NULL"); } catch(e){}
    try { await pool.query("ALTER TABLE users ADD COLUMN avatar LONGTEXT NULL"); } catch(e){}
    // address and lat/lng added in later version, so try them last
    try { await pool.query("ALTER TABLE users ADD COLUMN address VARCHAR(1024) NULL"); } catch(e){}
    try { await pool.query("ALTER TABLE users ADD COLUMN latitude DOUBLE NULL"); } catch(e){}
    try { await pool.query("ALTER TABLE users ADD COLUMN longitude DOUBLE NULL"); } catch(e){}
  }
}

// GET /api/users/me
export async function getProfile(req, res) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return res.status(401).json({ message: 'Unauthorized' });
    const token = authHeader.split(' ')[1];
    let payload;
    try { payload = jwt.verify(token, process.env.JWT_SECRET); } catch (err) { return res.status(401).json({ message: 'Invalid token' }); }
    const userId = payload && payload.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    await ensureProfileColumns();
    const [rows] = await pool.query('SELECT id, username, fullname, email, phone_number as phone, dob, gender, avatar, role FROM users WHERE id = ? LIMIT 1', [userId]);
    if (!rows || rows.length === 0) return res.status(404).json({ message: 'User not found' });
    const user = rows[0];
    return res.json({ user });
  } catch (err) {
    console.error('getProfile error', err);
    return res.status(500).json({ message: 'Lỗi server' });
  }
}

// PUT /api/users/me
export async function updateProfile(req, res) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return res.status(401).json({ message: 'Unauthorized' });
    const token = authHeader.split(' ')[1];
    let payload;
    try { payload = jwt.verify(token, process.env.JWT_SECRET); } catch (err) { return res.status(401).json({ message: 'Invalid token' }); }
    const userId = payload && payload.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const { fullname, email, phone, dob, gender, avatarData } = req.body || {};
    await ensureProfileColumns();

    // build update query dynamically
    const fields = [];
    const params = [];
    if (fullname !== undefined) { fields.push('fullname = ?'); params.push(fullname || null); }
    if (email !== undefined) { fields.push('email = ?'); params.push(email || null); }
    if (phone !== undefined) { fields.push('phone_number = ?'); params.push(phone || null); }
    if (dob !== undefined) { fields.push('dob = ?'); params.push(dob || null); }
    if (gender !== undefined) { fields.push('gender = ?'); params.push(gender || null); }
    if (avatarData !== undefined) { fields.push('avatar = ?'); params.push(avatarData || null); }

    if (fields.length === 0) return res.status(400).json({ message: 'No fields to update' });
    params.push(userId);
    const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
    const [result] = await pool.query(sql, params);

    // return updated profile (không còn address/lat/lng)
    const [rows] = await pool.query('SELECT id, username, fullname, email, phone_number as phone, dob, gender, avatar FROM users WHERE id = ? LIMIT 1', [userId]);
    return res.json({ message: 'Profile updated', user: rows && rows[0] });
  } catch (err) {
    console.error('updateProfile error', err);
    return res.status(500).json({ message: 'Lỗi server' });
  }
}
