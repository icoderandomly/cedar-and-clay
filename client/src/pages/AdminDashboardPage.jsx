import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import StatusBadge from '../components/StatusBadge';
import api from '../services/api';
import { formatCurrency } from '../utils/currency';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/stats')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <AdminLayout title="Workshop Overview" subtitle="Live store metrics and fulfillment alerts.">
        <div className="card">Loading store metrics...</div>
      </AdminLayout>
    );
  }

  const { stats, statusBreakdown, revenueByCategory, lowStockProducts, recentOrders } = data;
  const maxCategoryRevenue = Math.max(1, ...revenueByCategory.map((c) => c.revenue));

  return (
    <AdminLayout
      title="Workshop Overview"
      subtitle="Sales summary, order pipeline, and low-inventory warnings."
      action={
        <Link to="/admin/products" className="btn btn-primary btn-sm">
          Manage Inventory
        </Link>
      }
    >
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Revenue</div>
          <div className="kpi-value">{formatCurrency(stats.totalRevenue)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Orders</div>
          <div className="kpi-value">{stats.totalOrders}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Pending Fulfillment</div>
          <div className="kpi-value" style={{ color: 'var(--terracotta)' }}>
            {stats.pendingOrders}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Active Products</div>
          <div className="kpi-value">{stats.totalProducts}</div>
        </div>
      </div>

      <div className="form-row-2" style={{ gap: 20, marginBottom: 24 }}>
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Revenue by Department</h3>
          {revenueByCategory.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: 14 }}>No sales data recorded yet.</p>
          ) : (
            revenueByCategory.map((item) => (
              <div key={item.name} className="bar-row">
                <div className="bar-label-line">
                  <span>{item.name}</span>
                  <strong>{formatCurrency(item.revenue)}</strong>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${Math.round((item.revenue / maxCategoryRevenue) * 100)}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Order Status Breakdown</h3>
          <div style={{ display: 'grid', gap: 10 }}>
            {Object.entries(statusBreakdown).map(([status, count]) => (
              <div
                key={status}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '6px 0',
                  borderBottom: '1px solid var(--border)'
                }}
              >
                <StatusBadge status={status} />
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="form-row-2" style={{ gap: 20 }}>
        <div className="card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 14
            }}
          >
            <h3>Low Stock Alerts (&le; 5)</h3>
            <Link to="/admin/products" style={{ fontSize: 13, color: 'var(--terracotta)' }}>
              Restock
            </Link>
          </div>
          {lowStockProducts.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: 14 }}>All items are well stocked.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>SKU</th>
                    <th>Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockProducts.map((item) => (
                    <tr key={item._id}>
                      <td>{item.name}</td>
                      <td className="mono">{item.sku}</td>
                      <td>
                        <span className={`badge ${item.stock === 0 ? 'badge-danger' : 'badge-ochre'}`}>
                          {item.stock} left
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 14
            }}
          >
            <h3>Recent Orders</h3>
            <Link to="/admin/orders" style={{ fontSize: 13, color: 'var(--terracotta)' }}>
              View All
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: 14 }}>No orders yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order._id}>
                      <td className="mono">{order.orderRef}</td>
                      <td>{order.userId?.name || order.addressSnapshot?.fullName}</td>
                      <td>{formatCurrency(order.totals.total)}</td>
                      <td>
                        <StatusBadge status={order.orderStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
