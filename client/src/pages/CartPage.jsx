import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { resolveMediaUrl } from '../services/api';
import { formatCurrency } from '../utils/currency';

export default function CartPage() {
  const { items, subtotal, shipping, tax, total, updateQuantity, removeItem, clearBag } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [confirmClear, setConfirmClear] = useState(false);

  const amountToFreeShipping = Math.max(0, 2000 - subtotal);
  const hasStockIssue = items.some((item) => item.stock <= 0 || item.quantity > item.stock);

  const handleCheckout = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="container page-section">
      <div className="section-header">
        <div>
          <h1>Your Shopping Bag</h1>
          <p className="section-subtitle">
            {isAuthenticated
              ? 'Your bag is synced with your account database.'
              : 'Sign in at checkout to save and complete your order.'}
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setConfirmClear(true)}
          >
            Clear Bag
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="empty-state">
          <h3>Your shopping bag is empty</h3>
          <p>Browse our latest kiln and woodshop arrivals to add items.</p>
          <Link to="/shop" className="btn btn-primary">
            Explore Catalogue
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="card">
            {items.map((item) => (
              <div key={item._id} className="cart-item-row">
                <Link to={`/products/${item.slug}`} className="cart-item-thumb">
                  <img src={resolveMediaUrl(item.image)} alt={item.name} />
                </Link>

                <div>
                  <Link
                    to={`/products/${item.slug}`}
                    style={{ fontFamily: 'var(--font-serif)', fontSize: 17, fontWeight: 600 }}
                  >
                    {item.name}
                  </Link>
                  {item.selectedVariant && (
                    <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 2 }}>
                      {item.selectedVariant}
                    </div>
                  )}
                  <div style={{ fontSize: 14, fontWeight: 600, marginTop: 6 }}>
                    {formatCurrency(item.price)} each
                  </div>
                  {(item.stock <= 0 || item.quantity > item.stock) && (
                    <div style={{ marginTop: 6 }}>
                      <span className="badge badge-danger">
                        {item.stock <= 0
                          ? 'Out of stock — remove to check out'
                          : `Only ${item.stock} left in stock`}
                      </span>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div className="qty-stepper">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item._id, item.quantity - 1)}
                      aria-label="Decrease quantity"
                    >
                      -
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item._id, item.quantity + 1)}
                      disabled={item.quantity >= item.stock}
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>

                  <div style={{ minWidth: 80, textAlign: 'right', fontWeight: 700 }}>
                    {formatCurrency(item.price * item.quantity)}
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => removeItem(item._id)}
                    aria-label="Remove item"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="card">
            <h3 style={{ marginBottom: 16 }}>Order Summary</h3>

            <div
              style={{
                background: 'var(--bg-stone)',
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                fontSize: 13,
                marginBottom: 18
              }}
            >
              {amountToFreeShipping === 0
                ? 'You qualify for complimentary standard shipping.'
                : `Add ${formatCurrency(amountToFreeShipping)} more to unlock free shipping.`}
            </div>

            <div className="summary-line">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="summary-line">
              <span>Shipping</span>
              <span>{shipping === 0 ? 'Free' : formatCurrency(shipping)}</span>
            </div>
            <div className="summary-line">
              <span>Estimated GST (5%)</span>
              <span>{formatCurrency(tax)}</span>
            </div>
            <div className="summary-total">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 20 }}
              disabled={hasStockIssue}
              onClick={handleCheckout}
            >
              {hasStockIssue
                ? 'Adjust Stock Before Checkout'
                : isAuthenticated
                  ? 'Proceed to Checkout'
                  : 'Sign In to Checkout'}
            </button>
          </aside>
        </div>
      )}

      <ConfirmModal
        open={confirmClear}
        title="Empty Shopping Bag"
        message="Remove all items from your shopping bag?"
        confirmLabel="Clear Bag"
        onConfirm={async () => {
          await clearBag();
          setConfirmClear(false);
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
