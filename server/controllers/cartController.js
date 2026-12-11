import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

async function buildPopulatedCart(userId) {
  let cart = await Cart.findOne({ userId }).populate(
    'items.productId',
    'name slug price compareAtPrice images stock status'
  );

  if (!cart) {
    cart = await Cart.create({ userId, items: [] });
  }

  const validItems = cart.items.filter(
    (item) => item.productId && item.productId.status === 'active'
  );

  if (validItems.length !== cart.items.length) {
    cart.items = validItems.map((item) => ({
      _id: item._id,
      productId: item.productId._id,
      quantity: item.quantity,
      selectedVariant: item.selectedVariant
    }));
    await cart.save();
    cart = await Cart.findOne({ userId }).populate(
      'items.productId',
      'name slug price compareAtPrice images stock status'
    );
  }

  let subtotal = 0;
  let itemCount = 0;

  const formattedItems = cart.items.map((item) => {
    const product = item.productId;
    const lineTotal = Number((product.price * item.quantity).toFixed(2));
    subtotal += lineTotal;
    itemCount += item.quantity;
    return {
      _id: item._id,
      productId: product._id,
      name: product.name,
      slug: product.slug,
      image: product.images[0] || '',
      price: product.price,
      stock: product.stock,
      quantity: item.quantity,
      selectedVariant: item.selectedVariant || '',
      lineTotal
    };
  });

  return {
    items: formattedItems,
    subtotal: Number(subtotal.toFixed(2)),
    itemCount
  };
}

export const getCart = asyncHandler(async (req, res) => {
  const cart = await buildPopulatedCart(req.user._id);
  res.status(200).json(cart);
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1, selectedVariant = '' } = req.body;
  const qty = Math.max(1, Number(quantity) || 1);

  const product = await Product.findById(productId);
  if (!product || product.status !== 'active') {
    throw new AppError('Product is unavailable.', 404);
  }
  if (product.stock < 1) {
    throw new AppError('This product is currently out of stock.', 400);
  }

  let cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    cart = await Cart.create({ userId: req.user._id, items: [] });
  }

  const variantKey = String(selectedVariant).trim();
  const existingItem = cart.items.find(
    (item) => item.productId.equals(product._id) && (item.selectedVariant || '') === variantKey
  );

  const nextQty = existingItem ? existingItem.quantity + qty : qty;
  if (nextQty > product.stock) {
    throw new AppError(`Only ${product.stock} unit(s) available in stock.`, 400);
  }

  if (existingItem) {
    existingItem.quantity = nextQty;
  } else {
    cart.items.push({
      productId: product._id,
      quantity: qty,
      selectedVariant: variantKey
    });
  }

  await cart.save();
  const updated = await buildPopulatedCart(req.user._id);
  res.status(200).json(updated);
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { itemId, quantity } = req.body;
  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    throw new AppError('Cart not found.', 404);
  }

  const item = cart.items.id(itemId);
  if (!item) {
    throw new AppError('Cart item not found.', 404);
  }

  const nextQty = Number(quantity);
  if (nextQty <= 0) {
    item.deleteOne();
  } else {
    const product = await Product.findById(item.productId);
    if (!product || product.status !== 'active') {
      item.deleteOne();
    } else if (nextQty > product.stock) {
      throw new AppError(`Only ${product.stock} unit(s) available for ${product.name}.`, 400);
    } else {
      item.quantity = nextQty;
    }
  }

  await cart.save();
  const updated = await buildPopulatedCart(req.user._id);
  res.status(200).json(updated);
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    throw new AppError('Cart not found.', 404);
  }

  const item = cart.items.id(req.params.itemId);
  if (!item) {
    throw new AppError('Cart item not found.', 404);
  }

  item.deleteOne();
  await cart.save();
  const updated = await buildPopulatedCart(req.user._id);
  res.status(200).json(updated);
});

export const syncCart = asyncHandler(async (req, res) => {
  const incomingItems = Array.isArray(req.body.items) ? req.body.items : [];
  let cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    cart = await Cart.create({ userId: req.user._id, items: [] });
  }

  for (const incoming of incomingItems) {
    if (!incoming.productId) continue;
    const product = await Product.findById(incoming.productId);
    if (!product || product.status !== 'active' || product.stock < 1) continue;

    const variantKey = String(incoming.selectedVariant || '').trim();
    const desiredQty = Math.max(1, Number(incoming.quantity) || 1);
    const existingItem = cart.items.find(
      (item) => item.productId.equals(product._id) && (item.selectedVariant || '') === variantKey
    );

    if (existingItem) {
      existingItem.quantity = Math.min(product.stock, existingItem.quantity + desiredQty);
    } else {
      cart.items.push({
        productId: product._id,
        quantity: Math.min(product.stock, desiredQty),
        selectedVariant: variantKey
      });
    }
  }

  await cart.save();
  const updated = await buildPopulatedCart(req.user._id);
  res.status(200).json(updated);
});

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate({ userId: req.user._id }, { items: [] }, { upsert: true });
  res.status(200).json({ items: [], subtotal: 0, itemCount: 0 });
});
