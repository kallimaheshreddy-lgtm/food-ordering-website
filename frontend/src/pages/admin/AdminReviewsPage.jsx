import { useEffect, useState } from 'react';
import { Star, Trash2 } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';
import AdminLayout from '../../components/AdminLayout';
import RatingStars from '../../components/RatingStars';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const load = () => {
    setLoading(true);
    adminService
      .listReviews()
      .then(setReviews)
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleModeration = async (rev, field) => {
    try {
      const payload = {
        isApproved: field === 'isApproved' ? !rev.is_approved : Boolean(rev.is_approved),
        isFeatured: field === 'isFeatured' ? !rev.is_featured : Boolean(rev.is_featured),
      };
      const res = await adminService.updateReview(rev.id, payload);
      showToast(res.message);
      setReviews((prev) => prev.map((r) => (r.id === rev.id ? { ...r, ...res.data } : r)));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this review permanently?')) return;
    try {
      const res = await adminService.deleteReview(id);
      showToast(res.message, 'info');
      setReviews((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <AdminLayout title="Customer Reviews" subtitle="Approve and feature testimonials on the homepage">
      {loading ? (
        <LoadingSpinner label="Loading reviews..." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((rev) => (
            <div key={rev.id} className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-card">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-obsidian-950">{rev.reviewer_name}</p>
                  <p className="text-[11px] text-neutral-500">
                    {rev.food_name || 'General Review'} • {formatDate(rev.created_at)}
                  </p>
                </div>
                <RatingStars rating={rev.rating} />
              </div>
              <p className="mt-3 text-sm text-neutral-700">“{rev.comment}”</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => toggleModeration(rev, 'isApproved')}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      rev.is_approved
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-neutral-100 text-neutral-600'
                    }`}
                  >
                    {rev.is_approved ? 'Approved' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleModeration(rev, 'isFeatured')}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold ${
                      rev.is_featured
                        ? 'bg-brand-100 text-brand-700'
                        : 'bg-neutral-100 text-neutral-600'
                    }`}
                  >
                    <Star className="h-3 w-3" /> {rev.is_featured ? 'Featured' : 'Feature'}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(rev.id)}
                  className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
