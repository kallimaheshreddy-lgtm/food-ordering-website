import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  ChefHat,
  Clock,
  Copy,
  Flame,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { catalogService } from '../services/catalogService';
import { reviewService } from '../services/reviewService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { HERO_IMAGES, handleImgError } from '../assets/images';
import { formatINR } from '../utils/format';
import FoodCard from '../components/FoodCard';
import RatingStars from '../components/RatingStars';
import LoadingSpinner from '../components/LoadingSpinner';

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [popularFoods, setPopularFoods] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Quick review submission
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      catalogService.getCategories(),
      catalogService.getFoods({ popular: 1, limit: 8 }),
      catalogService.getFoods({ bestseller: 1, limit: 8 }),
      catalogService.getCoupons(),
      reviewService.list({ featured: 1, limit: 6 }),
    ])
      .then(([cats, pop, best, cpns, revs]) => {
        if (!active) return;
        setCategories(cats);
        setPopularFoods(pop);
        setBestSellers(best);
        setCoupons(cpns);
        setReviews(revs);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/menu?search=${encodeURIComponent(q)}` : '/menu');
  };

  const copyCoupon = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast(`Coupon code "${code}" copied! Apply it in your cart.`);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Please sign in to post a review.', 'info');
      navigate('/login');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await reviewService.create({
        rating: reviewForm.rating,
        comment: reviewForm.comment,
      });
      setReviews((prev) => [res.data, ...prev].slice(0, 6));
      setReviewForm({ rating: 5, comment: '' });
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-white via-brand-50/50 to-orange-100/40 pb-16 pt-10 lg:pb-24 lg:pt-16">
        <div className="section-container grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-brand-700 shadow-sm">
              <Flame className="h-3.5 w-3.5 fill-brand-500 text-brand-500" />
              Freshly Crafted Daily
            </span>

            <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-obsidian-950 sm:text-5xl lg:text-[58px]">
              Classic Flavors,{' '}
              <span className="text-brand-600 italic">Delivered Hot</span> to Your Table.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-neutral-600 sm:text-lg">
              From stone-baked artisan pizzas and saffron-kissed Hyderabadi biryani to crisp Mysore
              masala dosas — prepared fresh to order and delivered in under 35 minutes.
            </p>

            {/* 2. SEARCH BAR INSIDE HERO */}
            <form
              onSubmit={handleSearchSubmit}
              className="mt-8 flex flex-col gap-2.5 rounded-2xl border border-neutral-200 bg-white p-2 shadow-elevated sm:flex-row sm:items-center sm:rounded-full"
            >
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-neutral-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Craving biryani, burger, pizza, dosa..."
                  className="w-full rounded-full bg-transparent py-3 pl-12 pr-4 text-sm font-medium text-obsidian-900 placeholder:text-neutral-400 focus:outline-none"
                />
              </div>
              <button type="submit" className="btn-primary shrink-0 px-7 py-3">
                Find Food
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Quick Stats */}
            <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-neutral-200/80 pt-6 sm:gap-10">
              <div>
                <p className="font-display text-2xl font-extrabold text-obsidian-950">30 min</p>
                <p className="text-xs font-medium text-neutral-500">Avg. Delivery</p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold text-obsidian-950">4.9 ★</p>
                <p className="text-xs font-medium text-neutral-500">12,400+ Reviews</p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold text-obsidian-950">9 Cuisines</p>
                <p className="text-xs font-medium text-neutral-500">36+ Signature Dishes</p>
              </div>
            </div>
          </div>

          {/* Hero Visual */}
          <div className="relative lg:col-span-6">
            <div className="relative mx-auto max-w-lg lg:max-w-none">
              <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-tr from-brand-600/20 via-brand-300/10 to-transparent blur-2xl" />
              <div className="relative overflow-hidden rounded-[2rem] border-4 border-white shadow-elevated">
                <img
                  src={HERO_IMAGES.main}
                  alt="Signature gourmet feast at FOODIE HUB"
                  onError={handleImgError}
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>

              {/* Floating Card 1 */}
              <div className="absolute -bottom-5 left-4 flex items-center gap-3 rounded-2xl border border-neutral-100 bg-white px-4 py-3 shadow-elevated animate-float-slow sm:left-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
                  <Truck className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-bold text-obsidian-950">Express Doorstep Delivery</p>
                  <p className="text-[11px] text-neutral-500">Live status tracking included</p>
                </div>
              </div>

              {/* Floating Card 2 */}
              <div className="absolute -right-2 top-6 hidden items-center gap-2 rounded-2xl bg-obsidian-950 px-4 py-2.5 text-white shadow-elevated sm:flex">
                <Sparkles className="h-4 w-4 text-brand-400" />
                <span className="text-xs font-bold">Flat ₹100 Off • FOODIE100</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Error Banner if DB/API unavailable */}
      {error && (
        <div className="section-container mt-8">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
            <p className="font-bold">Could not load live menu data from the API</p>
            <p className="mt-1">{error}</p>
            <p className="mt-2 text-xs text-amber-800">
              Make sure MySQL is running, <code>database/foodie_hub.sql</code> is imported, and the
              backend server is started on port 5000.
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Preparing our signature menu..." />
      ) : (
        <>
          {/* 3. FOOD CATEGORIES */}
          <section className="section-container py-16 lg:py-20">
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="eyebrow">Explore By Craving</span>
                <h2 className="mt-2 font-display text-3xl font-extrabold text-obsidian-950 sm:text-4xl">
                  Curated Food Categories
                </h2>
              </div>
              <Link
                to="/menu"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-600 hover:text-obsidian-950"
              >
                View Full Menu <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/menu?category=${cat.slug}`}
                  className="group relative overflow-hidden rounded-2xl border border-neutral-100 bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-brand-50">
                    <img
                      src={cat.image_url}
                      alt={cat.name}
                      loading="lazy"
                      onError={handleImgError}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>
                  <div className="p-3.5 text-center">
                    <h3 className="font-display text-base font-bold text-obsidian-950 group-hover:text-brand-600">
                      {cat.name}
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-neutral-500">
                      {cat.starting_price
                        ? `From ${formatINR(cat.starting_price)}`
                        : `${cat.item_count || 0} dishes`}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* 4. POPULAR DISHES */}
          <section className="bg-neutral-50/70 py-16 lg:py-20">
            <div className="section-container">
              <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <span className="eyebrow">Crowd Favorites</span>
                  <h2 className="mt-2 font-display text-3xl font-extrabold text-obsidian-950 sm:text-4xl">
                    Popular Dishes Today
                  </h2>
                </div>
                <Link to="/menu?sort=popular" className="btn-outline px-5 py-2 text-xs">
                  Explore All Popular
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {popularFoods.slice(0, 8).map((food) => (
                  <FoodCard key={food.id} food={food} />
                ))}
              </div>
            </div>
          </section>

          {/* 5. SPECIAL OFFERS & DISCOUNTS */}
          <section id="offers" className="section-container py-16 lg:py-20">
            <div className="mb-10 text-center">
              <span className="eyebrow">Exclusive Savings</span>
              <h2 className="mt-2 font-display text-3xl font-extrabold text-obsidian-950 sm:text-4xl">
                Special Offers & Coupons
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm text-neutral-600">
                Tap any coupon below to copy and enjoy instant savings on your order at checkout.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {coupons.map((c, idx) => {
                const dark = idx % 2 === 0;
                return (
                  <div
                    key={c.id}
                    className={`flex flex-col justify-between rounded-3xl p-6 transition-transform duration-300 hover:-translate-y-1 ${
                      dark
                        ? 'bg-obsidian-950 text-white shadow-elevated'
                        : 'border border-brand-200 bg-gradient-to-br from-brand-50 to-orange-100/70 text-obsidian-950 shadow-card'
                    }`}
                  >
                    <div>
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${
                          dark ? 'bg-brand-600 text-white' : 'bg-obsidian-950 text-white'
                        }`}
                      >
                        {c.discount_type === 'percentage'
                          ? `${Number(c.discount_value)}% Off`
                          : `Flat ${formatINR(c.discount_value)} Off`}
                      </span>
                      <h3 className="mt-4 font-display text-2xl font-bold">{c.title}</h3>
                      <p
                        className={`mt-2 text-xs leading-relaxed ${
                          dark ? 'text-neutral-300' : 'text-neutral-600'
                        }`}
                      >
                        {c.description}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-2 rounded-xl border border-dashed border-brand-500/60 bg-white/10 px-3.5 py-2.5">
                      <span className="font-mono text-sm font-extrabold tracking-widest">
                        {c.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyCoupon(c.code)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                          dark
                            ? 'bg-brand-600 text-white hover:bg-brand-500'
                            : 'bg-obsidian-950 text-white hover:bg-brand-600'
                        }`}
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 6. BEST-SELLING FOODS */}
          <section className="bg-brand-50/50 py-16 lg:py-20">
            <div className="section-container">
              <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <span className="eyebrow">Signature Icons</span>
                  <h2 className="mt-2 font-display text-3xl font-extrabold text-obsidian-950 sm:text-4xl">
                    Best-Selling Classics
                  </h2>
                </div>
                <Link to="/menu?sort=bestseller" className="btn-dark px-5 py-2 text-xs">
                  See All Best Sellers
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {bestSellers.slice(0, 8).map((food) => (
                  <FoodCard key={food.id} food={food} />
                ))}
              </div>
            </div>
          </section>

          {/* 7. RESTAURANT INFORMATION */}
          <section id="about" className="section-container py-16 lg:py-24">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="grid grid-cols-2 gap-4 lg:col-span-6">
                <img
                  src={HERO_IMAGES.kitchen}
                  alt="FOODIE HUB warm restaurant interior"
                  onError={handleImgError}
                  className="aspect-[3/4] w-full rounded-3xl object-cover shadow-elevated"
                />
                <img
                  src={HERO_IMAGES.chef}
                  alt="Chef crafting signature dishes"
                  onError={handleImgError}
                  className="mt-10 aspect-[3/4] w-full rounded-3xl object-cover shadow-elevated"
                />
              </div>

              <div className="lg:col-span-6">
                <span className="eyebrow">Our Kitchen Promise</span>
                <h2 className="mt-2 font-display text-3xl font-extrabold leading-tight text-obsidian-950 sm:text-4xl">
                  Honest Ingredients, Timeless Craft & Warm Hospitality
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-neutral-600 sm:text-base">
                  At FOODIE HUB, every dish begins from scratch each morning. Our spice blends are
                  stone-ground in-house, dough is slow-fermented for 48 hours, and every order is
                  sealed in eco-friendly thermal packaging so it arrives as vibrant as it left the
                  flame.
                </p>

                <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {[
                    { icon: ChefHat, title: 'Master Chefs', desc: 'Regional specialists across 9 cuisines.' },
                    { icon: ShieldCheck, title: 'FSSAI Certified', desc: 'Strict hygiene and fresh-batch audits.' },
                    { icon: Clock, title: 'Open 10 AM – 11:30 PM', desc: 'Lunch, evening bites & late-night feasts.' },
                    { icon: MapPin, title: 'Indiranagar, Bengaluru', desc: '100 Feet Road flagship & cloud hubs.' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="flex items-start gap-3 rounded-2xl border border-neutral-100 bg-neutral-50/70 p-4"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
                          <Icon className="h-5 w-5" />
                        </span>
                        <div>
                          <h4 className="font-sans text-sm font-bold text-obsidian-950">{item.title}</h4>
                          <p className="mt-0.5 text-xs text-neutral-500">{item.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to="/menu" className="btn-primary">
                    Order Now <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link to="/track-order" className="btn-outline">
                    Track an Order
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* 8. CUSTOMER REVIEWS */}
          <section className="bg-obsidian-950 py-16 text-white lg:py-20">
            <div className="section-container">
              <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <span className="eyebrow text-brand-400">
                    <Award className="h-3.5 w-3.5" /> Guest Stories
                  </span>
                  <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
                    Loved by Food Lovers
                  </h2>
                </div>
                <p className="text-sm text-neutral-400">
                  Real verified ratings from our dining community.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="flex flex-col justify-between rounded-2xl border border-neutral-800 bg-obsidian-900 p-6"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <RatingStars rating={rev.rating} />
                        {rev.food_name && (
                          <span className="max-w-[140px] truncate rounded-full bg-brand-600/20 px-2.5 py-0.5 text-[10px] font-semibold text-brand-300">
                            {rev.food_name}
                          </span>
                        )}
                      </div>
                      <p className="mt-4 text-sm leading-relaxed text-neutral-200">
                        “{rev.comment}”
                      </p>
                    </div>
                    <div className="mt-6 flex items-center gap-3 border-t border-neutral-800 pt-4">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                        {rev.reviewer_name?.[0]?.toUpperCase() || 'G'}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-white">{rev.reviewer_name}</p>
                        <p className="text-[11px] text-neutral-400">Verified Foodie</p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Leave a review box */}
              <form
                onSubmit={handleReviewSubmit}
                className="mx-auto mt-12 max-w-2xl rounded-3xl border border-neutral-800 bg-obsidian-900 p-6 sm:p-8"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-display text-2xl font-bold text-white">
                      Share Your Experience
                    </h3>
                    <p className="mt-1 text-xs text-neutral-400">
                      Loved your meal? Rate us and let fellow foodies know.
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewForm((f) => ({ ...f, rating: star }))}
                        className="p-1 transition-transform hover:scale-110"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`h-6 w-6 ${
                            star <= reviewForm.rating
                              ? 'fill-brand-500 text-brand-500'
                              : 'text-neutral-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={3}
                  required
                  minLength={8}
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                  placeholder="Tell us about your favorite dish, taste, and delivery experience..."
                  className="mt-4 w-full rounded-xl border border-neutral-700 bg-obsidian-950 px-4 py-3 text-sm text-white placeholder:text-neutral-500 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                />
                <div className="mt-4 flex justify-end">
                  <button type="submit" disabled={submittingReview} className="btn-primary">
                    {submittingReview ? 'Posting...' : 'Submit Review'}
                  </button>
                </div>
              </form>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
