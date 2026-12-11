import { useEffect, useState } from 'react';
import { Heart, ShoppingBag, Star, Trash2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage, resolveMediaUrl } from '../services/api';
import { formatCurrency } from '../utils/currency';

export default function ProductDetailPage() {
  const { slugOrId } = useParams();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { addItem, toggleWishlist, wishlistIds } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState({});
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [deleteReviewId, setDeleteReviewId] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadProduct() {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/products/${slugOrId}`);
        if (!active) return;
        const prod = data.product;
        setProduct(prod);
        setSelectedImage(0);
        setQuantity(1);

        const initialOpts = {};
        for (const variant of prod.variants || []) {
          if (variant.options?.length) {
            initialOpts[variant.name] = variant.options[0];
          }
        }
        setSelectedOptions(initialOpts);

        const revRes = await api.get(`/products/${prod._id}/reviews`);
        if (active) setReviews(revRes.data.reviews || []);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Product not found.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProduct();
    return () => {
      active = false;
    };
  }, [slugOrId]);

  if (loading) {
    return (
      <div className="container page-section">
        <p>Loading item details...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container page-section">
        <div className="empty-state">
          <h2>Item Unavailable</h2>
          <p>{error || 'We could not locate that piece.'}</p>
          <Link to="/shop" className="btn btn-primary">
            Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  const isSaved = wishlistIds.includes(product._id);
  const outOfStock = product.stock <= 0;
  const variantString = Object.entries(selectedOptions)
    .map(([k, v]) => `${k}: ${v}`)
    .join(' / ');

  const handleAddToBag = async () => {
    await addItem(product, quantity, variantString);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim() || reviewComment.trim().length < 5) {
      showToast('Please write at least 5 characters for your review.', 'error');
      return;
    }

    setSubmittingReview(true);
    try {
      const { data } = await api.post(`/products/${product._id}/reviews`, {
        rating,
        title: reviewTitle,
        comment: reviewComment
      });
      setReviews((prev) => [data.review, ...prev]);
      const refreshed = await api.get(`/products/${product._id}`);
      setProduct(refreshed.data.product);
      setReviewTitle('');
      setReviewComment('');
      setRating(5);
      showToast('Thank you! Your review has been published.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const confirmDeleteReview = async () => {
    if (!deleteReviewId) return;
    try {
      await api.delete(`/reviews/${deleteReviewId}`);
      setReviews((prev) => prev.filter((r) => r._id !== deleteReviewId));
      const refreshed = await api.get(`/products/${product._id}`);
      setProduct(refreshed.data.product);
      showToast('Review deleted.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleteReviewId(null);
    }
  };

  return (
    <div className="container page-section">
      <div style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginBottom: 22 }}>
        <Link to="/">Home</Link> / <Link to="/shop">Shop</Link> /{' '}
        {product.categoryId && (
          <>
            <Link to={`/category/${product.categoryId.slug}`}>{product.categoryId.name}</Link> /{' '}
          </>
        )}
        <span style={{ color: 'var(--ink)' }}>{product.name}</span>
      </div>

      <div className="detail-grid">
        <div>
          <div className="gallery-main">
            <img src={resolveMediaUrl(product.images?.[selectedImage])} alt={product.name} />
          </div>
          {product.images?.length > 1 && (
            <div className="gallery-thumbs">
              {product.images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  className={`gallery-thumb-btn ${idx === selectedImage ? 'active' : ''}`}
                  onClick={() => setSelectedImage(idx)}
                >
                  <img src={resolveMediaUrl(imgUrl)} alt={`${product.name} view ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <span className="product-category-label">
              {product.categoryId?.name || 'Workshop Piece'}
            </span>
            <span className="mono" style={{ color: 'var(--ink-soft)', fontSize: 12 }}>
              SKU: {product.sku}
            </span>
          </div>

          <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', marginBottom: 12 }}>
            {product.name}
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
            <div className="price-wrap">
              <span style={{ fontSize: 24, fontWeight: 700 }}>
                {formatCurrency(product.price)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <span className="price-old" style={{ fontSize: 16 }}>
                  {formatCurrency(product.compareAtPrice)}
                </span>
              )}
            </div>

            {outOfStock ? (
              <span className="badge badge-danger">Out of Stock</span>
            ) : product.stock <= 5 ? (
              <span className="badge badge-ochre">Low Stock ({product.stock} left)</span>
            ) : (
              <span className="badge badge-sage">In Stock ({product.stock} ready)</span>
            )}
          </div>

          <div className="product-rating-row" style={{ marginBottom: 18 }}>
            <Star size={15} fill="var(--ochre)" color="var(--ochre)" />
            <strong>{product.averageRating ? product.averageRating.toFixed(1) : 'No ratings yet'}</strong>
            <span>
              ({product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'})
            </span>
          </div>

          <p style={{ color: 'var(--ink-muted)', marginBottom: 24 }}>{product.description}</p>

          {(product.variants || []).map((variant) => (
            <div key={variant.name} style={{ marginBottom: 18 }}>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                {variant.name}:{' '}
                <span style={{ fontWeight: 500, color: 'var(--ink-muted)' }}>
                  {selectedOptions[variant.name]}
                </span>
              </div>
              <div className="variant-chips">
                {(variant.options || []).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    className={`variant-chip ${
                      selectedOptions[variant.name] === opt ? 'active' : ''
                    }`}
                    onClick={() =>
                      setSelectedOptions((prev) => ({ ...prev, [variant.name]: opt }))
                    }
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, margin: '24px 0' }}>
            <div className="qty-stepper">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={outOfStock}
              >
                -
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                disabled={outOfStock || quantity >= product.stock}
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1, minWidth: 180 }}
              disabled={outOfStock}
              onClick={handleAddToBag}
            >
              <ShoppingBag size={16} />
              {outOfStock ? 'Currently Out of Stock' : 'Add to Shopping Bag'}
            </button>

            <button
              type="button"
              className="btn btn-outline"
              onClick={() => toggleWishlist(product._id)}
            >
              <Heart
                size={16}
                color={isSaved ? 'var(--terracotta)' : 'currentColor'}
                fill={isSaved ? 'var(--terracotta)' : 'none'}
              />
              {isSaved ? 'Saved' : 'Wishlist'}
            </button>
          </div>

          {product.materialsAndCare && (
            <div className="card" style={{ background: 'var(--bg-stone)', marginTop: 22 }}>
              <h4 style={{ marginBottom: 6 }}>Materials &amp; Care</h4>
              <p style={{ fontSize: 14, color: 'var(--ink-muted)' }}>{product.materialsAndCare}</p>
            </div>
          )}
        </div>
      </div>

      <section style={{ marginTop: 56, paddingTop: 40, borderTop: '1px solid var(--border)' }}>
        <h2 style={{ marginBottom: 22 }}>Customer Reviews ({reviews.length})</h2>
        <div className="checkout-layout">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {reviews.length === 0 ? (
              <div className="card">
                <p style={{ color: 'var(--ink-muted)' }}>
                  No reviews yet. Be the first to share how this piece holds up in daily use.
                </p>
              </div>
            ) : (
              reviews.map((rev) => {
                const canDelete =
                  isAdmin || (user && rev.userId && rev.userId._id === user.id);
                return (
                  <div key={rev._id} className="card">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 8
                      }}
                    >
                      <div>
                        <strong>{rev.userId?.name || 'Verified Customer'}</strong>
                        <span style={{ color: 'var(--ink-soft)', fontSize: 12.5, marginLeft: 10 }}>
                          {new Date(rev.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} size={14} fill="var(--ochre)" color="var(--ochre)" />
                          ))}
                        </span>
                        {canDelete && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            aria-label="Delete review"
                            onClick={() => setDeleteReviewId(rev._id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                    {rev.title && (
                      <div style={{ fontWeight: 600, marginBottom: 4 }}>{rev.title}</div>
                    )}
                    <p style={{ color: 'var(--ink-muted)', fontSize: 14.5 }}>{rev.comment}</p>
                  </div>
                );
              })
            )}
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 14 }}>Write a Review</h3>
            {isAuthenticated ? (
              <form className="form-grid" onSubmit={handleSubmitReview}>
                <div className="field">
                  <label htmlFor="ratingSelect">Rating</label>
                  <select
                    id="ratingSelect"
                    className="select"
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                  >
                    <option value={5}>5 Stars — Exceptional</option>
                    <option value={4}>4 Stars — Very Good</option>
                    <option value={3}>3 Stars — Good</option>
                    <option value={2}>2 Stars — Fair</option>
                    <option value={1}>1 Star — Poor</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="reviewTitle">Headline (optional)</label>
                  <input
                    id="reviewTitle"
                    className="input"
                    placeholder="e.g. Heavy, balanced, lovely glaze"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="reviewComment">Review</label>
                  <textarea
                    id="reviewComment"
                    className="textarea"
                    rows={4}
                    required
                    placeholder="Share notes on finish, size, or daily use..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={submittingReview}>
                  {submittingReview ? 'Submitting...' : 'Post Review'}
                </button>
              </form>
            ) : (
              <div>
                <p style={{ color: 'var(--ink-muted)', marginBottom: 14, fontSize: 14 }}>
                  Sign in with your customer account to leave a rating and review.
                </p>
                <Link to="/login" className="btn btn-outline btn-sm">
                  Sign In to Review
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <ConfirmModal
        open={Boolean(deleteReviewId)}
        title="Delete Review"
        message="Are you sure you want to remove this review? This action cannot be undone."
        confirmLabel="Delete Review"
        onConfirm={confirmDeleteReview}
        onCancel={() => setDeleteReviewId(null)}
      />
    </div>
  );
}
