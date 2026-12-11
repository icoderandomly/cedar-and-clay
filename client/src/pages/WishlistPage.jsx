import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import api, { resolveMediaUrl } from '../services/api';
import { formatCurrency } from '../utils/currency';

export default function WishlistPage() {
  const { isAuthenticated } = useAuth();
  const { addItem, toggleWishlist } = useCart();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadWishlist = async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get('/wishlist');
      setProducts(data.products || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWishlist();
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="container page-section">
        <div className="empty-state">
          <h2>Saved Wishlist</h2>
          <p>Sign in to view and manage your saved workshop items.</p>
          <Link to="/login" className="btn btn-primary">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container page-section">
      <div className="section-header">
        <div>
          <h1>Saved Wishlist</h1>
          <p className="section-subtitle">Pieces saved to your account for later.</p>
        </div>
      </div>

      {loading ? (
        <p>Loading saved items...</p>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <h3>Nothing saved yet</h3>
          <p>Tap the heart button on any product card to keep it here.</p>
          <Link to="/shop" className="btn btn-primary">
            Browse Goods
          </Link>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <div key={product._id} className="product-card">
              <Link to={`/products/${product.slug}`} className="product-media">
                <img src={resolveMediaUrl(product.images?.[0])} alt={product.name} />
              </Link>
              <div className="product-body">
                <span className="product-category-label">
                  {product.categoryId?.name || 'Home Goods'}
                </span>
                <Link to={`/products/${product.slug}`} className="product-title">
                  {product.name}
                </Link>
                <div className="price-current">{formatCurrency(product.price)}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 10 }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1 }}
                    disabled={product.stock <= 0}
                    onClick={() => addItem(product, 1)}
                  >
                    {product.stock <= 0 ? 'Sold Out' : 'Move to Bag'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    aria-label="Remove from wishlist"
                    onClick={async () => {
                      await toggleWishlist(product._id);
                      setProducts((prev) => prev.filter((item) => item._id !== product._id));
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
