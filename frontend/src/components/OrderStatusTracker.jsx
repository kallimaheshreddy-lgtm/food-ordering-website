import { Check, ChefHat, Clock, Home, Truck, XCircle } from 'lucide-react';
import { ORDER_STEPS } from '../utils/format';

const STEP_ICONS = {
  Pending: Clock,
  Confirmed: Check,
  Preparing: ChefHat,
  'Out for Delivery': Truck,
  Delivered: Home,
};

export default function OrderStatusTracker({ status }) {
  if (status === 'Cancelled') {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-red-800">
        <XCircle className="h-6 w-6 shrink-0" />
        <div>
          <p className="text-sm font-bold">Order Cancelled</p>
          <p className="text-xs text-red-700/80">
            This order has been cancelled. Any prepaid sandbox payment is marked as refunded.
          </p>
        </div>
      </div>
    );
  }

  const activeIndex = Math.max(ORDER_STEPS.indexOf(status), 0);

  return (
    <div className="w-full py-2">
      <div className="grid grid-cols-5 gap-1 sm:gap-2">
        {ORDER_STEPS.map((step, idx) => {
          const Icon = STEP_ICONS[step] || Check;
          const completed = idx < activeIndex;
          const current = idx === activeIndex;
          return (
            <div key={step} className="relative flex flex-col items-center text-center">
              {idx > 0 && (
                <div
                  className={`absolute right-1/2 top-5 -z-0 h-[3px] w-full -translate-y-1/2 rounded-full transition-colors ${
                    idx <= activeIndex ? 'bg-brand-600' : 'bg-neutral-200'
                  }`}
                />
              )}
              <div
                className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all ${
                  completed
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : current
                      ? 'border-brand-600 bg-brand-50 text-brand-600 ring-4 ring-brand-100'
                      : 'border-neutral-200 bg-white text-neutral-400'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <span
                className={`mt-2 text-[10px] font-semibold leading-tight sm:text-xs ${
                  idx <= activeIndex ? 'text-obsidian-950' : 'text-neutral-400'
                }`}
              >
                {step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
