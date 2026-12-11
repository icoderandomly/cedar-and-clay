import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import api from '../services/api';

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadHome() {
      try {
        const [catRes, prodRes] = await Promise.all([
          api.get('/categories'),
          api.get('/products', { params: { featured: 'true', limit: 8 } })
        ]);
        if (!active) return;
        setCategories(catRes.data.categories || []);
        setFeaturedProducts(prodRes.data.products || []);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHome();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <span className="hero-eyebrow">Autumn Kiln &amp; Woodshop Release</span>
            <h1 className="hero-title">Honest objects for the table, desk, and daily ritual.</h1>
            <p className="hero-lead">
              Small-batch stoneware, washed European linen, and oiled walnut pieces finished by
              hand in quiet proportions that age well with daily use.
            </p>
            <div className="hero-cta-row">
              <Link to="/shop" className="btn btn-primary">
                Browse Collection <ArrowRight size={16} />
              </Link>
              <Link to="/category/tableware-mugs" className="btn btn-outline">
                Explore Stoneware
              </Link>
            </div>
            <div className="hero-meta-strip">
              <div>
                <strong>100% Kiln-Fired</strong>
                Lead-free food-safe glazes
              </div>
              <div>
                <strong>Free Shipping</strong>
                On orders above ₹2,000
              </div>
              <div>
                <strong>Small Batch</strong>
                Packed in recyclable kraft
              </div>
            </div>
          </div>

          <div className="hero-media-frame">
            <img
              src="/images/hero-studio.jpg"
              alt="Handcrafted speckled ceramic bowls and pitcher on a walnut tray"
            />
            <div className="hero-caption-card">
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>Kiln Batch No. 14</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  Speckled stoneware &amp; oiled walnut pieces
                </div>
              </div>
              <Link to="/shop" className="btn btn-secondary btn-sm">
                View Batch
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2>Shop by Department</h2>
              <p className="section-subtitle">
                Curated essentials across clay, timber, brass, and washed textiles.
              </p>
            </div>
            <Link to="/shop" className="btn btn-outline btn-sm">
              View All Goods
            </Link>
          </div>

          {loading ? (
            <p style={{ color: 'var(--ink-muted)' }}>Loading departments...</p>
          ) : (
            <div className="category-grid">
              {categories.map((cat) => (
                <Link key={cat._id} to={`/category/${cat.slug}`} className="category-card">
                  <div className="category-thumb">
                    <img src={cat.image || '/images/stoneware-mug.jpg'} alt={cat.name} />
                  </div>
                  <div className="category-name">{cat.name}</div>
                  <div className="category-count">
                    {cat.productCount} {cat.productCount === 1 ? 'item' : 'items'}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="page-section" style={{ paddingTop: 12 }}>
        <div className="container">
          <div className="section-header">
            <div>
              <h2>Featured Workshop Pieces</h2>
              <p className="section-subtitle">
                Current favorites directly from our potter&apos;s shelf and woodshop bench.
              </p>
            </div>
            <Link to="/shop?sort=rating" className="btn btn-outline btn-sm">
              Top Rated
            </Link>
          </div>

          {loading ? (
            <p style={{ color: 'var(--ink-muted)' }}>Loading featured goods...</p>
          ) : (
            <div className="product-grid">
              {featuredProducts.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="craft-band">
        <div className="container craft-grid">
          <div>
            <span className="hero-eyebrow">Workshop Notes</span>
            <h2 style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.2rem)', marginBottom: 14 }}>
              Built slowly so you only buy things once.
            </h2>
            <p style={{ color: 'var(--ink-muted)', marginBottom: 16 }}>
              Every mug, bowl, tray, and textile at Cedar &amp; Clay is stocked in modest runs.
              Instead of seasonal markdown churn, we track inventory accurately and craft timeless
              silhouettes that pair easily across rooms.
            </p>
            <div className="craft-pillars">
              <div className="pillar-box">
                <h4>Raw Materials</h4>
                <p>Iron-flecked stoneware clay, kiln-dried walnut, and pure beeswax.</p>
              </div>
              <div className="pillar-box">
                <h4>Live Inventory</h4>
                <p>Real-time stock reservations validated at bag and checkout.</p>
              </div>
              <div className="pillar-box">
                <h4>Easy Tracking</h4>
                <p>Follow your parcel from kiln packing to doorstep delivery.</p>
              </div>
            </div>
          </div>

          <div
            style={{
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              border: '1px solid var(--border)',
              aspectRatio: '4 / 3'
            }}
          >
            <img
              src="/images/studio-mugs.jpg"
              alt="Glazed ceramic mugs displayed in studio"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
