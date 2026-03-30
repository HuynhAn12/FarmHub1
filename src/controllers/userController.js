import * as userService from '../services/userService.js';
import jwt from 'jsonwebtoken';


function getUserIdFromToken(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.split(' ')[1];
  try { return jwt.verify(token, process.env.JWT_SECRET)?.id; } catch { return null; }
}

export async function changePasswordAuthenticated(req, res) {
  try {
    const userId = getUserIdFromToken(req);
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    const { password } = req.body;
    if (!password) return res.status(400).json({ message: 'password is required' });
    await userService.changePassword(userId, password);
    return res.json({ message: 'Mật khẩu đã được cập nhật' });
  } catch (err) { console.error(err); return res.status(500).json({ message: 'Lỗi server' }); }
}

export async function getProfile(req, res) {
  try {
    const userId = getUserIdFromToken(req);
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    const user = await userService.getUserProfile(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json({ user });
  } catch (err) { console.error(err); return res.status(500).json({ message: 'Lỗi server' }); }
}

export async function updateProfile(req, res) {
  try {
    const userId = getUserIdFromToken(req);
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    const updated = await userService.updateUserProfile(userId, req.body);
    if (!updated) return res.status(400).json({ message: 'No fields to update' });
    return res.json({ message: 'Profile updated', user: updated });
  } catch (err) { console.error(err); return res.status(500).json({ message: 'Lỗi server' }); }
}