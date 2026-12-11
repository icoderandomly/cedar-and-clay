import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setResetCode(data.resetCode);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container auth-wrap">
      <div className="card">
        <h1 style={{ fontSize: 26, marginBottom: 6 }}>Forgot Password</h1>
        <p style={{ color: 'var(--ink-muted)', fontSize: 14, marginBottom: 20 }}>
          Enter your account email to generate a 15-minute reset code for local demo testing.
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

        {resetCode ? (
          <div className="demo-box" style={{ marginTop: 0 }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Test Reset Code Issued</div>
            <p style={{ marginBottom: 10 }}>
              Use code <strong className="mono">{resetCode}</strong> on the reset password screen.
            </p>
            <Link
              to={`/reset-password?email=${encodeURIComponent(email)}&code=${encodeURIComponent(resetCode)}`}
              className="btn btn-primary btn-sm"
            >
              Continue to Reset Password
            </Link>
          </div>
        ) : (
          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="forgotEmail">Account Email</label>
              <input
                id="forgotEmail"
                type="email"
                className="input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Generating code...' : 'Generate Reset Code'}
            </button>
          </form>
        )}

        <p style={{ marginTop: 18, fontSize: 14, textAlign: 'center' }}>
          <Link to="/login" style={{ color: 'var(--terracotta)' }}>
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
