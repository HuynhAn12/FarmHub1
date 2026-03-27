import express from 'express';
import { getProductByName, listProducts, getProductsByCategory } from '../controllers/product/listHandler.js';
import { searchProducts } from '../controllers/product/searchHandler.js';

const router = express.Router();

router.get('/by-name', getProductByName);
router.get('/by-category', getProductsByCategory);
router.get('/search', searchProducts);
router.get('/', listProducts);

export default router;
