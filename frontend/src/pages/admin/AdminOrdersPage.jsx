import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatINR, getStatusBadgeClasses } from '../../utils/format';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';

const ALL_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadOrders = () => {
    setLoading(true);
    adminService
      .listOrders({ status: statusFilter, search })
      .then(setOrders)
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = window.setTimeout(loadOrders, 180);
    return () => window.clearTimeout(t);
  }, [statusFilter, search]);

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      const res = await adminService.updateOrderStatus(orderId, nextStatus);
      showToast(res.message);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.data : o)));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <AdminLayout title="Order Management" subtitle="Track, confirm, and update customer order statuses">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['All', ...ALL_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                statusFilter === st
                  ? 'bg-obsidian-950 text-white'
                  : 'border border-neutral-200 bg-white text-neutral-700 hover:border-brand-500'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, name..."
            className="input-field rounded-full py-2 pl-9 text-xs"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading orders..." />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-card"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-extrabold text-obsidian-950">
                      {order.order_number}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getStatusBadgeClasses(
                        order.order_status
                      )}`}
                    >
                      {order.order_status}
                    </span>
                    <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-700">
                      {order.payment_method} • {order.payment_status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-neutral-600">
                    <strong>{order.customer_name}</strong> ({order.customer_phone}) • {order.city} -{' '}
                    {order.pincode} • {formatDateTime(order.created_at)}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">{order.delivery_address}</p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <span className="font-display text-2xl font-extrabold text-brand-600">
                    {formatINR(order.grand_total)}
                  </span>
                  <select
                    value={order.order_status}
                    onChange={(e) => handleStatusChange(order.id, e.target.value)}
                    className="rounded-xl border border-neutral-300 bg-white px-3 py-1.5 text-xs font-bold text-obsidian-900 focus:border-brand-500 focus:outline-none"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        Mark: {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {order.items?.map((item) => (
                  <span
                    key={item.id}
                    className="rounded-lg bg-neutral-100 px-2.5 py-1 text-xs font-medium text-obsidian-800"
                  >
                    {item.quantity}× {item.item_name}
                  </span>
                ))}
              </div>
            </div>
          ))}
          {!orders.length && (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-white py-12 text-center text-sm text-neutral-500">
              No orders found matching this filter.
            </div>
          )}
        </div>
      )}
    </AdminLayout>
  );
}
