import { useState } from 'react';
import { Heart, Menu, Search, Shield, ShoppingBag, User, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount, wishlistIds } = useCart();
  const [query, setQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    setMobileOpen(false);
    navigate(trimmed ? `/shop?search=${encodeURIComponent(trimmed)}` : '/shop');
  };

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <>
      <div className="announcement-bar">
        Complimentary standard shipping on orders over ₹2,000 · Small-batch studio goods
      </div>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand-mark" onClick={() => setMobileOpen(false)}>
            <span className="brand-dot" />
            Cedar &amp; Clay
          </Link>

          <nav className="nav-links" aria-label="Main navigation">
            <NavLink to="/" end>
              Home
            </NavLink>
            <NavLink to="/shop">Shop All</NavLink>
            <NavLink to="/category/tableware-mugs">Tableware</NavLink>
            <NavLink to="/category/coffee-tea">Coffee &amp; Tea</NavLink>
            <NavLink to="/category/wood-brass">Wood &amp; Brass</NavLink>
            {isAdmin && (
              <NavLink to="/admin" style={{ color: 'var(--terracotta)', fontWeight: 600 }}>
                Admin Studio
              </NavLink>
            )}
          </nav>

          <form className="header-search" onSubmit={handleSearch}>
            <input
              type="search"
              placeholder="Search stoneware, linen..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search products"
            />
            <button type="submit" aria-label="Submit search">
              <Search size={16} />
            </button>
          </form>

          <div className="header-actions">
            <Link to="/wishlist" className="icon-btn" aria-label="Wishlist">
              <Heart size={16} />
              {wishlistIds.length > 0 && <span className="count-pill">{wishlistIds.length}</span>}
            </Link>

            <Link to="/cart" className="icon-btn" aria-label="Shopping bag">
              <ShoppingBag size={16} />
              <span>Bag</span>
              {itemCount > 0 && <span className="count-pill">{itemCount}</span>}
            </Link>

            {isAuthenticated ? (
              <Link to={isAdmin ? '/admin' : '/account'} className="icon-btn">
                {isAdmin ? <Shield size={16} /> : <User size={16} />}
                <span>{user.name.split(' ')[0]}</span>
              </Link>
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm">
                Sign In
              </Link>
            )}

            <button
              type="button"
              className="mobile-toggle"
              aria-label="Toggle menu"
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div
            style={{
              borderTop: '1px solid var(--border)',
              background: 'var(--bg-cream)',
              padding: '16px 24px'
            }}
          >
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              <input
                className="input"
                type="search"
                placeholder="Search catalogue..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Go
              </button>
            </form>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontWeight: 500 }}>
              <Link to="/" onClick={() => setMobileOpen(false)}>
                Home
              </Link>
              <Link to="/shop" onClick={() => setMobileOpen(false)}>
                Shop All
              </Link>
              <Link to="/category/tableware-mugs" onClick={() => setMobileOpen(false)}>
                Tableware &amp; Mugs
              </Link>
              <Link to="/category/coffee-tea" onClick={() => setMobileOpen(false)}>
                Coffee &amp; Tea
              </Link>
              <Link to="/wishlist" onClick={() => setMobileOpen(false)}>
                Wishlist ({wishlistIds.length})
              </Link>
              {isAuthenticated ? (
                <>
                  <Link to="/account" onClick={() => setMobileOpen(false)}>
                    My Account &amp; Orders
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" onClick={() => setMobileOpen(false)}>
                      Admin Studio
                    </Link>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleLogout}
                    style={{ alignSelf: 'flex-start' }}
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  Sign In / Register
                </Link>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
