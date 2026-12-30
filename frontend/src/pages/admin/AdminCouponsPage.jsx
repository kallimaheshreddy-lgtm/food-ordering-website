import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatINR } from '../../utils/format';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';

const BLANK = {
  code: '',
  title: '',
  description: '',
  discountType: 'percentage',
  discountValue: 10,
  minOrderAmount: 299,
  maxDiscountAmount: 150,
  isActive: true,
};

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(BLANK);
  const { showToast } = useToast();

  const load = () => {
    setLoading(true);
    adminService
      .listCoupons()
      .then(setCoupons)
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        code: form.code.toUpperCase().trim(),
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount) || 0,
        maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : null,
      };
      const res = editingId
        ? await adminService.updateCoupon(editingId, payload)
        : await adminService.createCoupon(payload);
      showToast(res.message);
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete coupon ${c.code}?`)) return;
    try {
      const res = await adminService.deleteCoupon(c.id);
      showToast(res.message, 'info');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <AdminLayout
      title="Discounts & Coupons"
      subtitle="Create and manage promo codes"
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
          <Plus className="h-4 w-4" /> New Coupon
        </button>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading coupons..." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {coupons.map((c) => (
            <div key={c.id} className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-obsidian-950 px-3 py-1 font-mono text-sm font-bold text-brand-400">
                  {c.code}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    c.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                  }`}
                >
                  {c.is_active ? 'Active' : 'Disabled'}
                </span>
              </div>
              <h3 className="mt-3 font-display text-xl font-bold text-obsidian-950">{c.title}</h3>
              <p className="mt-1 text-xs text-neutral-500">{c.description}</p>
              <div className="mt-3 space-y-1 text-xs text-neutral-700">
                <p>
                  Offer:{' '}
                  <strong>
                    {c.discount_type === 'percentage'
                      ? `${c.discount_value}% off (max ${formatINR(c.max_discount_amount || 0)})`
                      : `Flat ${formatINR(c.discount_value)} off`}
                  </strong>
                </p>
                <p>Min order: {formatINR(c.min_order_amount)}</p>
                <p>Used: {c.used_count} times • Expires: {formatDate(c.expires_at)}</p>
              </div>
              <div className="mt-4 flex justify-end gap-1.5 border-t border-neutral-100 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(c.id);
                    setForm({
                      code: c.code,
                      title: c.title,
                      description: c.description || '',
                      discountType: c.discount_type,
                      discountValue: c.discount_value,
                      minOrderAmount: c.min_order_amount,
                      maxDiscountAmount: c.max_discount_amount || '',
                      isActive: Boolean(c.is_active),
                    });
                    setModalOpen(true);
                  }}
                  className="rounded-lg border border-neutral-200 p-1.5 hover:text-brand-600"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(c)}
                  className="rounded-lg border border-neutral-200 p-1.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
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
                {editingId ? 'Edit Coupon' : 'Create Coupon'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <input
                required
                placeholder="CODE (e.g. SAVE25)"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className="input-field font-mono uppercase"
              />
              <input
                required
                placeholder="Coupon Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="input-field"
              />
              <textarea
                rows={2}
                placeholder="Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="input-field"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={form.discountType}
                  onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                  className="input-field"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="flat">Flat (₹)</option>
                </select>
                <input
                  required
                  type="number"
                  min="1"
                  placeholder="Value"
                  value={form.discountValue}
                  onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min="0"
                  placeholder="Min order ₹"
                  value={form.minOrderAmount}
                  onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
                  className="input-field"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Max discount ₹"
                  value={form.maxDiscountAmount}
                  onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })}
                  className="input-field"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={Boolean(form.isActive)}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="h-4 w-4 accent-brand-600"
                />
                Active
              </label>
              <button type="submit" className="btn-primary w-full">
                Save Coupon
              </button>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
