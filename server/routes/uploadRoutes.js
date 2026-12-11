import express from 'express';
import { protect, requireRole } from '../middleware/authMiddleware.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';
import { AppError } from '../utils/AppError.js';

const router = express.Router();

router.post('/', protect, requireRole('admin'), uploadImage.single('image'), (req, res, next) => {
  if (!req.file) {
    return next(new AppError('Please attach an image file.', 400));
  }
  res.status(201).json({
    url: `/uploads/${req.file.filename}`
  });
});

export default router;
