import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { catalogService } from '../services/catalogService';
import { formatINR } from '../utils/format';
import { handleImgError } from '../assets/images';
import VegBadge from '../components/VegBadge';
import EmptyState from '../components/EmptyState';

export default function CartPage() {
  const {
    items,
    subtotal,
    deliveryCharge,
    freeDeliveryThreshold,
    amountForFreeDelivery,
    coupon,
    discountAmount,
    grandTotal,
    updateQuantity,
    removeFromCart,
    clearCart,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [couponInput, setCouponInput] = useState('');
  const [applying, setApplying] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    catalogService.getCoupons().then(setAvailableCoupons).catch(() => {});
  }, []);

  const handleApplyCoupon = async (codeOverride) => {
    const code = (codeOverride ?? couponInput).trim();
    if (!code) return;
    setApplying(true);
    try {
      await applyCoupon(code);
      setCouponInput('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setApplying(false);
    }
  };

  if (!items.length) {
    return (
      <div className="section-container py-20">
        <EmptyState
          icon={ShoppingBag}
          title="Your Cart is Empty"
          description="Looks like you haven't added any freshly crafted dishes yet. Explore our menu and fill your plate!"
          actionLabel="Browse Menu"
          actionTo="/menu"
        />
      </div>
    );
  }

  const freePct = Math.min((subtotal / freeDeliveryThreshold) * 100, 100);

  return (
    <div className="min-h-[80vh] bg-neutral-50/50 py-10">
      <div className="section-container">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">Your Feast</span>
            <h1 className="mt-1 font-display text-3xl font-extrabold text-obsidian-950 sm:text-4xl">
              Shopping Cart
            </h1>
          </div>
          <button
            type="button"
            onClick={() => clearCart()}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:underline"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear Cart
          </button>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Items Column */}
          <div className="space-y-4 lg:col-span-8">
            {/* Free delivery progress */}
            <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-brand-900">
                <Truck className="h-4 w-4 text-brand-600" />
                {amountForFreeDelivery > 0 ? (
                  <span>
                    Add <strong>{formatINR(amountForFreeDelivery)}</strong> more to unlock{' '}
                    <strong>FREE Delivery!</strong>
                  </span>
                ) : (
                  <span className="text-emerald-700">
                    Awesome! You have unlocked FREE doorstep delivery.
                  </span>
                )}
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    amountForFreeDelivery > 0 ? 'bg-brand-500' : 'bg-emerald-600'
                  }`}
                  style={{ width: `${freePct}%` }}
                />
              </div>
            </div>

            {items.map((item) => (
              <div
                key={item.food_item_id}
                className="flex flex-col gap-4 rounded-2xl border border-neutral-100 bg-white p-4 shadow-card sm:flex-row sm:items-center"
              >
                <Link to={`/menu/${item.slug || item.food_item_id}`} className="shrink-0">
                  <img
                    src={item.image_url}
                    alt={item.name}
                    onError={handleImgError}
                    className="h-24 w-full rounded-xl object-cover sm:w-28"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <VegBadge isVeg={item.is_veg} />
                  <Link to={`/menu/${item.slug || item.food_item_id}`}>
                    <h3 className="mt-1 truncate font-display text-lg font-bold text-obsidian-950 hover:text-brand-600">
                      {item.name}
                    </h3>
                  </Link>
                  <p className="text-xs text-neutral-500">
                    {formatINR(item.price)} each • {item.serving_size}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 p-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.food_item_id, item.quantity - 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[26px] text-center text-sm font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.food_item_id, item.quantity + 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-white hover:bg-brand-700"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="w-20 text-right font-sans text-base font-extrabold text-obsidian-950">
                    {formatINR(Number(item.price) * Number(item.quantity))}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.food_item_id)}
                    className="rounded-full p-2 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Summary Column */}
          <aside className="lg:col-span-4">
            <div className="sticky top-28 space-y-5 rounded-3xl border border-neutral-200 bg-white p-6 shadow-elevated">
              <h2 className="font-display text-2xl font-bold text-obsidian-950">Order Summary</h2>

              {/* Coupon Input */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-500">
                  <Tag className="h-3.5 w-3.5 text-brand-600" /> Apply Coupon Code
                </label>
                {coupon ? (
                  <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                    <div>
                      <p className="text-xs font-extrabold text-emerald-800">{coupon.code} Applied</p>
                      <p className="text-[11px] text-emerald-700">
                        You save {formatINR(discountAmount)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="rounded-full p-1 text-emerald-700 hover:bg-emerald-100"
                      aria-label="Remove coupon"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="e.g. WELCOME50"
                      className="input-field py-2.5 uppercase"
                    />
                    <button
                      type="button"
                      disabled={applying}
                      onClick={() => handleApplyCoupon()}
                      className="btn-dark shrink-0 rounded-xl px-5 py-2.5 text-xs"
                    >
                      {applying ? '...' : 'Apply'}
                    </button>
                  </div>
                )}

                {!coupon && availableCoupons.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {availableCoupons.slice(0, 3).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleApplyCoupon(c.code)}
                        className="rounded-full border border-dashed border-brand-300 bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700 hover:bg-brand-100"
                      >
                        {c.code}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2.5 border-t border-neutral-100 pt-4 text-sm">
                <div className="flex justify-between text-neutral-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-obsidian-950">{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <span>Delivery Charge</span>
                  <span className="font-semibold text-obsidian-950">
                    {deliveryCharge === 0 ? (
                      <span className="text-emerald-600">FREE</span>
                    ) : (
                      formatINR(deliveryCharge)
                    )}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Coupon Discount</span>
                    <span className="font-bold">−{formatINR(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-extrabold text-obsidian-950">
                  <span>Grand Total</span>
                  <span className="font-display text-2xl text-brand-600">{formatINR(grandTotal)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="btn-primary w-full py-3.5 text-base"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </button>

              <Link to="/menu" className="block text-center text-xs font-semibold text-neutral-500 hover:text-brand-600">
                ← Continue Browsing Menu
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
