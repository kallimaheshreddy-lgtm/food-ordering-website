import { useEffect, useState } from 'react';
import { Package, XCircle } from 'lucide-react';
import { orderService } from '../services/orderService';
import { useToast } from '../context/ToastContext';
import { formatDateTime, formatINR, getStatusBadgeClasses } from '../utils/format';
import OrderStatusTracker from '../components/OrderStatusTracker';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const { showToast } = useToast();

  const loadOrders = () => {
    setLoading(true);
    orderService
      .getMyOrders()
      .then(setOrders)
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleCancel = async (order) => {
    if (!window.confirm(`Cancel order ${order.order_number}?`)) return;
    setCancellingId(order.id);
    try {
      const res = await orderService.cancelOrder(order.id, 'Cancelled by customer');
      showToast(res.message, 'info');
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="min-h-[80vh] bg-neutral-50/50 py-10">
      <div className="section-container max-w-5xl">
        <div className="mb-8">
          <span className="eyebrow">Your History</span>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-obsidian-950 sm:text-4xl">
            My Orders
          </h1>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading your order history..." />
        ) : !orders.length ? (
          <EmptyState
            icon={Package}
            title="No Orders Yet"
            description="Your freshly prepared feasts will appear here once you place your first order."
            actionLabel="Explore Menu"
            actionTo="/menu"
          />
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const canCancel = ['Pending', 'Confirmed'].includes(order.order_status);
              return (
                <article
                  key={order.id}
                  className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-card"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-100 pb-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-base font-extrabold text-obsidian-950">
                          {order.order_number}
                        </span>
                        <span
                          className={`rounded-full border px-3 py-0.5 text-[11px] font-bold ${getStatusBadgeClasses(
                            order.order_status
                          )}`}
                        >
                          {order.order_status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-neutral-500">
                        {formatDateTime(order.created_at)} • {order.payment_method} ({order.payment_status})
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-display text-2xl font-extrabold text-brand-600">
                        {formatINR(order.grand_total)}
                      </p>
                      {canCancel && (
                        <button
                          type="button"
                          disabled={cancellingId === order.id}
                          onClick={() => handleCancel(order)}
                          className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:underline"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="py-5">
                    <OrderStatusTracker status={order.order_status} />
                  </div>

                  <div className="rounded-2xl bg-neutral-50 p-4">
                    <div className="space-y-1.5 text-sm">
                      {order.items?.map((item) => (
                        <div key={item.id} className="flex justify-between">
                          <span className="text-obsidian-800">
                            <strong>{item.quantity}×</strong> {item.item_name}
                          </span>
                          <span className="font-semibold text-obsidian-950">
                            {formatINR(item.line_total)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="mt-3 border-t border-neutral-200 pt-2.5 text-xs text-neutral-500">
                      Delivered to: {order.delivery_address}, {order.city} - {order.pincode}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
