import express from 'express';
import {
  cancelMyOrder,
  createOrder,
  getAllOrders,
  getMyOrders,
  getOrderById,
  updateOrderStatus
} from '../controllers/orderController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.post('/', createOrder);
router.get('/mine', getMyOrders);
router.get('/', requireRole('admin'), getAllOrders);
router.get('/:id', getOrderById);
router.patch('/:id/cancel', cancelMyOrder);
router.patch('/:id/status', requireRole('admin'), updateOrderStatus);

export default router;
