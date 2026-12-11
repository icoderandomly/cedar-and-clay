import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage, resolveMediaUrl } from '../services/api';
import { formatCurrency } from '../utils/currency';

const ORDER_STEPS = ['Placed', 'Confirmed', 'Shipped', 'Delivered'];

export default function OrderDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    api
      .get(`/orders/${id}`)
      .then((res) => setOrder(res.data.order))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      const { data } = await api.patch(`/orders/${order._id}/cancel`);
      setOrder(data.order);
      showToast('Order cancelled and stock restored.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setCancelling(false);
      setConfirmCancel(false);
    }
  };

  if (loading) {
    return (
      <div className="container page-section">
        <p>Loading order details...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container page-section">
        <div className="empty-state">
          <h3>Order unavailable</h3>
          <p>{error}</p>
          <Link to="/account/orders" className="btn btn-primary">
            Back to Orders
          </Link>
        </div>
      </div>
    );
  }

  const currentStepIndex = ORDER_STEPS.indexOf(order.orderStatus);
  const canCancel = ['Placed', 'Confirmed'].includes(order.orderStatus);

  return (
    <div className="container page-section" style={{ maxWidth: 920 }}>
      <div className="section-header">
        <div>
          <Link to="/account/orders" style={{ fontSize: 13.5, color: 'var(--terracotta)' }}>
            &larr; Back to My Orders
          </Link>
          <h1 style={{ marginTop: 6 }}>
            Order <span className="mono">{order.orderRef}</span>
          </h1>
          <p className="section-subtitle">
            Placed on {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <StatusBadge status={order.orderStatus} />
          <StatusBadge status={order.paymentStatus} />
          {canCancel && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setConfirmCancel(true)}
            >
              Cancel Order
            </button>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 22 }}>
        <h3 style={{ marginBottom: 10 }}>Fulfillment Progress</h3>
        {order.orderStatus === 'Cancelled' ? (
          <p style={{ color: 'var(--danger)', fontWeight: 600 }}>
            This order has been cancelled. Stock was returned to inventory.
          </p>
        ) : (
          <div className="timeline">
            {ORDER_STEPS.map((step, index) => (
              <div
                key={step}
                className={`timeline-step ${index <= currentStepIndex ? 'done' : ''}`}
              >
                <div style={{ fontSize: 11, textTransform: 'uppercase' }}>Step {index + 1}</div>
                <div>{step}</div>
              </div>
            ))}
          </div>
        )}

        <h4 style={{ marginTop: 18, marginBottom: 8 }}>Activity Log</h4>
        <div style={{ display: 'grid', gap: 6, fontSize: 13.5, color: 'var(--ink-muted)' }}>
          {(order.statusHistory || []).map((entry, idx) => (
            <div key={idx}>
              <strong>{entry.status}</strong> — {entry.note} (
              {new Date(entry.updatedAt).toLocaleString()})
            </div>
          ))}
        </div>
      </div>

      <div className="cart-layout">
        <div className="card">
          <h3 style={{ marginBottom: 14 }}>Items</h3>
          {order.itemsSnapshot.map((item, idx) => (
            <div key={idx} className="cart-item-row">
              <div className="cart-item-thumb">
                <img src={resolveMediaUrl(item.image)} alt={item.name} />
              </div>
              <div>
                <Link
                  to={`/products/${item.slug}`}
                  style={{ fontFamily: 'var(--font-serif)', fontWeight: 600, fontSize: 16 }}
                >
                  {item.name}
                </Link>
                {item.selectedVariant && (
                  <div style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{item.selectedVariant}</div>
                )}
                <div style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
                  Qty: {item.quantity} × {formatCurrency(item.price)}
                </div>
              </div>
              <strong>{formatCurrency(item.price * item.quantity)}</strong>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gap: 18 }}>
          <div className="card">
            <h4 style={{ marginBottom: 8 }}>Shipping Address</h4>
            <p style={{ fontSize: 14, color: 'var(--ink-muted)' }}>
              {order.addressSnapshot.fullName}
              <br />
              {order.addressSnapshot.street}
              <br />
              {order.addressSnapshot.city}, {order.addressSnapshot.state}{' '}
              {order.addressSnapshot.postalCode}
              <br />
              {order.addressSnapshot.country}
              <br />
              Phone: {order.addressSnapshot.phone}
            </p>
          </div>

          <div className="card">
            <h4 style={{ marginBottom: 10 }}>Payment Summary</h4>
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
      </div>

      <ConfirmModal
        open={confirmCancel}
        title="Cancel Order"
        message="Are you sure you want to cancel this order? Items will be returned to workshop stock."
        confirmLabel="Yes, Cancel Order"
        loading={cancelling}
        onConfirm={handleCancelOrder}
        onCancel={() => setConfirmCancel(false)}
      />
    </div>
  );
}
