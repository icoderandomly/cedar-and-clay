import crypto from 'crypto';
import Address from '../models/Address.js';
import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/regex.js';

function calculateOrderTotals(items) {
  const subtotal = Number(
    items.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)
  );
  const shipping = subtotal >= 2000 ? 0 : 120;
  const tax = Number((subtotal * 0.05).toFixed(2));
  const total = Number((subtotal + shipping + tax).toFixed(2));
  return { subtotal, shipping, tax, total };
}

function generateOrderRef() {
  const year = new Date().getFullYear();
  const code = crypto.randomInt(10000, 99999);
  return `CC-${year}-${code}`;
}

export const createOrder = asyncHandler(async (req, res) => {
  const {
    addressId,
    address,
    saveAddress,
    paymentMethod = 'mock_card',
    simulateOutcome = 'success'
  } = req.body;

  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart || cart.items.length === 0) {
    throw new AppError('Your cart is empty.', 400);
  }

  let addressSnapshot;
  if (addressId) {
    const saved = await Address.findOne({ _id: addressId, userId: req.user._id }).lean();
    if (!saved) {
      throw new AppError('Selected shipping address was not found.', 404);
    }
    addressSnapshot = {
      label: saved.label,
      fullName: saved.fullName,
      phone: saved.phone,
      street: saved.street,
      city: saved.city,
      state: saved.state,
      postalCode: saved.postalCode,
      country: saved.country
    };
  } else if (address) {
    const { label, fullName, phone, street, city, state, postalCode, country } = address;
    if (!fullName || !phone || !street || !city || !state || !postalCode) {
      throw new AppError('Please complete all required shipping address fields.', 400);
    }
    addressSnapshot = {
      label: label ? String(label).trim() : 'Home',
      fullName: String(fullName).trim(),
      phone: String(phone).trim(),
      street: String(street).trim(),
      city: String(city).trim(),
      state: String(state).trim(),
      postalCode: String(postalCode).trim(),
      country: country ? String(country).trim() : 'India'
    };

    if (saveAddress) {
      const hasDefault = await Address.exists({ userId: req.user._id, isDefault: true });
      await Address.create({
        userId: req.user._id,
        ...addressSnapshot,
        isDefault: !hasDefault
      });
    }
  } else {
    throw new AppError('Please choose or enter a shipping address.', 400);
  }

  const itemsSnapshot = [];
  for (const cartItem of cart.items) {
    const product = await Product.findById(cartItem.productId);
    if (!product || product.status !== 'active') {
      throw new AppError('One or more items in your cart are no longer available.', 400);
    }
    if (product.stock < cartItem.quantity) {
      throw new AppError(
        `Insufficient stock for ${product.name}. Available: ${product.stock}.`,
        400
      );
    }
    itemsSnapshot.push({
      productId: product._id,
      name: product.name,
      slug: product.slug,
      image: product.images[0] || '',
      price: product.price,
      quantity: cartItem.quantity,
      selectedVariant: cartItem.selectedVariant || ''
    });
  }

  const validMethod = ['mock_card', 'mock_upi', 'cash_on_delivery'].includes(paymentMethod)
    ? paymentMethod
    : 'mock_card';

  if (validMethod !== 'cash_on_delivery' && simulateOutcome === 'failure') {
    throw new AppError(
      'Simulated payment declined in test mode. Your cart items were preserved.',
      402
    );
  }

  const decremented = [];
  try {
    for (const item of itemsSnapshot) {
      const updatedProduct = await Product.findOneAndUpdate(
        { _id: item.productId, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );
      if (!updatedProduct) {
        throw new AppError(`Stock changed for ${item.name}. Please review your cart.`, 409);
      }
      decremented.push(item);
    }
  } catch (err) {
    for (const rollbackItem of decremented) {
      await Product.findByIdAndUpdate(rollbackItem.productId, {
        $inc: { stock: rollbackItem.quantity }
      });
    }
    throw err;
  }

  const totals = calculateOrderTotals(itemsSnapshot);
  const paymentStatus = validMethod === 'cash_on_delivery' ? 'Pending' : 'Paid (Test Mode)';
  const paymentNote =
    validMethod === 'cash_on_delivery'
      ? 'Pay on delivery (demo order)'
      : 'Simulated test payment approved — no real card or bank data stored';

  const order = await Order.create({
    orderRef: generateOrderRef(),
    userId: req.user._id,
    addressSnapshot,
    itemsSnapshot,
    totals,
    paymentMethod: validMethod,
    paymentStatus,
    paymentNote,
    orderStatus: 'Placed',
    statusHistory: [
      {
        status: 'Placed',
        note: 'Order received and confirmed in test store',
        updatedAt: new Date()
      }
    ]
  });

  cart.items = [];
  await cart.save();

  res.status(201).json({ order });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .lean();
  res.status(200).json({ orders });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('userId', 'name email').lean();
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  const ownerId = order.userId._id ? order.userId._id : order.userId;
  const isOwner = ownerId.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw new AppError('You do not have permission to view this order.', 403);
  }

  res.status(200).json({ order });
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }
  if (!order.userId.equals(req.user._id)) {
    throw new AppError('You do not have permission to cancel this order.', 403);
  }

  if (!['Placed', 'Confirmed'].includes(order.orderStatus)) {
    throw new AppError('Orders that have already shipped or delivered cannot be cancelled.', 400);
  }

  for (const item of order.itemsSnapshot) {
    await Product.findByIdAndUpdate(item.productId, { $inc: { stock: item.quantity } });
  }

  order.orderStatus = 'Cancelled';
  if (order.paymentStatus === 'Paid (Test Mode)') {
    order.paymentStatus = 'Refunded (Test Mode)';
  }
  order.statusHistory.push({
    status: 'Cancelled',
    note: 'Cancelled by customer',
    updatedAt: new Date()
  });

  await order.save();
  res.status(200).json({ order });
});

export const getAllOrders = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};
  if (status && status !== 'all') {
    filter.orderStatus = status;
  }
  if (search && String(search).trim()) {
    filter.orderRef = new RegExp(escapeRegex(String(search).trim()), 'i');
  }

  const orders = await Order.find(filter)
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ orders });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const allowedStatuses = ['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
  if (!allowedStatuses.includes(status)) {
    throw new AppError('Invalid order status value.', 400);
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  if (order.orderStatus === status) {
    return res.status(200).json({ order });
  }

  if (order.orderStatus === 'Cancelled' && status !== 'Cancelled') {
    throw new AppError('A cancelled order cannot be reopened.', 400);
  }

  if (status === 'Cancelled' && order.orderStatus !== 'Cancelled') {
    for (const item of order.itemsSnapshot) {
      await Product.findByIdAndUpdate(item.productId, { $inc: { stock: item.quantity } });
    }
    if (order.paymentStatus === 'Paid (Test Mode)') {
      order.paymentStatus = 'Refunded (Test Mode)';
    }
  }

  if (status === 'Delivered' && order.paymentStatus === 'Pending') {
    order.paymentStatus = 'Paid (Test Mode)';
  }

  order.orderStatus = status;
  order.statusHistory.push({
    status,
    note: note ? String(note).trim() : `Status updated to ${status}`,
    updatedAt: new Date()
  });

  await order.save();
  const populated = await order.populate('userId', 'name email');
  res.status(200).json({ order: populated });
});
