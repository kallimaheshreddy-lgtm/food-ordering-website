import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, UtensilsCrossed, X } from 'lucide-react';
import { catalogService } from '../services/catalogService';
import FoodCard from '../components/FoodCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [diet, setDiet] = useState(searchParams.get('isVeg') || 'all');
  const [sort, setSort] = useState(searchParams.get('sort') || 'popular');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');

  useEffect(() => {
    catalogService.getCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
    setCategory(searchParams.get('category') || 'all');
    setSort(searchParams.get('sort') || 'popular');
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = { sort, limit: 100 };
    if (search.trim()) params.search = search.trim();
    if (category && category !== 'all') params.category = category;
    if (diet === '1' || diet === '0') params.isVeg = diet;
    if (maxPrice) params.maxPrice = maxPrice;
    if (minRating) params.minRating = minRating;

    const timer = window.setTimeout(() => {
      catalogService
        .getFoods(params)
        .then((data) => {
          if (active) setFoods(data);
        })
        .catch((err) => {
          if (active) setError(err.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search, category, diet, sort, maxPrice, minRating]);

  const updateCategory = (slug) => {
    setCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setDiet('all');
    setSort('popular');
    setMaxPrice('');
    setMinRating('');
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="min-h-[80vh] bg-neutral-50/40 py-10">
      <div className="section-container">
        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="eyebrow">Freshly Prepared</span>
            <h1 className="mt-1 font-display text-3xl font-extrabold text-obsidian-950 sm:text-4xl">
              Explore Our Menu
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              {loading ? 'Updating dishes...' : `Showing ${foods.length} freshly crafted dishes`}
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes, ingredients..."
              className="input-field rounded-full py-2.5 pl-11 pr-9"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-obsidian-900"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Pills */}
        <div className="mb-6 flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          <button
            type="button"
            onClick={() => updateCategory('all')}
            className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition-all ${
              category === 'all'
                ? 'border-obsidian-950 bg-obsidian-950 text-white'
                : 'border-neutral-200 bg-white text-obsidian-800 hover:border-brand-500 hover:text-brand-600'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateCategory(cat.slug)}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition-all ${
                category === cat.slug
                  ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                  : 'border-neutral-200 bg-white text-obsidian-800 hover:border-brand-500 hover:text-brand-600'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Filter & Sort Toolbar */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-bold text-neutral-500">
              <SlidersHorizontal className="h-3.5 w-3.5" /> Filters:
            </span>

            {[
              { val: 'all', label: 'All' },
              { val: '1', label: 'Pure Veg' },
              { val: '0', label: 'Non-Veg' },
            ].map((opt) => (
              <button
                key={opt.val}
                type="button"
                onClick={() => setDiet(opt.val)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                  diet === opt.val
                    ? opt.val === '1'
                      ? 'bg-emerald-600 text-white'
                      : opt.val === '0'
                        ? 'bg-red-600 text-white'
                        : 'bg-obsidian-950 text-white'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                {opt.label}
              </button>
            ))}

            <select
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-semibold text-obsidian-800 focus:border-brand-500 focus:outline-none"
            >
              <option value="">Any Price</option>
              <option value="200">Under ₹200</option>
              <option value="300">Under ₹300</option>
              <option value="400">Under ₹400</option>
            </select>

            <select
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-semibold text-obsidian-800 focus:border-brand-500 focus:outline-none"
            >
              <option value="">Any Rating</option>
              <option value="4.5">4.5+ Stars</option>
              <option value="4.8">4.8+ Stars</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="menu-sort" className="text-xs font-semibold text-neutral-500">
              Sort:
            </label>
            <select
              id="menu-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-bold text-obsidian-900 focus:border-brand-500 focus:outline-none"
            >
              <option value="popular">Popular First</option>
              <option value="bestseller">Best Sellers</option>
              <option value="rating">Highest Rated</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Newest</option>
            </select>
            {(search || category !== 'all' || diet !== 'all' || maxPrice || minRating) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-bold text-brand-600 hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Grid */}
        {error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
            {error}
          </div>
        ) : loading ? (
          <LoadingSpinner label="Finding delicious dishes..." />
        ) : foods.length === 0 ? (
          <EmptyState
            icon={UtensilsCrossed}
            title="No matching dishes"
            description="We couldn't find any dishes matching your current filters. Try adjusting your search or resetting filters."
            actionLabel="Show All Dishes"
            onAction={resetFilters}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {foods.map((food) => (
              <FoodCard key={food.id} food={food} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
