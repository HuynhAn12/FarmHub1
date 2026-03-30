import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import * as userModel from '../models/userModel.js';

const SALT_ROUNDS = 10;

export async function register(username, phone, password) {
  const hashed = await bcrypt.hash(password, SALT_ROUNDS);
  return userModel.createUser(username, phone, hashed);
}

export async function login(user, password) {
  const match = await bcrypt.compare(password, user.password);
  if (!match) return null;

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  return token;
}