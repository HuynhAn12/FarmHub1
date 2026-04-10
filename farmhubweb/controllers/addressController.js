import pool from '../config/db.js';
import jwt from 'jsonwebtoken';

// Hàm hỗ trợ lấy User ID từ Token
const getUserId = (req) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.split(' ')[1];
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        return payload.id;
    } catch { return null; }
};

// GET /api/addresses/me - Lấy danh sách địa chỉ
export async function getAddresses(req, res) {
    try {
        const userId = getUserId(req);
        if (!userId) return res.status(401).json({ message: 'Unauthorized' });
        const [rows] = await pool.query('SELECT * FROM address WHERE user_id = ? ORDER BY is_default DESC, created_at DESC', [userId]);
        res.json({ addresses: rows });
    } catch (err) { res.status(500).json({ message: 'Lỗi server' }); }
}

// GET /api/addresses/:id - Lấy 1 địa chỉ để sửa
export async function getAddressById(req, res) {
    try {
        const userId = getUserId(req);
        const [rows] = await pool.query('SELECT * FROM address WHERE id = ? AND user_id = ?', [req.params.id, userId]);
        if (rows.length === 0) return res.status(404).json({ message: 'Không tìm thấy' });
        res.json({ address: rows[0] });
    } catch (err) { res.status(500).json({ message: 'Lỗi server' }); }
}

// POST /api/addresses - Thêm mới
export async function addAddress(req, res) {
    try {
        const userId = getUserId(req);
        const { receiver_name, receiver_phone, address_line, latitude, longitude, is_default } = req.body;
        if (is_default) await pool.query('UPDATE address SET is_default = 0 WHERE user_id = ?', [userId]);
        await pool.query('INSERT INTO address (user_id, receiver_name, receiver_phone, address_line, latitude, longitude, is_default) VALUES (?,?,?,?,?,?,?)', 
            [userId, receiver_name, receiver_phone, address_line, latitude, longitude, is_default ? 1 : 0]);
        const [rows] = await pool.query('SELECT * FROM address WHERE user_id = ? ORDER BY is_default DESC', [userId]);
        res.json({ addresses: rows });
    } catch (err) { res.status(500).json({ message: 'Lỗi server' }); }
}

// PUT /api/addresses/:id - Cập nhật
export async function updateAddress(req, res) {
    try {
        const userId = getUserId(req);
        const { id } = req.params;
        const { receiver_name, receiver_phone, address_line, latitude, longitude, is_default } = req.body;
        if (is_default) await pool.query('UPDATE address SET is_default = 0 WHERE user_id = ?', [userId]);
        await pool.query('UPDATE address SET receiver_name=?, receiver_phone=?, address_line=?, latitude=?, longitude=?, is_default=? WHERE id=? AND user_id=?', 
            [receiver_name, receiver_phone, address_line, latitude, longitude, is_default ? 1 : 0, id, userId]);
        const [rows] = await pool.query('SELECT * FROM address WHERE user_id = ? ORDER BY is_default DESC', [userId]);
        res.json({ addresses: rows });
    } catch (err) { res.status(500).json({ message: 'Lỗi server' }); }
}

// DELETE /api/addresses/:id - Xóa
export async function deleteAddress(req, res) {
    try {
        const userId = getUserId(req);
        await pool.query('DELETE FROM address WHERE id = ? AND user_id = ?', [req.params.id, userId]);
        res.json({ message: 'Xóa thành công' });
    } catch (err) { res.status(500).json({ message: 'Lỗi server' }); }
}