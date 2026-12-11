import Wishlist from '../models/Wishlist.js';
import Product from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

async function getPopulatedWishlist(userId) {
  let wishlist = await Wishlist.findOne({ userId }).populate({
    path: 'productIds',
    match: { status: 'active' },
    populate: { path: 'categoryId', select: 'name slug' }
  });

  if (!wishlist) {
    wishlist = await Wishlist.create({ userId, productIds: [] });
  }

  const products = (wishlist.productIds || []).filter(Boolean);
  return products;
}

export const getWishlist = asyncHandler(async (req, res) => {
  const products = await getPopulatedWishlist(req.user._id);
  res.status(200).json({ products });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  if (!productId) {
    throw new AppError('Product ID is required.', 400);
  }

  const product = await Product.findById(productId);
  if (!product || product.status !== 'active') {
    throw new AppError('Product not found.', 404);
  }

  let wishlist = await Wishlist.findOne({ userId: req.user._id });
  if (!wishlist) {
    wishlist = await Wishlist.create({ userId: req.user._id, productIds: [] });
  }

  const existingIndex = wishlist.productIds.findIndex((id) => id.equals(product._id));
  let added = false;
  if (existingIndex >= 0) {
    wishlist.productIds.splice(existingIndex, 1);
  } else {
    wishlist.productIds.push(product._id);
    added = true;
  }

  await wishlist.save();
  const products = await getPopulatedWishlist(req.user._id);
  res.status(200).json({ added, products });
});
