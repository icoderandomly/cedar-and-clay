import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalProducts,
    totalCustomers,
    lowStockProducts,
    allOrders,
    categories,
    products
  ] = await Promise.all([
    Product.countDocuments({ status: 'active' }),
    User.countDocuments({ role: 'customer' }),
    Product.find({ stock: { $lte: 5 }, status: 'active' })
      .populate('categoryId', 'name')
      .sort({ stock: 1 })
      .limit(6)
      .lean(),
    Order.find().populate('userId', 'name email').sort({ createdAt: -1 }).lean(),
    Category.find().lean(),
    Product.find().select('_id categoryId').lean()
  ]);

  const productCategoryMap = new Map(
    products.map((p) => [p._id.toString(), p.categoryId.toString()])
  );
  const categoryNameMap = new Map(categories.map((c) => [c._id.toString(), c.name]));

  let totalRevenue = 0;
  let pendingOrders = 0;
  const statusBreakdown = {
    Placed: 0,
    Confirmed: 0,
    Shipped: 0,
    Delivered: 0,
    Cancelled: 0
  };
  const revenueByCategoryMap = new Map();

  for (const order of allOrders) {
    if (statusBreakdown[order.orderStatus] !== undefined) {
      statusBreakdown[order.orderStatus] += 1;
    }
    if (['Placed', 'Confirmed'].includes(order.orderStatus)) {
      pendingOrders += 1;
    }
    if (order.orderStatus !== 'Cancelled') {
      totalRevenue += order.totals.total;
      for (const item of order.itemsSnapshot) {
        const catId = productCategoryMap.get(item.productId.toString());
        const catName = (catId && categoryNameMap.get(catId)) || 'Other';
        const prev = revenueByCategoryMap.get(catName) || 0;
        revenueByCategoryMap.set(catName, prev + item.price * item.quantity);
      }
    }
  }

  const revenueByCategory = Array.from(revenueByCategoryMap.entries())
    .map(([name, revenue]) => ({ name, revenue: Number(revenue.toFixed(2)) }))
    .sort((a, b) => b.revenue - a.revenue);

  res.status(200).json({
    stats: {
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalOrders: allOrders.length,
      pendingOrders,
      totalProducts,
      totalCustomers
    },
    statusBreakdown,
    revenueByCategory,
    lowStockProducts,
    recentOrders: allOrders.slice(0, 6)
  });
});

export const getUsers = asyncHandler(async (req, res) => {
  const [users, orderCounts] = await Promise.all([
    User.find().sort({ createdAt: -1 }).lean(),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: '$userId',
          ordersCount: { $sum: 1 },
          totalSpent: { $sum: '$totals.total' }
        }
      }
    ])
  ]);

  const orderMap = new Map(orderCounts.map((o) => [o._id.toString(), o]));
  const enriched = users.map((u) => {
    const metrics = orderMap.get(u._id.toString());
    return {
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      phone: u.phone || '',
      createdAt: u.createdAt,
      ordersCount: metrics ? metrics.ordersCount : 0,
      totalSpent: metrics ? Number(metrics.totalSpent.toFixed(2)) : 0
    };
  });

  res.status(200).json({ users: enriched });
});
