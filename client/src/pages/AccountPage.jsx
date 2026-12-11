import { useEffect, useState } from 'react';
import { Heart, LogOut, MapPin, Package, Settings, Trash2 } from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../services/api';
import { formatCurrency } from '../utils/currency';

export default function AccountPage() {
  const { user, logout, updateUserState } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const activeTab = location.pathname.includes('/orders')
    ? 'orders'
    : location.pathname.includes('/addresses')
      ? 'addresses'
      : location.pathname.includes('/settings')
        ? 'settings'
        : 'orders';

  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || ''
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [showAddrForm, setShowAddrForm] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState(null);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: false
  });
  const [deleteAddrId, setDeleteAddrId] = useState(null);

  useEffect(() => {
    setProfileForm({ name: user?.name || '', phone: user?.phone || '' });
  }, [user]);

  useEffect(() => {
    let active = true;
    async function loadAccountData() {
      setLoading(true);
      try {
        const [ordersRes, addrRes] = await Promise.all([
          api.get('/orders/mine'),
          api.get('/addresses')
        ]);
        if (!active) return;
        setOrders(ordersRes.data.orders || []);
        setAddresses(addrRes.data.addresses || []);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAccountData();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/profile', profileForm);
      updateUserState(data.user);
      showToast('Profile details updated.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    try {
      await api.put('/auth/password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const resetAddrForm = () => {
    setShowAddrForm(false);
    setEditingAddrId(null);
    setAddrForm({
      label: 'Home',
      fullName: user?.name || '',
      phone: user?.phone || '',
      street: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'India',
      isDefault: false
    });
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    try {
      if (editingAddrId) {
        const { data } = await api.put(`/addresses/${editingAddrId}`, addrForm);
        setAddresses((prev) => prev.map((a) => (a._id === editingAddrId ? data.address : a)));
        showToast('Address updated.', 'success');
      } else {
        const { data } = await api.post('/addresses', addrForm);
        setAddresses((prev) => [data.address, ...prev]);
        showToast('Address added.', 'success');
      }
      const refreshed = await api.get('/addresses');
      setAddresses(refreshed.data.addresses || []);
      resetAddrForm();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const confirmDeleteAddress = async () => {
    if (!deleteAddrId) return;
    try {
      await api.delete(`/addresses/${deleteAddrId}`);
      const refreshed = await api.get('/addresses');
      setAddresses(refreshed.data.addresses || []);
      showToast('Address removed.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleteAddrId(null);
    }
  };

  return (
    <div className="container page-section">
      <div className="section-header">
        <div>
          <h1>Hello, {user?.name}</h1>
          <p className="section-subtitle">{user?.email}</p>
        </div>
      </div>

      <div className="dashboard-shell">
        <aside className="dashboard-sidebar">
          <NavLink
            to="/account/orders"
            className={`sidebar-link ${activeTab === 'orders' ? 'active' : ''}`}
          >
            <Package size={16} /> My Orders ({orders.length})
          </NavLink>
          <NavLink
            to="/account/addresses"
            className={`sidebar-link ${activeTab === 'addresses' ? 'active' : ''}`}
          >
            <MapPin size={16} /> Saved Addresses ({addresses.length})
          </NavLink>
          <NavLink
            to="/account/settings"
            className={`sidebar-link ${activeTab === 'settings' ? 'active' : ''}`}
          >
            <Settings size={16} /> Profile &amp; Password
          </NavLink>
          <Link to="/wishlist" className="sidebar-link">
            <Heart size={16} /> Wishlist
          </Link>
          <button
            type="button"
            className="sidebar-link"
            style={{ width: '100%', background: 'none', border: 'none', textAlign: 'left' }}
            onClick={async () => {
              await logout();
              navigate('/');
            }}
          >
            <LogOut size={16} /> Sign Out
          </button>
        </aside>

        <div>
          {loading ? (
            <div className="card">Loading account details...</div>
          ) : activeTab === 'orders' ? (
            <div className="card">
              <h2 style={{ marginBottom: 18 }}>Order History</h2>
              {orders.length === 0 ? (
                <div className="empty-state" style={{ border: 'none', padding: '24px 0' }}>
                  <h3>No orders placed yet</h3>
                  <p>Once you complete checkout, your order tracking will appear here.</p>
                  <Link to="/shop" className="btn btn-primary btn-sm">
                    Browse Store
                  </Link>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Order Ref</th>
                        <th>Date</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order) => (
                        <tr key={order._id}>
                          <td className="mono">{order.orderRef}</td>
                          <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                          <td>{order.itemsSnapshot.reduce((s, i) => s + i.quantity, 0)}</td>
                          <td>
                            <strong>{formatCurrency(order.totals.total)}</strong>
                          </td>
                          <td>
                            <StatusBadge status={order.orderStatus} />
                          </td>
                          <td>
                            <Link
                              to={`/account/orders/${order._id}`}
                              className="btn btn-outline btn-sm"
                            >
                              Track / View
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : activeTab === 'addresses' ? (
            <div className="card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 18
                }}
              >
                <h2>Saved Delivery Addresses</h2>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    if (showAddrForm) resetAddrForm();
                    else setShowAddrForm(true);
                  }}
                >
                  {showAddrForm ? 'Close Form' : '+ Add Address'}
                </button>
              </div>

              {showAddrForm && (
                <form
                  className="form-grid"
                  onSubmit={handleSaveAddress}
                  style={{
                    background: 'var(--bg-stone)',
                    padding: 18,
                    borderRadius: 'var(--radius-sm)',
                    marginBottom: 20
                  }}
                >
                  <div className="form-row-2">
                    <div className="field">
                      <label>Label</label>
                      <input
                        className="input"
                        value={addrForm.label}
                        onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Full Name *</label>
                      <input
                        className="input"
                        required
                        value={addrForm.fullName}
                        onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-row-2">
                    <div className="field">
                      <label>Phone *</label>
                      <input
                        className="input"
                        required
                        value={addrForm.phone}
                        onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Country *</label>
                      <input
                        className="input"
                        required
                        value={addrForm.country}
                        onChange={(e) => setAddrForm({ ...addrForm, country: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label>Street Address *</label>
                    <input
                      className="input"
                      required
                      value={addrForm.street}
                      onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                    />
                  </div>
                  <div className="form-row-2">
                    <div className="field">
                      <label>City *</label>
                      <input
                        className="input"
                        required
                        value={addrForm.city}
                        onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>State / Region *</label>
                      <input
                        className="input"
                        required
                        value={addrForm.state}
                        onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-row-2">
                    <div className="field">
                      <label>Postal Code *</label>
                      <input
                        className="input"
                        required
                        value={addrForm.postalCode}
                        onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })}
                      />
                    </div>
                    <div className="field" style={{ justifyContent: 'flex-end' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <input
                          type="checkbox"
                          checked={addrForm.isDefault}
                          onChange={(e) =>
                            setAddrForm({ ...addrForm, isDefault: e.target.checked })
                          }
                        />
                        Set as default address
                      </label>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button type="submit" className="btn btn-primary btn-sm">
                      {editingAddrId ? 'Update Address' : 'Save Address'}
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={resetAddrForm}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {addresses.length === 0 ? (
                <p style={{ color: 'var(--ink-muted)' }}>No saved addresses yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: 12 }}>
                  {addresses.map((addr) => (
                    <div
                      key={addr._id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        padding: 14,
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-sm)'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>
                          {addr.label} — {addr.fullName}{' '}
                          {addr.isDefault && <span className="badge badge-sage">Default</span>}
                        </div>
                        <div style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
                          {addr.street}, {addr.city}, {addr.state} {addr.postalCode}, {addr.country}
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--ink-soft)' }}>
                          Phone: {addr.phone}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            setEditingAddrId(addr._id);
                            setAddrForm({
                              label: addr.label,
                              fullName: addr.fullName,
                              phone: addr.phone,
                              street: addr.street,
                              city: addr.city,
                              state: addr.state,
                              postalCode: addr.postalCode,
                              country: addr.country,
                              isDefault: addr.isDefault
                            });
                            setShowAddrForm(true);
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          aria-label="Delete address"
                          onClick={() => setDeleteAddrId(addr._id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 22 }}>
              <div className="card">
                <h2 style={{ marginBottom: 16 }}>Account Details</h2>
                <form className="form-grid" onSubmit={handleSaveProfile}>
                  <div className="form-row-2">
                    <div className="field">
                      <label>Full Name</label>
                      <input
                        className="input"
                        required
                        value={profileForm.name}
                        onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Phone Number</label>
                      <input
                        className="input"
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label>Email Address</label>
                    <input className="input" value={user?.email || ''} disabled />
                  </div>
                  <div>
                    <button type="submit" className="btn btn-primary btn-sm">
                      Save Profile
                    </button>
                  </div>
                </form>
              </div>

              <div className="card">
                <h2 style={{ marginBottom: 16 }}>Change Password</h2>
                <form className="form-grid" onSubmit={handleChangePassword}>
                  <div className="field">
                    <label>Current Password</label>
                    <input
                      type="password"
                      className="input"
                      required
                      value={passwordForm.currentPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-row-2">
                    <div className="field">
                      <label>New Password</label>
                      <input
                        type="password"
                        className="input"
                        required
                        value={passwordForm.newPassword}
                        onChange={(e) =>
                          setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                        }
                      />
                    </div>
                    <div className="field">
                      <label>Confirm New Password</label>
                      <input
                        type="password"
                        className="input"
                        required
                        value={passwordForm.confirmPassword}
                        onChange={(e) =>
                          setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <button type="submit" className="btn btn-secondary btn-sm">
                      Update Password
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteAddrId)}
        title="Delete Saved Address"
        message="Are you sure you want to delete this shipping address?"
        confirmLabel="Delete Address"
        onConfirm={confirmDeleteAddress}
        onCancel={() => setDeleteAddrId(null)}
      />
    </div>
  );
}
