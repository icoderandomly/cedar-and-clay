import express from 'express';
import { getDashboardStats, getUsers } from '../controllers/adminController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, requireRole('admin'));
router.get('/stats', getDashboardStats);
router.get('/users', getUsers);

export default router;
