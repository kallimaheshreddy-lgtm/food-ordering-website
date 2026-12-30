import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { orderService } from '../services/orderService';
import { formatDateTime, formatINR, getStatusBadgeClasses } from '../utils/format';
import OrderStatusTracker from '../components/OrderStatusTracker';
import LoadingSpinner from '../components/LoadingSpinner';

export default function TrackOrderPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialId = searchParams.get('id') || '';
  const [orderNumber, setOrderNumber] = useState(initialId);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchOrder = async (code) => {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const data = await orderService.trackOrder(clean);
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialId) fetchOrder(initialId);
  }, [initialId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const clean = orderNumber.trim().toUpperCase();
    setSearchParams(clean ? { id: clean } : {}, { replace: true });
    fetchOrder(clean);
  };

  return (
    <div className="min-h-[80vh] bg-neutral-50/50 py-12">
      <div className="section-container max-w-3xl">
        <div className="text-center">
          <span className="eyebrow">Real-Time Status</span>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-obsidian-950 sm:text-4xl">
            Track Your Order
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Enter your unique FOODIE HUB order ID (for example: <code>FH-DEMO-1001</code>) to see live progress.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-8 flex flex-col gap-2.5 rounded-2xl border border-neutral-200 bg-white p-2 shadow-card sm:flex-row sm:rounded-full"
        >
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              placeholder="Enter Order ID (e.g. FH-20261230-A1B2C3)"
              className="w-full rounded-full bg-transparent py-3 pl-11 pr-4 font-mono text-sm font-semibold uppercase text-obsidian-900 placeholder:font-sans placeholder:normal-case focus:outline-none"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary shrink-0 px-7">
            {loading ? 'Searching...' : 'Track Order'}
          </button>
        </form>

        {loading && <LoadingSpinner label="Looking up your order..." />}

        {error && !loading && (
          <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5 text-center text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {order && !loading && (
          <div className="mt-8 space-y-6 rounded-3xl border border-neutral-200 bg-white p-6 shadow-elevated sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-100 pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Order ID</p>
                <p className="font-mono text-xl font-extrabold text-obsidian-950">
                  {order.order_number}
                </p>
                <p className="mt-1 text-xs text-neutral-500">Placed: {formatDateTime(order.created_at)}</p>
              </div>
              <span
                className={`rounded-full border px-4 py-1.5 text-xs font-bold ${getStatusBadgeClasses(
                  order.order_status
                )}`}
              >
                {order.order_status}
              </span>
            </div>

            <OrderStatusTracker status={order.order_status} />

            <div className="rounded-2xl bg-neutral-50 p-5">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-neutral-500">
                Items in this order
              </h3>
              <ul className="space-y-2 text-sm">
                {order.items?.map((item, idx) => (
                  <li key={idx} className="flex justify-between">
                    <span className="font-medium text-obsidian-900">
                      {item.quantity} × {item.item_name}
                    </span>
                    {item.line_total !== undefined && (
                      <span className="font-bold text-obsidian-950">{formatINR(item.line_total)}</span>
                    )}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex justify-between border-t border-neutral-200 pt-3 text-base font-extrabold text-obsidian-950">
                <span>Grand Total ({order.payment_method})</span>
                <span className="text-brand-600">{formatINR(order.grand_total)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
