import Product from '../models/Product.js';
import Review from '../models/Review.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

async function syncProductRating(productId) {
  const stats = await Review.aggregate([
    { $match: { productId } },
    {
      $group: {
        _id: '$productId',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 }
      }
    }
  ]);

  const averageRating = stats.length ? Number(stats[0].avgRating.toFixed(1)) : 0;
  const reviewCount = stats.length ? stats[0].count : 0;

  await Product.findByIdAndUpdate(productId, { averageRating, reviewCount });
}

export const getProductReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ productId: req.params.productId })
    .populate('userId', 'name')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ reviews });
});

export const createReview = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { rating, title, comment } = req.body;

  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const numericRating = Number(rating);
  if (!numericRating || numericRating < 1 || numericRating > 5) {
    throw new AppError('Please choose a rating between 1 and 5.', 400);
  }
  if (!comment || String(comment).trim().length < 5) {
    throw new AppError('Review comment must be at least 5 characters.', 400);
  }

  const existing = await Review.findOne({ userId: req.user._id, productId: product._id });
  if (existing) {
    throw new AppError('You have already reviewed this item.', 409);
  }

  const review = await Review.create({
    userId: req.user._id,
    productId: product._id,
    rating: numericRating,
    title: title ? String(title).trim() : '',
    comment: String(comment).trim()
  });

  await syncProductRating(product._id);
  const populated = await review.populate('userId', 'name');
  res.status(201).json({ review: populated });
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new AppError('Review not found.', 404);
  }

  const isOwner = review.userId.equals(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('You cannot delete another user review.', 403);
  }

  const productId = review.productId;
  await review.deleteOne();
  await syncProductRating(productId);

  res.status(200).json({ message: 'Review deleted.' });
});
