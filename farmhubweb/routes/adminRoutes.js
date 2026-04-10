import express from 'express';
import { getAdminStats } from '../controllers/adminController.js';

const router = express.Router();

// basic stats for admin dashboard
router.get('/stats', getAdminStats);

export default router;
