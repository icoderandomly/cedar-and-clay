import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../services/api';
import { formatCurrency } from '../utils/currency';

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, shipping, tax, total, reloadCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [saveAddress, setSaveAddress] = useState(true);
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India'
  });

  const [paymentMethod, setPaymentMethod] = useState('mock_card');
  const [simulateOutcome, setSimulateOutcome] = useState('success');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/addresses')
      .then((res) => {
        if (!active) return;
        const list = res.data.addresses || [];
        setAddresses(list);
        if (list.length > 0) {
          const def = list.find((a) => a.isDefault) || list[0];
          setSelectedAddressId(def._id);
        } else {
          setUseNewAddress(true);
        }
      })
      .finally(() => {
        if (active) setLoadingAddresses(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (items.length === 0) {
    return (
      <div className="container page-section">
        <div className="empty-state">
          <h2>No items in checkout</h2>
          <p>Add items to your shopping bag before proceeding to checkout.</p>
          <Link to="/shop" className="btn btn-primary">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!useNewAddress && !selectedAddressId) {
      showToast('Please select a shipping address.', 'error');
      return;
    }
    setPlacingOrder(true);
    try {
      const payload = {
        paymentMethod,
        simulateOutcome: paymentMethod === 'cash_on_delivery' ? 'success' : simulateOutcome
      };

      if (useNewAddress) {
        payload.address = newAddress;
        payload.saveAddress = saveAddress;
      } else {
        payload.addressId = selectedAddressId;
      }

      const { data } = await api.post('/orders', payload);
      await reloadCart();
      showToast('Order placed successfully!', 'success');
      navigate(`/orders/${data.order._id}/confirmation`);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="container page-section">
      <div className="section-header">
        <div>
          <h1>Checkout</h1>
          <p className="section-subtitle">
            Select a delivery address and complete the simulated test payment.
          </p>
        </div>
      </div>

      <form onSubmit={handlePlaceOrder} className="checkout-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16
              }}
            >
              <h3>1. Delivery Address</h3>
              {addresses.length > 0 && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setUseNewAddress((prev) => !prev)}
                >
                  {useNewAddress ? 'Choose Saved Address' : '+ Add New Address'}
                </button>
              )}
            </div>

            {loadingAddresses ? (
              <p>Loading saved addresses...</p>
            ) : !useNewAddress && addresses.length > 0 ? (
              <div style={{ display: 'grid', gap: 12 }}>
                {addresses.map((addr) => (
                  <label
                    key={addr._id}
                    style={{
                      display: 'flex',
                      gap: 12,
                      padding: 14,
                      borderRadius: 'var(--radius-sm)',
                      border:
                        selectedAddressId === addr._id
                          ? '2px solid var(--terracotta)'
                          : '1px solid var(--border)',
                      background:
                        selectedAddressId === addr._id ? 'var(--terracotta-soft)' : 'var(--bg-cream)',
                      cursor: 'pointer'
                    }}
                  >
                    <input
                      type="radio"
                      name="addressChoice"
                      checked={selectedAddressId === addr._id}
                      onChange={() => setSelectedAddressId(addr._id)}
                    />
                    <div>
                      <div style={{ fontWeight: 700 }}>
                        {addr.label} — {addr.fullName}{' '}
                        {addr.isDefault && <span className="badge badge-sage">Default</span>}
                      </div>
                      <div style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
                        {addr.street}, {addr.city}, {addr.state} {addr.postalCode}, {addr.country}
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--ink-soft)' }}>Phone: {addr.phone}</div>
                    </div>
                  </label>
                ))}
              </div>
            ) : (
              <div className="form-grid">
                <div className="form-row-2">
                  <div className="field">
                    <label>Address Label</label>
                    <input
                      className="input"
                      value={newAddress.label}
                      onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                      placeholder="Home or Studio"
                    />
                  </div>
                  <div className="field">
                    <label>Recipient Full Name *</label>
                    <input
                      className="input"
                      required
                      value={newAddress.fullName}
                      onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="field">
                    <label>Phone Number *</label>
                    <input
                      className="input"
                      required
                      value={newAddress.phone}
                      onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Country *</label>
                    <input
                      className="input"
                      required
                      value={newAddress.country}
                      onChange={(e) => setNewAddress({ ...newAddress, country: e.target.value })}
                    />
                  </div>
                </div>

                <div className="field">
                  <label>Street Address *</label>
                  <input
                    className="input"
                    required
                    value={newAddress.street}
                    onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                  />
                </div>

                <div className="form-row-2">
                  <div className="field">
                    <label>City *</label>
                    <input
                      className="input"
                      required
                      value={newAddress.city}
                      onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>State / Province *</label>
                    <input
                      className="input"
                      required
                      value={newAddress.state}
                      onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="field">
                    <label>Postal Code *</label>
                    <input
                      className="input"
                      required
                      value={newAddress.postalCode}
                      onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
                    />
                  </div>
                  <div className="field" style={{ justifyContent: 'flex-end' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={saveAddress}
                        onChange={(e) => setSaveAddress(e.target.checked)}
                      />
                      Save to address book
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <ShieldCheck size={18} color="var(--sage)" />
              <h3>2. Simulated Test Payment</h3>
            </div>
            <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginBottom: 16 }}>
              This storefront runs in clearly labelled demo mode. No real card numbers or bank
              credentials are requested or stored.
            </p>

            <div className="form-grid">
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: 12,
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'mock_card'}
                  onChange={() => setPaymentMethod('mock_card')}
                />
                <div>
                  <strong>Mock Card Payment (Test Sandbox)</strong>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                    Instant approval simulation
                  </div>
                </div>
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: 12,
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'mock_upi'}
                  onChange={() => setPaymentMethod('mock_upi')}
                />
                <div>
                  <strong>Mock Digital Wallet / UPI (Test Sandbox)</strong>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                    Simulated wallet confirmation
                  </div>
                </div>
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: 12,
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'cash_on_delivery'}
                  onChange={() => setPaymentMethod('cash_on_delivery')}
                />
                <div>
                  <strong>Cash on Delivery (Demo)</strong>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                    Marked as Pending until delivered by admin
                  </div>
                </div>
              </label>

              {paymentMethod !== 'cash_on_delivery' && (
                <div
                  style={{
                    marginTop: 6,
                    padding: 12,
                    background: 'var(--ochre-soft)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 13.5
                  }}
                >
                  <div style={{ fontWeight: 600, marginBottom: 6 }}>Demo Gateway Outcome:</div>
                  <div style={{ display: 'flex', gap: 18 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="simOutcome"
                        checked={simulateOutcome === 'success'}
                        onChange={() => setSimulateOutcome('success')}
                      />
                      Approve Test Payment
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="simOutcome"
                        checked={simulateOutcome === 'failure'}
                        onChange={() => setSimulateOutcome('failure')}
                      />
                      Simulate Declined Payment
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <aside className="card">
          <h3 style={{ marginBottom: 16 }}>Order Review ({items.length})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
            {items.map((item) => (
              <div
                key={item._id}
                style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 14 }}
              >
                <div>
                  <strong>{item.name}</strong> × {item.quantity}
                  {item.selectedVariant && (
                    <div style={{ fontSize: 12, color: 'var(--ink-soft)' }}>
                      {item.selectedVariant}
                    </div>
                  )}
                </div>
                <span style={{ fontWeight: 600 }}>{formatCurrency(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
            <div className="summary-line">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="summary-line">
              <span>Shipping</span>
              <span>{shipping === 0 ? 'Free' : formatCurrency(shipping)}</span>
            </div>
            <div className="summary-line">
              <span>GST (5%)</span>
              <span>{formatCurrency(tax)}</span>
            </div>
            <div className="summary-total">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 20 }}
            disabled={placingOrder}
          >
            {placingOrder ? 'Processing Order...' : 'Complete Test Order'}
          </button>
        </aside>
      </form>
    </div>
  );
}
