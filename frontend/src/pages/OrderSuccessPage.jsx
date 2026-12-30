import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, MapPin, Package } from 'lucide-react';
import { orderService } from '../services/orderService';
import { formatDateTime, formatINR } from '../utils/format';
import OrderStatusTracker from '../components/OrderStatusTracker';
import LoadingSpinner from '../components/LoadingSpinner';

export default function OrderSuccessPage() {
  const { orderNumber } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!order);

  useEffect(() => {
    if (!order && orderNumber) {
      orderService
        .trackOrder(orderNumber)
        .then(setOrder)
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [order, orderNumber]);

  if (loading) return <LoadingSpinner fullScreen label="Fetching confirmation..." />;

  return (
    <div className="section-container py-14">
      <div className="mx-auto max-w-3xl overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-elevated">
        <div className="bg-obsidian-950 px-6 py-10 text-center text-white sm:px-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-600 shadow-lg">
            <CheckCircle2 className="h-9 w-9 text-white" />
          </div>
          <h1 className="mt-5 font-display text-3xl font-extrabold sm:text-4xl">
            Order Confirmed!
          </h1>
          <p className="mt-2 text-sm text-neutral-300">
            Thank you for ordering with FOODIE HUB. Our chefs are warming up the kitchen for you.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-neutral-700 bg-obsidian-900 px-5 py-2 text-sm">
            <span className="text-neutral-400">Order ID:</span>
            <span className="font-mono font-extrabold text-brand-400">
              {order?.order_number || orderNumber}
            </span>
          </div>
        </div>

        <div className="space-y-8 p-6 sm:p-10">
          <OrderStatusTracker status={order?.order_status || 'Confirmed'} />

          {order && (
            <div className="grid gap-6 border-t border-neutral-100 pt-6 sm:grid-cols-2">
              <div className="rounded-2xl bg-neutral-50 p-4 text-sm">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-500">
                  <MapPin className="h-4 w-4 text-brand-600" /> Delivery Address
                </p>
                <p className="font-bold text-obsidian-950">{order.customer_name}</p>
                <p className="mt-1 text-neutral-600">
                  {order.delivery_address || order.city}
                  {order.pincode ? `, ${order.city} - ${order.pincode}` : ''}
                </p>
                {order.estimated_delivery_at && (
                  <p className="mt-2 text-xs font-semibold text-brand-700">
                    Est. Delivery: {formatDateTime(order.estimated_delivery_at)}
                  </p>
                )}
              </div>

              <div className="rounded-2xl bg-brand-50/60 p-4 text-sm">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-800">
                  <Package className="h-4 w-4 text-brand-600" /> Payment Summary
                </p>
                <div className="flex justify-between py-1">
                  <span className="text-neutral-600">Method</span>
                  <span className="font-bold text-obsidian-950">{order.payment_method}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-neutral-600">Payment Status</span>
                  <span className="font-bold text-emerald-700">{order.payment_status}</span>
                </div>
                <div className="mt-2 flex justify-between border-t border-brand-200 pt-2 text-base font-extrabold text-obsidian-950">
                  <span>Total Paid / Due</span>
                  <span className="text-brand-700">{formatINR(order.grand_total)}</span>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to={`/track-order?id=${order?.order_number || orderNumber}`} className="btn-primary">
              Track Live Status
            </Link>
            <Link to="/orders" className="btn-outline">
              View Order History
            </Link>
            <Link to="/menu" className="btn-dark">
              Order More Food
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
