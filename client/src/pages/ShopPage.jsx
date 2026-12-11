import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useDebounce } from '../hooks/useDebounce';
import api from '../services/api';

export default function ShopPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(
    slug || searchParams.get('category') || 'all'
  );
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [inStock, setInStock] = useState(searchParams.get('inStock') === 'true');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const debouncedSearch = useDebounce(searchInput, 280);

  useEffect(() => {
    setSelectedCategory(slug || searchParams.get('category') || 'all');
    setSearchInput(searchParams.get('search') || '');
    setSort(searchParams.get('sort') || 'newest');
    setPage(Number(searchParams.get('page')) || 1);
  }, [slug, searchParams]);

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.categories || []));
  }, []);

  useEffect(() => {
    let active = true;
    async function fetchProducts() {
      setLoading(true);
      try {
        const params = {
          page,
          limit: 8,
          sort
        };
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
        if (selectedCategory && selectedCategory !== 'all') params.category = selectedCategory;
        if (minPrice !== '') params.minPrice = minPrice;
        if (maxPrice !== '') params.maxPrice = maxPrice;
        if (inStock) params.inStock = 'true';

        const { data } = await api.get('/products', { params });
        if (!active) return;
        setProducts(data.products || []);
        setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchProducts();
    return () => {
      active = false;
    };
  }, [debouncedSearch, selectedCategory, sort, minPrice, maxPrice, inStock, page]);

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);

  const handleResetFilters = () => {
    setSearchInput('');
    setSelectedCategory('all');
    setMinPrice('');
    setMaxPrice('');
    setInStock(false);
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="container page-section">
      <div className="section-header" style={{ marginBottom: 24 }}>
        <div>
          <h1>{activeCategoryObj ? activeCategoryObj.name : 'All Workshop Goods'}</h1>
          <p className="section-subtitle">
            {activeCategoryObj?.description ||
              'Explore handmade ceramics, linens, woodcraft, and table lighting.'}
          </p>
        </div>
      </div>

      <div className="shop-layout">
        <aside className="filter-panel">
          <div className="filter-group">
            <span className="filter-label">Search</span>
            <input
              type="search"
              className="input"
              placeholder="Keyword or SKU..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="filter-group">
            <span className="filter-label">Department</span>
            <div className="filter-list">
              <button
                type="button"
                className={`filter-option ${selectedCategory === 'all' ? 'active' : ''}`}
                onClick={() => {
                  setSelectedCategory('all');
                  setPage(1);
                }}
              >
                <span>All Departments</span>
              </button>
              {categories.map((cat) => (
                <button
                  key={cat._id}
                  type="button"
                  className={`filter-option ${selectedCategory === cat.slug ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedCategory(cat.slug);
                    setPage(1);
                  }}
                >
                  <span>{cat.name}</span>
                  <span>{cat.productCount}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <span className="filter-label">Price Range (₹)</span>
            <div className="form-row-2">
              <input
                type="number"
                className="input"
                placeholder="Min"
                min="0"
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(1);
                }}
              />
              <input
                type="number"
                className="input"
                placeholder="Max"
                min="0"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div className="filter-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => {
                  setInStock(e.target.checked);
                  setPage(1);
                }}
              />
              <span style={{ fontSize: 14 }}>In stock only</span>
            </label>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ width: '100%' }}
            onClick={handleResetFilters}
          >
            Reset Filters
          </button>
        </aside>

        <div>
          <div className="shop-toolbar">
            <span style={{ fontSize: 14, color: 'var(--ink-muted)' }}>
              Showing <strong>{products.length}</strong> of <strong>{pagination.total}</strong>{' '}
              items
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <label htmlFor="sortSelect" style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
                Sort:
              </label>
              <select
                id="sortSelect"
                className="select"
                style={{ width: 'auto', minWidth: 180 }}
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
              >
                <option value="newest">Newest Arrivals</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="card" style={{ textAlign: 'center', padding: 48 }}>
              Loading products...
            </div>
          ) : products.length === 0 ? (
            <div className="empty-state">
              <h3>No matching goods found</h3>
              <p>Try adjusting your filters or clearing the search keyword.</p>
              <button type="button" className="btn btn-primary" onClick={handleResetFilters}>
                Show All Goods
              </button>
            </div>
          ) : (
            <>
              <div className="product-grid product-grid-shop">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="pagination">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </button>
                  <span style={{ fontSize: 14, padding: '0 10px' }}>
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
