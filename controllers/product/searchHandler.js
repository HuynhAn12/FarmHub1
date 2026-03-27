// controllers/product/searchHandler.js
import pool from '../../config/db.js';

// GET /api/products/search?q=...&limit=...
export async function searchProducts(req, res) {
  try {
    const q = (req.query.q || '').trim();
    const limit = Math.min(200, Number(req.query.limit) || 12);
    if (!q) return res.status(400).json({ message: 'q query required' });
    const like = '%' + q + '%';
    // optional price filters
    const minPriceRaw = req.query.minPrice;
    const maxPriceRaw = req.query.maxPrice;
    const where = ['is_active = 1', 'name LIKE ?'];
    const params = [like];
    if (minPriceRaw !== undefined && minPriceRaw !== '') {
      const min = Number(String(minPriceRaw).replace(/[^0-9.]/g, ''));
      if (!Number.isNaN(min)) { where.push('price >= ?'); params.push(min); }
    }
    if (maxPriceRaw !== undefined && maxPriceRaw !== '') {
      const max = Number(String(maxPriceRaw).replace(/[^0-9.]/g, ''));
      if (!Number.isNaN(max)) { where.push('price <= ?'); params.push(max); }
    }
    const whereClause = where.length ? ('WHERE ' + where.join(' AND ')) : '';
    const sql = `SELECT id, name, price, image, description, stock, category FROM products ${whereClause} LIMIT ?`;
    params.push(limit);
    const [rows] = await pool.query(sql, params);
    return res.json({ products: rows || [] });
  } catch (err) {
    console.error('searchProducts error', err);
    return res.status(500).json({ message: 'Server error' });
  }
}
