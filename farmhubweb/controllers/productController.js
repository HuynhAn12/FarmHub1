import pool from '../config/db.js';

// GET /api/products/by-name?name=...
export async function getProductByName(req, res) {
  try {
    const name = (req.query.name || '').trim();
    if (!name) return res.status(400).json({ message: 'name query required' });

    const [rows] = await pool.query('SELECT id, name, price, image, description, stock, category, is_active FROM products WHERE name = ? LIMIT 1', [name]);
    if (!rows || rows.length === 0) return res.status(404).json({ message: 'Product not found' });
    return res.json({ product: rows[0] });
  } catch (err) {
    console.error('getProductByName error', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/products (simple list for sidebar/related)
export async function listProducts(req, res) {
  try {
    // optional filtering by minPrice/maxPrice
    const minPriceRaw = req.query.minPrice;
    const maxPriceRaw = req.query.maxPrice;
    const where = ['is_active = 1'];
    const params = [];
    if (minPriceRaw !== undefined && minPriceRaw !== '') {
      const min = Number(String(minPriceRaw).replace(/[^0-9.]/g, ''));
      if (!Number.isNaN(min)) { where.push('price >= ?'); params.push(min); }
    }
    if (maxPriceRaw !== undefined && maxPriceRaw !== '') {
      const max = Number(String(maxPriceRaw).replace(/[^0-9.]/g, ''));
      if (!Number.isNaN(max)) { where.push('price <= ?'); params.push(max); }
    }

    const whereClause = where.length ? ('WHERE ' + where.join(' AND ')) : '';
    const sql = `SELECT id, name, price, image, description, stock, category FROM products ${whereClause} LIMIT 200`;
    const [rows] = await pool.query(sql, params);
    return res.json({ products: rows || [] });
  } catch (err) {
    console.error('listProducts error', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/products/by-category?category=...
export async function getProductsByCategory(req, res) {
  try {
    const category = (req.query.category || '').trim();
    // allow empty category to mean "all products"
    // support optional price filters
    const minPriceRaw = req.query.minPrice;
    const maxPriceRaw = req.query.maxPrice;

    const where = ['is_active = 1'];
    const params = [];
    if (category) {
      where.push('category = ?');
      params.push(category);
    }
    if (minPriceRaw !== undefined && minPriceRaw !== '') {
      const min = Number(String(minPriceRaw).replace(/[^0-9.]/g, ''));
      if (!Number.isNaN(min)) { where.push('price >= ?'); params.push(min); }
    }
    if (maxPriceRaw !== undefined && maxPriceRaw !== '') {
      const max = Number(String(maxPriceRaw).replace(/[^0-9.]/g, ''));
      if (!Number.isNaN(max)) { where.push('price <= ?'); params.push(max); }
    }

    const whereClause = where.length ? ('WHERE ' + where.join(' AND ')) : '';
    const sql = `SELECT id, name, price, image, description, stock, category FROM products ${whereClause} LIMIT 200`;
    const [rows] = await pool.query(sql, params);
    return res.json({ products: rows || [] });
  } catch (err) {
    console.error('getProductsByCategory error', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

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
