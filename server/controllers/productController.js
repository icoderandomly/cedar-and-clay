import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Cart from '../models/Cart.js';
import Wishlist from '../models/Wishlist.js';
import Review from '../models/Review.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/regex.js';
import { toSlug } from '../utils/slugify.js';

export const getProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    minPrice,
    maxPrice,
    inStock,
    featured,
    sort = 'newest',
    page = 1,
    limit = 12,
    includeDrafts
  } = req.query;

  const filter = {};
  const isAdmin = req.user && req.user.role === 'admin';
  if (!(isAdmin && includeDrafts === 'true')) {
    filter.status = 'active';
  }

  if (search && String(search).trim()) {
    const pattern = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [{ name: pattern }, { description: pattern }, { sku: pattern }];
  }

  if (category && category !== 'all') {
    if (mongoose.Types.ObjectId.isValid(category)) {
      filter.categoryId = category;
    } else {
      const catDoc = await Category.findOne({ slug: String(category).toLowerCase() });
      if (!catDoc) {
        return res.status(200).json({
          products: [],
          pagination: { page: 1, limit: Number(limit), total: 0, totalPages: 1 }
        });
      }
      filter.categoryId = catDoc._id;
    }
  }

  if (minPrice !== undefined && minPrice !== '') {
    filter.price = { ...filter.price, $gte: Number(minPrice) };
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    filter.price = { ...filter.price, $lte: Number(maxPrice) };
  }
  if (inStock === 'true') {
    filter.stock = { $gt: 0 };
  }
  if (featured === 'true') {
    filter.featured = true;
  }

  let sortOption = { createdAt: -1 };
  if (sort === 'price_asc') sortOption = { price: 1 };
  else if (sort === 'price_desc') sortOption = { price: -1 };
  else if (sort === 'rating') sortOption = { averageRating: -1, reviewCount: -1 };
  else if (sort === 'oldest') sortOption = { createdAt: 1 };

  const currentPage = Math.max(1, Number(page) || 1);
  const perPage = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (currentPage - 1) * perPage;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('categoryId', 'name slug')
      .sort(sortOption)
      .skip(skip)
      .limit(perPage)
      .lean(),
    Product.countDocuments(filter)
  ]);

  res.status(200).json({
    products,
    pagination: {
      page: currentPage,
      limit: perPage,
      total,
      totalPages: Math.max(1, Math.ceil(total / perPage))
    }
  });
});

export const getProductBySlugOrId = asyncHandler(async (req, res) => {
  const { slugOrId } = req.params;
  const query = mongoose.Types.ObjectId.isValid(slugOrId)
    ? { _id: slugOrId }
    : { slug: slugOrId.toLowerCase() };

  const product = await Product.findOne(query).populate('categoryId', 'name slug').lean();
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const isAdmin = req.user && req.user.role === 'admin';
  if (product.status === 'draft' && !isAdmin) {
    throw new AppError('Product not found.', 404);
  }

  res.status(200).json({ product });
});

async function generateUniqueSlug(name, excludeId = null) {
  const base = toSlug(name) || 'item';
  let candidate = base;
  let suffix = 1;
  while (true) {
    const query = excludeId ? { slug: candidate, _id: { $ne: excludeId } } : { slug: candidate };
    const exists = await Product.exists(query);
    if (!exists) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}

export const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    sku,
    description,
    materialsAndCare,
    price,
    compareAtPrice,
    images,
    categoryId,
    stock,
    variants,
    featured,
    status
  } = req.body;

  if (!name || !sku || !description || price === undefined || !categoryId) {
    throw new AppError('Name, SKU, description, price, and category are required.', 400);
  }

  const categoryExists = await Category.exists({ _id: categoryId });
  if (!categoryExists) {
    throw new AppError('Selected category does not exist.', 400);
  }

  const cleanImages = Array.isArray(images)
    ? images.map((url) => String(url).trim()).filter(Boolean)
    : [];
  if (cleanImages.length === 0) {
    throw new AppError('Please provide at least one image URL.', 400);
  }

  const normalizedSku = String(sku).trim().toUpperCase();
  const skuConflict = await Product.exists({ sku: normalizedSku });
  if (skuConflict) {
    throw new AppError('A product with that SKU already exists.', 409);
  }

  const slug = await generateUniqueSlug(name);

  const product = await Product.create({
    name: String(name).trim(),
    slug,
    sku: normalizedSku,
    description: String(description).trim(),
    materialsAndCare: materialsAndCare ? String(materialsAndCare).trim() : '',
    price: Number(price),
    compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
    images: cleanImages,
    categoryId,
    stock: Math.max(0, Number(stock) || 0),
    variants: Array.isArray(variants) ? variants : [],
    featured: Boolean(featured),
    status: status === 'draft' ? 'draft' : 'active'
  });

  const populated = await product.populate('categoryId', 'name slug');
  res.status(201).json({ product: populated });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const {
    name,
    sku,
    description,
    materialsAndCare,
    price,
    compareAtPrice,
    images,
    categoryId,
    stock,
    variants,
    featured,
    status
  } = req.body;

  if (categoryId) {
    const categoryExists = await Category.exists({ _id: categoryId });
    if (!categoryExists) {
      throw new AppError('Selected category does not exist.', 400);
    }
    product.categoryId = categoryId;
  }

  if (sku !== undefined) {
    const normalizedSku = String(sku).trim().toUpperCase();
    const conflict = await Product.exists({ _id: { $ne: product._id }, sku: normalizedSku });
    if (conflict) {
      throw new AppError('Another product already uses that SKU.', 409);
    }
    product.sku = normalizedSku;
  }

  if (name !== undefined) {
    const trimmedName = String(name).trim();
    if (!trimmedName) throw new AppError('Product name cannot be empty.', 400);
    if (trimmedName !== product.name) {
      product.slug = await generateUniqueSlug(trimmedName, product._id);
    }
    product.name = trimmedName;
  }

  if (description !== undefined) product.description = String(description).trim();
  if (materialsAndCare !== undefined) product.materialsAndCare = String(materialsAndCare).trim();
  if (price !== undefined) product.price = Number(price);
  if (compareAtPrice !== undefined) {
    product.compareAtPrice = compareAtPrice ? Number(compareAtPrice) : null;
  }
  if (images !== undefined) {
    const cleanImages = Array.isArray(images)
      ? images.map((url) => String(url).trim()).filter(Boolean)
      : [];
    if (cleanImages.length === 0) {
      throw new AppError('At least one product image is required.', 400);
    }
    product.images = cleanImages;
  }
  if (stock !== undefined) product.stock = Math.max(0, Number(stock));
  if (variants !== undefined) product.variants = Array.isArray(variants) ? variants : [];
  if (featured !== undefined) product.featured = Boolean(featured);
  if (status === 'active' || status === 'draft') product.status = status;

  await product.save();
  const populated = await product.populate('categoryId', 'name slug');
  res.status(200).json({ product: populated });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  await Promise.all([
    product.deleteOne(),
    Cart.updateMany({}, { $pull: { items: { productId: product._id } } }),
    Wishlist.updateMany({}, { $pull: { productIds: product._id } }),
    Review.deleteMany({ productId: product._id })
  ]);

  res.status(200).json({ message: 'Product deleted.' });
});
