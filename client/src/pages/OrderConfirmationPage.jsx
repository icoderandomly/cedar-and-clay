import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import api, { getErrorMessage } from '../services/api';
import { formatCurrency } from '../utils/currency';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/orders/${id}`)
      .then((res) => setOrder(res.data.order))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="container page-section">
        <p>Loading receipt...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container page-section">
        <div className="empty-state">
          <h3>Order not found</h3>
          <p>{error}</p>
          <Link to="/shop" className="btn btn-primary">
            Return to Store
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container page-section" style={{ maxWidth: 760 }}>
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <CheckCircle2 size={32} color="var(--sage)" />
          <div>
            <h1>Thank you for your order</h1>
            <p style={{ color: 'var(--ink-muted)', fontSize: 14 }}>
              Order Reference: <span className="mono">{order.orderRef}</span>
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 20,
            padding: '12px 14px',
            background: 'var(--bg-stone)',
            borderRadius: 'var(--radius-sm)'
          }}
        >
          <span>
            Order Status: <StatusBadge status={order.orderStatus} />
          </span>
          <span>
            Payment: <StatusBadge status={order.paymentStatus} />
          </span>
        </div>

        <h4 style={{ marginBottom: 10 }}>Items Ordered</h4>
        <div style={{ borderTop: '1px solid var(--border)', marginBottom: 16 }}>
          {order.itemsSnapshot.map((item, idx) => (
            <div
              key={`${item.productId}-${idx}`}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '10px 0',
                borderBottom: '1px solid var(--border)'
              }}
            >
              <div>
                <strong>{item.name}</strong> × {item.quantity}
                {item.selectedVariant && (
                  <div style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>
                    {item.selectedVariant}
                  </div>
                )}
              </div>
              <strong>{formatCurrency(item.price * item.quantity)}</strong>
            </div>
          ))}
        </div>

        <div className="form-row-2" style={{ marginBottom: 22 }}>
          <div>
            <h4 style={{ marginBottom: 6 }}>Shipping To</h4>
            <p style={{ fontSize: 14, color: 'var(--ink-muted)' }}>
              {order.addressSnapshot.fullName}
              <br />
              {order.addressSnapshot.street}
              <br />
              {order.addressSnapshot.city}, {order.addressSnapshot.state}{' '}
              {order.addressSnapshot.postalCode}
              <br />
              {order.addressSnapshot.country}
            </p>
          </div>
          <div>
            <h4 style={{ marginBottom: 6 }}>Receipt Totals</h4>
            <div className="summary-line">
              <span>Subtotal</span>
              <span>{formatCurrency(order.totals.subtotal)}</span>
            </div>
            <div className="summary-line">
              <span>Shipping</span>
              <span>
                {order.totals.shipping === 0 ? 'Free' : formatCurrency(order.totals.shipping)}
              </span>
            </div>
            <div className="summary-line">
              <span>GST</span>
              <span>{formatCurrency(order.totals.tax)}</span>
            </div>
            <div className="summary-total">
              <span>Total</span>
              <span>{formatCurrency(order.totals.total)}</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link to={`/account/orders/${order._id}`} className="btn btn-primary">
            Track Order Status
          </Link>
          <Link to="/shop" className="btn btn-outline">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
