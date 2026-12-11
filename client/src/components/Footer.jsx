import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand-mark" style={{ color: '#fff', marginBottom: 12 }}>
              <span className="brand-dot" />
              Cedar &amp; Clay
            </div>
            <p style={{ color: '#cbbba9', fontSize: 14, maxWidth: 320 }}>
              Quiet, enduring homeware crafted in small kiln runs and woodshops. Designed for daily
              rituals at the table, desk, and kitchen.
            </p>
          </div>

          <div className="footer-col">
            <h4>Catalogue</h4>
            <Link to="/shop">All Goods</Link>
            <Link to="/category/tableware-mugs">Tableware &amp; Mugs</Link>
            <Link to="/category/coffee-tea">Coffee &amp; Tea</Link>
            <Link to="/category/home-textiles">Home Textiles</Link>
            <Link to="/category/wood-brass">Wood &amp; Brass</Link>
          </div>

          <div className="footer-col">
            <h4>Customer Care</h4>
            <Link to="/account">My Account</Link>
            <Link to="/account/orders">Order Tracking</Link>
            <Link to="/wishlist">Saved Wishlist</Link>
            <Link to="/cart">Shopping Bag</Link>
          </div>

          <div className="footer-col">
            <h4>Demo Store Info</h4>
            <p style={{ fontSize: 13.5, color: '#d7c8b8', marginBottom: 8 }}>
              Jaipur Workshop · Mon–Sat 10am–6pm
            </p>
            <p style={{ fontSize: 13.5, color: '#d7c8b8' }}>
              All checkout payments run in clearly labelled test simulation mode.
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <span>&copy; {new Date().getFullYear()} Cedar &amp; Clay Goods Co.</span>
          <span>Capstone Project · Harsh Singh (Roll No: 2501730400)</span>
        </div>
      </div>
    </footer>
  );
}
