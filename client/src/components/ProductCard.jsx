import { Heart, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { resolveMediaUrl } from '../services/api';
import { formatCurrency } from '../utils/currency';

export default function ProductCard({ product }) {
  const { addItem, toggleWishlist, wishlistIds } = useCart();
  const isSaved = wishlistIds.includes(product._id);
  const outOfStock = product.stock <= 0;
  const hasDiscount = product.compareAtPrice && product.compareAtPrice > product.price;

  const defaultVariant = product.variants?.length
    ? product.variants
        .map((v) => `${v.name}: ${v.options?.[0] || ''}`)
        .filter((s) => !s.endsWith(': '))
        .join(' / ')
    : '';

  return (
    <article className="product-card">
      <div className="product-media">
        <Link to={`/products/${product.slug}`}>
          <img src={resolveMediaUrl(product.images?.[0])} alt={product.name} loading="lazy" />
        </Link>
        {outOfStock ? (
          <span className="product-tag out">Sold Out</span>
        ) : hasDiscount ? (
          <span className="product-tag sale">Workshop Offer</span>
        ) : product.stock <= 5 ? (
          <span className="product-tag">Only {product.stock} left</span>
        ) : null}
        <button
          type="button"
          className={`wishlist-float-btn ${isSaved ? 'saved' : ''}`}
          aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
          onClick={() => toggleWishlist(product._id)}
        >
          <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="product-body">
        <span className="product-category-label">{product.categoryId?.name || 'Home Goods'}</span>
        <Link to={`/products/${product.slug}`} className="product-title">
          {product.name}
        </Link>

        <div className="product-rating-row">
          <Star size={13} fill="var(--ochre)" color="var(--ochre)" />
          <span>{product.averageRating ? product.averageRating.toFixed(1) : 'New'}</span>
          {product.reviewCount > 0 && <span>({product.reviewCount})</span>}
        </div>

        <div className="product-footer">
          <div className="price-wrap">
            <span className="price-current">{formatCurrency(product.price)}</span>
            {hasDiscount && (
              <span className="price-old">{formatCurrency(product.compareAtPrice)}</span>
            )}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={outOfStock}
            onClick={() => addItem(product, 1, defaultVariant)}
          >
            {outOfStock ? 'Out of Stock' : 'Add to Bag'}
          </button>
        </div>
      </div>
    </article>
  );
}
