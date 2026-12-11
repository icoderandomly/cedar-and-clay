import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../services/api';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [resetCode, setResetCode] = useState(searchParams.get('code') || '');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/reset-password', { email, resetCode, newPassword });
      showToast('Password updated. You can now sign in.', 'success');
      navigate('/login');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container auth-wrap">
      <div className="card">
        <h1 style={{ fontSize: 26, marginBottom: 6 }}>Reset Password</h1>
        <p style={{ color: 'var(--ink-muted)', fontSize: 14, marginBottom: 20 }}>
          Enter your email, reset code, and new password.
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
            <label>Account Email</label>
            <input
              type="email"
              className="input"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Reset Code</label>
            <input
              className="input mono"
              required
              value={resetCode}
              onChange={(e) => setResetCode(e.target.value)}
              placeholder="6-character code"
            />
          </div>
          <div className="field">
            <label>New Password</label>
            <input
              type="password"
              className="input"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Updating...' : 'Reset Password'}
          </button>
        </form>

        <p style={{ marginTop: 18, fontSize: 14, textAlign: 'center' }}>
          <Link to="/login" style={{ color: 'var(--terracotta)' }}>
            Return to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
