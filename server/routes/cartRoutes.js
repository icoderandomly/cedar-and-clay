import express from 'express';
import {
  addToCart,
  clearCart,
  getCart,
  removeCartItem,
  syncCart,
  updateCartItem
} from '../controllers/cartController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.get('/', getCart);
router.post('/', addToCart);
router.post('/sync', syncCart);
router.put('/item', updateCartItem);
router.delete('/item/:itemId', removeCartItem);
router.delete('/', clearCart);

export default router;
