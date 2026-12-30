import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Flame, Heart, Minus, Plus, ShoppingBag, Star, Utensils } from 'lucide-react';
import { catalogService } from '../services/catalogService';
import { reviewService } from '../services/reviewService';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { handleImgError } from '../assets/images';
import { formatDate, formatINR } from '../utils/format';
import VegBadge from '../components/VegBadge';
import RatingStars from '../components/RatingStars';
import FoodCard from '../components/FoodCard';
import LoadingSpinner from '../components/LoadingSpinner';

export default function FoodDetailPage() {
  const { id } = useParams();
  const [food, setFood] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const loadDish = () => {
    setLoading(true);
    setError('');
    catalogService
      .getFoodDetail(id)
      .then((data) => {
        setFood(data);
        setQty(1);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDish();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  const handleReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Sign in to leave a review for this dish.', 'info');
      navigate('/login');
      return;
    }
    setSubmitting(true);
    try {
      const res = await reviewService.create({ foodItemId: food.id, rating, comment });
      showToast(res.message);
      setComment('');
      loadDish();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading dish details..." />;
  if (error || !food) {
    return (
      <div className="section-container py-20 text-center">
        <h2 className="font-display text-3xl font-bold text-obsidian-950">Dish Not Found</h2>
        <p className="mt-2 text-sm text-neutral-500">{error || 'This dish may no longer be available.'}</p>
        <Link to="/menu" className="btn-primary mt-6">
          Back to Menu
        </Link>
      </div>
    );
  }

  const saved = isWishlisted(food.id);

  return (
    <div className="py-10">
      <div className="section-container">
        <Link
          to="/menu"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-600 hover:text-brand-600"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Menu
        </Link>

        <div className="grid gap-10 lg:grid-cols-12">
          {/* Image */}
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-neutral-100 bg-brand-50 shadow-elevated">
              <img
                src={food.image_url}
                alt={food.name}
                onError={handleImgError}
                className="aspect-[4/3] w-full object-cover"
              />
              {Boolean(food.is_bestseller) && (
                <span className="absolute left-5 top-5 rounded-full bg-obsidian-950 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-white">
                  Best Seller
                </span>
              )}
            </div>
          </div>

          {/* Info */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <div className="flex flex-wrap items-center gap-3">
              <VegBadge isVeg={food.is_veg} size="md" />
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
                {food.category_name}
              </span>
              <RatingStars rating={food.rating_avg} count={food.rating_count} />
            </div>

            <h1 className="mt-4 font-display text-3xl font-extrabold text-obsidian-950 sm:text-4xl">
              {food.name}
            </h1>

            <p className="mt-4 text-base leading-relaxed text-neutral-600">{food.description}</p>

            {/* Meta Grid */}
            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-neutral-100 bg-neutral-50 p-3.5 text-center">
                <Clock className="mx-auto h-4 w-4 text-brand-600" />
                <p className="mt-1 text-xs font-bold text-obsidian-950">{food.prep_time_mins} mins</p>
                <p className="text-[11px] text-neutral-500">Prep Time</p>
              </div>
              <div className="rounded-2xl border border-neutral-100 bg-neutral-50 p-3.5 text-center">
                <Utensils className="mx-auto h-4 w-4 text-brand-600" />
                <p className="mt-1 text-xs font-bold text-obsidian-950">{food.serving_size}</p>
                <p className="text-[11px] text-neutral-500">Portion</p>
              </div>
              <div className="rounded-2xl border border-neutral-100 bg-neutral-50 p-3.5 text-center">
                <Flame className="mx-auto h-4 w-4 text-brand-600" />
                <p className="mt-1 text-xs font-bold text-obsidian-950">{food.spice_level}</p>
                <p className="text-[11px] text-neutral-500">
                  {food.calories ? `${food.calories} kcal` : 'Spice'}
                </p>
              </div>
            </div>

            {/* Price */}
            <div className="mt-7 flex items-baseline gap-3">
              <span className="font-display text-4xl font-extrabold text-obsidian-950">
                {formatINR(food.price)}
              </span>
              {food.original_price && Number(food.original_price) > Number(food.price) && (
                <span className="text-lg text-neutral-400 line-through">
                  {formatINR(food.original_price)}
                </span>
              )}
              <span className="text-xs font-medium text-neutral-500">incl. of all taxes</span>
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white p-1.5">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-neutral-100"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[28px] text-center text-sm font-extrabold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(25, q + 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-neutral-100"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => addToCart(food, qty)}
                className="btn-primary flex-1 px-8 py-3.5 sm:flex-initial"
              >
                <ShoppingBag className="h-4 w-4" />
                Add to Cart • {formatINR(Number(food.price) * qty)}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(food.id, food.name)}
                className={`flex h-12 w-12 items-center justify-center rounded-full border transition-all ${
                  saved
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-neutral-200 text-obsidian-900 hover:border-brand-600 hover:text-brand-600'
                }`}
                aria-label="Toggle wishlist"
              >
                <Heart className={`h-5 w-5 ${saved ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Reviews */}
        <section className="mt-16 grid gap-10 border-t border-neutral-100 pt-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-obsidian-950">
              Customer Reviews ({food.reviews?.length || 0})
            </h2>
            <div className="mt-5 space-y-4">
              {food.reviews?.length ? (
                food.reviews.map((rev) => (
                  <div key={rev.id} className="rounded-2xl border border-neutral-100 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-obsidian-950">{rev.reviewer_name}</p>
                      <span className="text-xs text-neutral-400">{formatDate(rev.created_at)}</span>
                    </div>
                    <div className="mt-1.5">
                      <RatingStars rating={rev.rating} />
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">{rev.comment}</p>
                  </div>
                ))
              ) : (
                <p className="rounded-2xl border border-dashed border-neutral-200 p-6 text-sm text-neutral-500">
                  No reviews yet for this dish. Be the first to taste and review!
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <form onSubmit={handleReview} className="rounded-3xl border border-neutral-100 bg-brand-50/50 p-6">
              <h3 className="font-display text-xl font-bold text-obsidian-950">Rate This Dish</h3>
              <div className="mt-3 flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} type="button" onClick={() => setRating(s)} className="p-0.5">
                    <Star
                      className={`h-6 w-6 ${s <= rating ? 'fill-brand-500 text-brand-500' : 'text-neutral-300'}`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={4}
                required
                minLength={8}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="How did you enjoy the flavors and packaging?"
                className="input-field mt-4"
              />
              <button type="submit" disabled={submitting} className="btn-primary mt-4 w-full">
                {submitting ? 'Submitting...' : 'Post Review'}
              </button>
            </form>
          </div>
        </section>

        {/* Related */}
        {food.related?.length > 0 && (
          <section className="mt-16 border-t border-neutral-100 pt-12">
            <h2 className="mb-6 font-display text-2xl font-bold text-obsidian-950">
              You Might Also Love
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {food.related.map((item) => (
                <FoodCard key={item.id} food={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
