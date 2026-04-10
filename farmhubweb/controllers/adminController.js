import pool from '../config/db.js';

// GET /api/admin/stats
export async function getAdminStats(req, res) {
  try {
    // total users
    const [urows] = await pool.query('SELECT COUNT(*) AS cnt FROM users');
    const usersCount = (urows && urows[0] && urows[0].cnt) ? Number(urows[0].cnt) : 0;

    // total active products (if column exists)
    let productsCount = 0;
    try {
      const [prows] = await pool.query('SELECT COUNT(*) AS cnt FROM products WHERE is_active = 1');
      productsCount = (prows && prows[0] && prows[0].cnt) ? Number(prows[0].cnt) : 0;
    } catch (e) {
      // fallback: products table might not have is_active
      try {
        const [prows2] = await pool.query('SELECT COUNT(*) AS cnt FROM products');
        productsCount = (prows2 && prows2[0] && prows2[0].cnt) ? Number(prows2[0].cnt) : 0;
      } catch (e2) { productsCount = 0; }
    }

    // recent users (best-effort, requires created_at or id ordering)
    let recentUsers = [];
    try {
      const [rows] = await pool.query('SELECT id, username, fullname, phone_number AS phone, created_at FROM users ORDER BY created_at DESC LIMIT 8');
      recentUsers = rows || [];
    } catch (e) {
      try {
        const [rows2] = await pool.query('SELECT id, username, fullname, phone_number AS phone FROM users ORDER BY id DESC LIMIT 8');
        recentUsers = rows2 || [];
      } catch (e2) { recentUsers = []; }
    }

    // registrations per day (last 10 days) - best-effort
    const labels = [];
    const newSeries = [];
    try {
      const [rows] = await pool.query("SELECT DATE(created_at) as d, COUNT(*) as c FROM users WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 9 DAY) GROUP BY DATE(created_at) ORDER BY DATE(created_at) ASC");
      // build map for quick lookup
      const map = {};
      for (const r of rows) map[String(r.d)] = Number(r.c);
      // produce last 10 days labels
      for (let i = 9; i >= 0; i--) {
        const dt = new Date();
        dt.setDate(dt.getDate() - i);
        const iso = dt.toISOString().slice(0,10);
        labels.push(iso);
        newSeries.push(map[iso] || 0);
      }
    } catch (e) {
      // fallback: simple empty arrays
      for (let i = 9; i >= 0; i--) {
        const dt = new Date();
        dt.setDate(dt.getDate() - i);
        const iso = dt.toISOString().slice(0,10);
        labels.push(iso);
        newSeries.push(0);
      }
    }

    return res.json({ usersCount, productsCount, recentUsers, chart: { labels, newSeries } });
  } catch (err) {
    console.error('getAdminStats error', err);
    return res.status(500).json({ message: 'Lỗi khi lấy thống kê' });
  }
}
