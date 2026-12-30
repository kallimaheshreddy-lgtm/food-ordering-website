import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { handleImgError } from '../../assets/images';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';

const BLANK = { name: '', description: '', imageUrl: '', displayOrder: 0, isActive: true };

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  const loadCategories = () => {
    setLoading(true);
    adminService
      .listCategories()
      .then(setCategories)
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = editingId
        ? await adminService.updateCategory(editingId, form)
        : await adminService.createCategory(form);
      showToast(res.message);
      setModalOpen(false);
      loadCategories();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"? (Must have 0 dishes assigned)`)) return;
    try {
      const res = await adminService.deleteCategory(cat.id);
      showToast(res.message, 'info');
      loadCategories();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <AdminLayout
      title="Categories"
      subtitle="Organize cuisines displayed on the customer storefront"
      actions={
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setForm(BLANK);
            setModalOpen(true);
          }}
          className="btn-primary px-4 py-2 text-xs"
        >
          <Plus className="h-4 w-4" /> Add Category
        </button>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading categories..." />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-card"
            >
              <img
                src={cat.image_url}
                alt={cat.name}
                onError={handleImgError}
                className="h-36 w-full object-cover"
              />
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-bold text-obsidian-950">{cat.name}</h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      cat.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {cat.is_active ? 'Active' : 'Hidden'}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-neutral-500">{cat.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3">
                  <span className="text-xs font-bold text-neutral-600">
                    {cat.item_count || 0} dishes
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(cat.id);
                        setForm({
                          name: cat.name,
                          description: cat.description || '',
                          imageUrl: cat.image_url,
                          displayOrder: cat.display_order || 0,
                          isActive: Boolean(cat.is_active),
                        });
                        setModalOpen(true);
                      }}
                      className="rounded-lg border border-neutral-200 p-1.5 hover:border-brand-500 hover:text-brand-600"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      className="rounded-lg border border-neutral-200 p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-obsidian-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-elevated">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">
                {editingId ? 'Edit Category' : 'Add Category'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <input
                required
                placeholder="Category name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field"
              />
              <input
                required
                type="url"
                placeholder="Image URL"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                className="input-field"
              />
              <textarea
                rows={2}
                placeholder="Short description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="input-field"
              />
              <input
                type="number"
                placeholder="Display order"
                value={form.displayOrder}
                onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
                className="input-field"
              />
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={Boolean(form.isActive)}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="h-4 w-4 accent-brand-600"
                />
                Visible on storefront
              </label>
              <button type="submit" disabled={saving} className="btn-primary w-full">
                {saving ? 'Saving...' : 'Save Category'}
              </button>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
