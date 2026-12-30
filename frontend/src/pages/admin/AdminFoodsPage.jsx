import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { formatINR } from '../../utils/format';
import { handleImgError } from '../../assets/images';
import AdminLayout from '../../components/AdminLayout';
import VegBadge from '../../components/VegBadge';
import LoadingSpinner from '../../components/LoadingSpinner';

const EMPTY_FOOD = {
  categoryId: '',
  name: '',
  description: '',
  price: '',
  originalPrice: '',
  imageUrl: '',
  isVeg: true,
  isPopular: false,
  isBestseller: false,
  isAvailable: true,
  prepTimeMins: 20,
  servingSize: '1 Serving',
  spiceLevel: 'Medium',
};

export default function AdminFoodsPage() {
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FOOD);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  const loadData = () => {
    setLoading(true);
    Promise.all([adminService.listFoods(), adminService.listCategories()])
      .then(([foodRows, catRows]) => {
        setFoods(foodRows);
        setCategories(catRows);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FOOD, categoryId: categories[0]?.id || '' });
    setModalOpen(true);
  };

  const openEdit = (food) => {
    setEditingId(food.id);
    setForm({
      categoryId: food.category_id,
      name: food.name,
      description: food.description,
      price: food.price,
      originalPrice: food.original_price || '',
      imageUrl: food.image_url,
      isVeg: Boolean(food.is_veg),
      isPopular: Boolean(food.is_popular),
      isBestseller: Boolean(food.is_bestseller),
      isAvailable: Boolean(food.is_available),
      prepTimeMins: food.prep_time_mins || 20,
      servingSize: food.serving_size || '1 Serving',
      spiceLevel: food.spice_level || 'Medium',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        categoryId: Number(form.categoryId),
        price: Number(form.price),
        originalPrice: form.originalPrice ? Number(form.originalPrice) : '',
        prepTimeMins: Number(form.prepTimeMins) || 20,
      };
      const res = editingId
        ? await adminService.updateFood(editingId, payload)
        : await adminService.createFood(payload);
      showToast(res.message);
      setModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (food) => {
    if (!window.confirm(`Delete "${food.name}" permanently?`)) return;
    try {
      const res = await adminService.deleteFood(food.id);
      showToast(res.message, 'info');
      setFoods((prev) => prev.filter((f) => f.id !== food.id));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <AdminLayout
      title="Food Items"
      subtitle={`Manage ${foods.length} menu dishes`}
      actions={
        <button type="button" onClick={openCreate} className="btn-primary px-4 py-2 text-xs">
          <Plus className="h-4 w-4" /> Add Dish
        </button>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading menu catalog..." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white shadow-card">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              <tr>
                <th className="px-4 py-3.5">Dish</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Diet</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {foods.map((food) => (
                <tr key={food.id} className="hover:bg-neutral-50/80">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={food.image_url}
                        alt={food.name}
                        onError={handleImgError}
                        className="h-12 w-14 rounded-xl object-cover"
                      />
                      <div>
                        <p className="font-bold text-obsidian-950">{food.name}</p>
                        <p className="text-[11px] text-neutral-500">
                          {food.is_bestseller ? 'Best Seller • ' : ''}
                          {food.is_popular ? 'Popular • ' : ''}
                          {food.prep_time_mins} mins
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-neutral-700">
                    {food.category_name}
                  </td>
                  <td className="px-4 py-3 font-bold text-obsidian-950">{formatINR(food.price)}</td>
                  <td className="px-4 py-3">
                    <VegBadge isVeg={food.is_veg} />
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        food.is_available
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {food.is_available ? 'Available' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(food)}
                        className="rounded-lg border border-neutral-200 p-2 text-obsidian-800 hover:border-brand-500 hover:text-brand-600"
                        aria-label="Edit dish"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(food)}
                        className="rounded-lg border border-neutral-200 p-2 text-red-600 hover:border-red-300 hover:bg-red-50"
                        aria-label="Delete dish"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-obsidian-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-elevated sm:p-8">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-obsidian-950">
                {editingId ? 'Edit Food Item' : 'Add New Food Item'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1.5 hover:bg-neutral-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold">Dish Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Category *</label>
                <select
                  required
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="input-field"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Spice Level</label>
                <select
                  value={form.spiceLevel}
                  onChange={(e) => setForm({ ...form, spiceLevel: e.target.value })}
                  className="input-field"
                >
                  {['Mild', 'Medium', 'Hot', 'Sweet', 'None'].map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Price (INR) *</label>
                <input
                  required
                  type="number"
                  min="1"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Original Price (Optional)</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={form.originalPrice}
                  onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold">Image URL *</label>
                <input
                  required
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="input-field"
                  placeholder="https://images.unsplash.com/..."
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold">Description *</label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="flex flex-wrap gap-4 text-xs font-semibold sm:col-span-2">
                {[
                  ['isVeg', 'Vegetarian'],
                  ['isPopular', 'Popular'],
                  ['isBestseller', 'Best Seller'],
                  ['isAvailable', 'Available'],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(form[key])}
                      onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                      className="h-4 w-4 accent-brand-600"
                    />
                    {label}
                  </label>
                ))}
              </div>
              <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : editingId ? 'Update Dish' : 'Add Dish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
