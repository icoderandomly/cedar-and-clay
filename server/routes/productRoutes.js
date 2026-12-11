import express from 'express';
import {
  createProduct,
  deleteProduct,
  getProductBySlugOrId,
  getProducts,
  updateProduct
} from '../controllers/productController.js';
import { createReview, getProductReviews } from '../controllers/reviewController.js';
import { optionalAuth, protect, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', optionalAuth, getProducts);
router.get('/:slugOrId', optionalAuth, getProductBySlugOrId);
router.post('/', protect, requireRole('admin'), createProduct);
router.put('/:id', protect, requireRole('admin'), updateProduct);
router.delete('/:id', protect, requireRole('admin'), deleteProduct);

router.get('/:productId/reviews', getProductReviews);
router.post('/:productId/reviews', protect, createReview);

export default router;
