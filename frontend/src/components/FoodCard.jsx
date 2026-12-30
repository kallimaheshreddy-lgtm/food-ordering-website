import { Link } from 'react-router-dom';
import { Clock, Heart, Minus, Plus, Star } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { formatINR } from '../utils/format';
import { handleImgError } from '../assets/images';
import VegBadge from './VegBadge';

export default function FoodCard({ food }) {
  const { addToCart, updateQuantity, getItemQuantity } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const qty = getItemQuantity(food.id);
  const saved = isWishlisted(food.id);
  const discountPct =
    food.original_price && Number(food.original_price) > Number(food.price)
      ? Math.round(((food.original_price - food.price) / food.original_price) * 100)
      : 0;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-neutral-100 bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover">
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-brand-50">
        <Link to={`/menu/${food.slug || food.id}`} className="block h-full w-full">
          <img
            src={food.image_url}
            alt={food.name}
            loading="lazy"
            onError={handleImgError}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {Boolean(food.is_bestseller) && (
            <span className="rounded-full bg-obsidian-950/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
              Best Seller
            </span>
          )}
          {discountPct > 0 && (
            <span className="rounded-full bg-brand-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
              {discountPct}% Off
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={() => toggleWishlist(food.id, food.name)}
          className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition-all ${
            saved
              ? 'bg-brand-600 text-white'
              : 'bg-white/90 text-obsidian-800 hover:bg-white hover:text-brand-600'
          }`}
          aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
        </button>

        {/* Rating pill */}
        <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-obsidian-950 shadow-sm">
          <Star className="h-3.5 w-3.5 fill-brand-500 text-brand-500" />
          {Number(food.rating_avg || 4.5).toFixed(1)}
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <VegBadge isVeg={food.is_veg} />
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500">
            <Clock className="h-3 w-3 text-brand-600" />
            {food.prep_time_mins || 20} mins
          </span>
        </div>

        <Link to={`/menu/${food.slug || food.id}`}>
          <h3 className="line-clamp-1 font-display text-lg font-bold text-obsidian-950 transition-colors group-hover:text-brand-600">
            {food.name}
          </h3>
        </Link>

        <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-neutral-500">
          {food.description}
        </p>

        {/* Price + Action */}
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-neutral-100 pt-3.5">
          <div>
            <span className="font-sans text-lg font-extrabold text-obsidian-950">
              {formatINR(food.price)}
            </span>
            {food.original_price && Number(food.original_price) > Number(food.price) && (
              <span className="ml-1.5 text-xs text-neutral-400 line-through">
                {formatINR(food.original_price)}
              </span>
            )}
          </div>

          {qty > 0 ? (
            <div className="inline-flex items-center gap-1 rounded-full bg-obsidian-950 p-1 text-white">
              <button
                type="button"
                onClick={() => updateQuantity(food.id, qty - 1)}
                className="flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-white/15"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[22px] text-center text-xs font-bold">{qty}</span>
              <button
                type="button"
                onClick={() => updateQuantity(food.id, qty + 1)}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 transition-colors hover:bg-brand-500"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => addToCart(food, 1)}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-bold text-white transition-all hover:bg-obsidian-950 active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
