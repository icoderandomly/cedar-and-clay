import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import ConfirmModal from '../components/ConfirmModal';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage, resolveMediaUrl } from '../services/api';
import { formatCurrency } from '../utils/currency';

const EMPTY_FORM = {
  name: '',
  sku: '',
  categoryId: '',
  price: '',
  compareAtPrice: '',
  stock: '10',
  description: '',
  materialsAndCare: '',
  imagesText: '/images/stoneware-mug.jpg',
  variants: [],
  featured: false,
  status: 'active'
};

export default function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        api.get('/products', { params: { includeDrafts: 'true', limit: 50, search } }),
        api.get('/categories')
      ]);
      setProducts(prodRes.data.products || []);
      setCategories(catRes.data.categories || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search]);

  const openNewForm = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?._id || ''
    });
    setShowForm(true);
  };

  const openEditForm = (product) => {
    setEditingId(product._id);
    setForm({
      name: product.name,
      sku: product.sku,
      categoryId: product.categoryId?._id || product.categoryId || '',
      price: String(product.price),
      compareAtPrice: product.compareAtPrice ? String(product.compareAtPrice) : '',
      stock: String(product.stock),
      description: product.description,
      materialsAndCare: product.materialsAndCare || '',
      imagesText: (product.images || []).join(', '),
      variants: (product.variants || []).map((v) => ({
        name: v.name || '',
        optionsText: (v.options || []).join(', ')
      })),
      featured: Boolean(product.featured),
      status: product.status || 'active'
    });
    setShowForm(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await api.post('/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setForm((prev) => ({
        ...prev,
        imagesText: prev.imagesText ? `${prev.imagesText}, ${data.url}` : data.url
      }));
      showToast('Image uploaded and attached.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const images = form.imagesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const variants = (form.variants || [])
        .map((v) => ({
          name: String(v.name || '').trim(),
          options: String(v.optionsText || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        }))
        .filter((v) => v.name && v.options.length > 0);

      const payload = {
        name: form.name,
        sku: form.sku,
        categoryId: form.categoryId,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
        stock: Number(form.stock),
        description: form.description,
        materialsAndCare: form.materialsAndCare,
        images,
        variants,
        featured: form.featured,
        status: form.status
      };

      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        showToast('Product updated.', 'success');
      } else {
        await api.post('/products', payload);
        showToast('Product created.', 'success');
      }
      setShowForm(false);
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/products/${deleteId}`);
      showToast('Product deleted.');
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <AdminLayout
      title="Products & Inventory"
      subtitle="Add new workshop pieces, edit pricing or variants, and manage stock counts."
      action={
        <button type="button" className="btn btn-primary btn-sm" onClick={openNewForm}>
          <Plus size={16} /> Add Product
        </button>
      }
    >
      {showForm && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ marginBottom: 16 }}>
            {editingId ? 'Edit Product' : 'Create New Product'}
          </h3>
          <form className="form-grid" onSubmit={handleSaveProduct}>
            <div className="form-row-2">
              <div className="field">
                <label>Product Name *</label>
                <input
                  className="input"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="field">
                <label>SKU *</label>
                <input
                  className="input mono"
                  required
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  placeholder="CC-MUG-12"
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label>Category *</label>
                <select
                  className="select"
                  required
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                >
                  <option value="">Choose category</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Listing Status</label>
                <select
                  className="select"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="active">Active (Visible in Store)</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label>Price (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Compare-At Price (₹ optional)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input"
                  value={form.compareAtPrice}
                  onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label>Stock Quantity *</label>
                <input
                  type="number"
                  min="0"
                  className="input"
                  required
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
              </div>
              <div className="field" style={{ justifyContent: 'flex-end' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  />
                  Feature on home page
                </label>
              </div>
            </div>

            <div className="field">
              <label>Description *</label>
              <textarea
                className="textarea"
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="field">
              <label>Materials &amp; Care</label>
              <input
                className="input"
                value={form.materialsAndCare}
                onChange={(e) => setForm({ ...form, materialsAndCare: e.target.value })}
                placeholder="High-fired stoneware. Dishwasher and microwave safe."
              />
            </div>

            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label>Product Variants (optional)</label>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      variants: [...(prev.variants || []), { name: '', optionsText: '' }]
                    }))
                  }
                >
                  + Add Variant
                </button>
              </div>
              {(form.variants || []).map((v, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1.5fr auto',
                    gap: 10,
                    marginTop: 6
                  }}
                >
                  <input
                    className="input"
                    value={v.name}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setForm({ ...form, variants: next });
                    }}
                    placeholder="Attribute (e.g. Finish)"
                  />
                  <input
                    className="input"
                    value={v.optionsText}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx] = { ...next[idx], optionsText: e.target.value };
                      setForm({ ...form, variants: next });
                    }}
                    placeholder="Options (e.g. Sandstone, Charcoal)"
                  />
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    aria-label="Remove variant"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        variants: prev.variants.filter((_, i) => i !== idx)
                      }))
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label>Image URLs (comma separated) *</label>
                <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload Image'}
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleImageUpload}
                  />
                </label>
              </div>
              <input
                className="input"
                required
                value={form.imagesText}
                onChange={(e) => setForm({ ...form, imagesText: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Update Product' : 'Create Product'}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div style={{ marginBottom: 16 }}>
          <input
            type="search"
            className="input"
            style={{ maxWidth: 320 }}
            placeholder="Filter inventory by name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <p>Loading products...</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((prod) => (
                  <tr key={prod._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img
                          src={resolveMediaUrl(prod.images?.[0])}
                          alt={prod.name}
                          style={{
                            width: 44,
                            height: 44,
                            objectFit: 'cover',
                            borderRadius: 6,
                            border: '1px solid var(--border)'
                          }}
                        />
                        <div>
                          <strong>{prod.name}</strong>
                          <div className="mono" style={{ fontSize: 12, color: 'var(--ink-soft)' }}>
                            {prod.sku}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{prod.categoryId?.name || '—'}</td>
                    <td>{formatCurrency(prod.price)}</td>
                    <td>
                      <span
                        className={`badge ${
                          prod.stock === 0
                            ? 'badge-danger'
                            : prod.stock <= 5
                              ? 'badge-ochre'
                              : 'badge-sage'
                        }`}
                      >
                        {prod.stock}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          prod.status === 'active' ? 'badge-sage' : 'badge-neutral'
                        }`}
                      >
                        {prod.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => openEditForm(prod)}
                          aria-label="Edit product"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setDeleteId(prod._id)}
                          aria-label="Delete product"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteId)}
        title="Delete Product"
        message="Delete this product permanently? It will also be removed from active carts and wishlists."
        confirmLabel="Delete Product"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </AdminLayout>
  );
}
