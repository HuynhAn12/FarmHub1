import express from 'express';
import { getProductByName, listProducts, getProductsByCategory, searchProducts } from '../controllers/productController.js';

const router = express.Router();

router.get('/by-name', getProductByName);
router.get('/by-category', getProductsByCategory);
router.get('/search', searchProducts);
router.get('/', listProducts);

export default router;
