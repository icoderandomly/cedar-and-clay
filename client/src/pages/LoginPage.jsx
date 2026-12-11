import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submitCredentials = async (targetEmail, targetPassword) => {
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await login({ email: targetEmail, password: targetPassword });
      showToast(`Welcome back, ${loggedUser.name}!`, 'success');
      if (loggedUser.role === 'admin' && redirectTo === '/') {
        navigate('/admin', { replace: true });
      } else {
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitCredentials(email, password);
  };

  return (
    <div className="container auth-wrap">
      <div className="card">
        <h1 style={{ fontSize: 28, marginBottom: 6 }}>Sign In</h1>
        <p style={{ color: 'var(--ink-muted)', fontSize: 14, marginBottom: 22 }}>
          Access your saved bag, wishlist, addresses, and order tracking.
        </p>

        {error && (
          <div
            style={{
              background: 'var(--danger-soft)',
              color: 'var(--danger)',
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              fontSize: 13.5,
              marginBottom: 16
            }}
          >
            {error}
          </div>
        )}

        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="loginEmail">Email Address</label>
            <input
              id="loginEmail"
              type="email"
              className="input"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="loginPassword">Password</label>
              <Link to="/forgot-password" style={{ fontSize: 12.5, color: 'var(--terracotta)' }}>
                Forgot password?
              </Link>
            </div>
            <input
              id="loginPassword"
              type="password"
              className="input"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="demo-box">
          <div style={{ fontWeight: 700, marginBottom: 8 }}>Quick Demo Accounts</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span>
                Customer: <strong>customer@cedarandclay.com</strong>
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => submitCredentials('customer@cedarandclay.com', 'Customer@123')}
              >
                Use Customer
              </button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span>
                Admin: <strong>admin@cedarandclay.com</strong>
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => submitCredentials('admin@cedarandclay.com', 'Admin@123')}
              >
                Use Admin
              </button>
            </div>
          </div>
        </div>

        <p style={{ marginTop: 18, fontSize: 14, color: 'var(--ink-muted)', textAlign: 'center' }}>
          New to Cedar &amp; Clay?{' '}
          <Link to="/register" style={{ color: 'var(--terracotta)', fontWeight: 600 }}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
