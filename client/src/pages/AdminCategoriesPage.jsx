import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import ConfirmModal from '../components/ConfirmModal';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../services/api';

export default function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', image: '/images/stoneware-mug.jpg' });
  const [deleteId, setDeleteId] = useState(null);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/categories');
      setCategories(data.categories || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/categories/${editingId}`, form);
        showToast('Category updated.', 'success');
      } else {
        await api.post('/categories', form);
        showToast('Category created.', 'success');
      }
      setEditingId(null);
      setForm({ name: '', description: '', image: '/images/stoneware-mug.jpg' });
      await loadCategories();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/categories/${deleteId}`);
      showToast('Category deleted.');
      await loadCategories();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <AdminLayout
      title="Department Categories"
      subtitle="Organize the store catalogue into clear product collections."
    >
      <div className="checkout-layout">
        <div className="card">
          <h3 style={{ marginBottom: 14 }}>All Categories ({categories.length})</h3>
          {loading ? (
            <p>Loading categories...</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Slug</th>
                    <th>Products</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat._id}>
                      <td>
                        <strong>{cat.name}</strong>
                      </td>
                      <td className="mono">{cat.slug}</td>
                      <td>{cat.productCount}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setEditingId(cat._id);
                              setForm({
                                name: cat.name,
                                description: cat.description || '',
                                image: cat.image || ''
                              });
                            }}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setDeleteId(cat._id)}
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

        <div className="card">
          <h3 style={{ marginBottom: 14 }}>
            {editingId ? 'Edit Category' : 'Add Category'}
          </h3>
          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="field">
              <label>Category Name *</label>
              <input
                className="input"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Dining Linens"
              />
            </div>
            <div className="field">
              <label>Description</label>
              <textarea
                className="textarea"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Thumbnail Image URL</label>
              <input
                className="input"
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
              />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary btn-sm">
                <Plus size={15} /> {editingId ? 'Update' : 'Create'}
              </button>
              {editingId && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    setEditingId(null);
                    setForm({ name: '', description: '', image: '/images/stoneware-mug.jpg' });
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteId)}
        title="Delete Category"
        message="Delete this category? Categories that still have assigned products cannot be deleted."
        confirmLabel="Delete Category"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </AdminLayout>
  );
}
