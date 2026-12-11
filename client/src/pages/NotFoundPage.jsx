import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="container page-section">
      <div className="empty-state">
        <span className="hero-eyebrow">404 Error</span>
        <h1 style={{ fontSize: 38, marginBottom: 10 }}>Page Not Found</h1>
        <p>The page you requested does not exist or has moved.</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
          <Link to="/" className="btn btn-primary">
            Return Home
          </Link>
          <Link to="/shop" className="btn btn-outline">
            Browse Catalogue
          </Link>
        </div>
      </div>
    </div>
  );
}
