import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toSlug } from '../utils/slugify.js';

export const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ name: 1 }).lean();
  const counts = await Product.aggregate([
    { $match: { status: 'active' } },
    { $group: { _id: '$categoryId', count: { $sum: 1 } } }
  ]);
  const countMap = new Map(counts.map((item) => [item._id.toString(), item.count]));

  const enriched = categories.map((cat) => ({
    ...cat,
    productCount: countMap.get(cat._id.toString()) || 0
  }));

  res.status(200).json({ categories: enriched });
});

export const getCategoryBySlug = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug.toLowerCase() }).lean();
  if (!category) {
    throw new AppError('Category not found.', 404);
  }
  res.status(200).json({ category });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, image } = req.body;
  if (!name || !String(name).trim()) {
    throw new AppError('Category name is required.', 400);
  }

  const trimmedName = String(name).trim();
  const slug = toSlug(trimmedName);
  if (!slug) {
    throw new AppError('Category name must contain valid letters or numbers.', 400);
  }

  const existing = await Category.findOne({ $or: [{ slug }, { name: trimmedName }] });
  if (existing) {
    throw new AppError('A category with that name already exists.', 409);
  }

  const category = await Category.create({
    name: trimmedName,
    slug,
    description: description ? String(description).trim() : '',
    image: image ? String(image).trim() : ''
  });

  res.status(201).json({ category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { name, description, image } = req.body;
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  if (name !== undefined) {
    const trimmedName = String(name).trim();
    if (!trimmedName) {
      throw new AppError('Category name cannot be empty.', 400);
    }
    const nextSlug = toSlug(trimmedName);
    const conflict = await Category.findOne({
      _id: { $ne: category._id },
      $or: [{ slug: nextSlug }, { name: trimmedName }]
    });
    if (conflict) {
      throw new AppError('Another category already uses that name.', 409);
    }
    category.name = trimmedName;
    category.slug = nextSlug;
  }

  if (description !== undefined) {
    category.description = String(description).trim();
  }
  if (image !== undefined) {
    category.image = String(image).trim();
  }

  await category.save();
  res.status(200).json({ category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  const productUsingCategory = await Product.exists({ categoryId: category._id });
  if (productUsingCategory) {
    throw new AppError('Cannot delete category while products are assigned to it.', 400);
  }

  await category.deleteOne();
  res.status(200).json({ message: 'Category deleted.' });
});
