import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  IndianRupee,
  Tag,
  TrendingUp,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatINR, getStatusBadgeClasses } from '../../utils/format';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    adminService
      .getDashboard()
      .then(setStats)
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminLayout
      title="Dashboard Overview"
      subtitle="Live revenue, orders, and kitchen analytics"
      actions={
        <Link to="/admin/foods" className="btn-primary px-4 py-2 text-xs">
          + Add Dish
        </Link>
      }
    >
      {loading || !stats ? (
        <LoadingSpinner label="Loading live analytics..." />
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: 'Total Revenue',
                value: formatINR(stats.total_revenue),
                sub: `Today: ${formatINR(stats.today_revenue)}`,
                icon: IndianRupee,
                dark: true,
              },
              {
                label: 'Total Orders',
                value: stats.total_orders,
                sub: `${stats.delivered_orders || 0} delivered`,
                icon: ClipboardList,
              },
              {
                label: 'Pending / Active',
                value: Number(stats.pending_orders || 0) + Number(stats.active_orders || 0),
                sub: `${stats.pending_orders || 0} awaiting confirm`,
                icon: Clock,
              },
              {
                label: 'Customers',
                value: stats.total_users,
                sub: `${stats.total_foods} dishes • ${stats.active_coupons} coupons`,
                icon: Users,
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className={`rounded-2xl p-5 shadow-card ${
                    kpi.dark
                      ? 'bg-obsidian-950 text-white'
                      : 'border border-neutral-200 bg-white text-obsidian-950'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className={`text-xs font-bold uppercase tracking-wider ${kpi.dark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                        {kpi.label}
                      </p>
                      <p className="mt-2 font-display text-3xl font-extrabold">{kpi.value}</p>
                      <p className={`mt-1 text-xs ${kpi.dark ? 'text-brand-400' : 'text-neutral-500'}`}>
                        {kpi.sub}
                      </p>
                    </div>
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                        kpi.dark ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-600'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Recent Orders */}
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-card lg:col-span-8">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-obsidian-950">Recent Orders</h2>
                <Link to="/admin/orders" className="text-xs font-bold text-brand-600 hover:underline">
                  Manage All →
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-neutral-100 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                      <th className="pb-3">Order ID</th>
                      <th className="pb-3">Customer</th>
                      <th className="pb-3">Amount</th>
                      <th className="pb-3">Status</th>
                      <th className="pb-3">Placed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {stats.recentOrders?.map((order) => (
                      <tr key={order.id} className="hover:bg-neutral-50">
                        <td className="py-3 font-mono text-xs font-bold text-obsidian-950">
                          {order.order_number}
                        </td>
                        <td className="py-3">
                          <p className="font-semibold text-obsidian-900">{order.customer_name}</p>
                          <p className="text-[11px] text-neutral-500">{order.payment_method}</p>
                        </td>
                        <td className="py-3 font-bold text-obsidian-950">
                          {formatINR(order.grand_total)}
                        </td>
                        <td className="py-3">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getStatusBadgeClasses(
                              order.order_status
                            )}`}
                          >
                            {order.order_status}
                          </span>
                        </td>
                        <td className="py-3 text-xs text-neutral-500">
                          {formatDateTime(order.created_at)}
                        </td>
                      </tr>
                    ))}
                    {!stats.recentOrders?.length && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-sm text-neutral-500">
                          No orders placed yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Top Dishes & Status Breakdown */}
            <div className="space-y-6 lg:col-span-4">
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-card">
                <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold text-obsidian-950">
                  <TrendingUp className="h-5 w-5 text-brand-600" /> Top Selling Dishes
                </h2>
                <div className="space-y-3">
                  {stats.topItems?.length ? (
                    stats.topItems.map((item) => (
                      <div key={item.item_name} className="flex items-center justify-between text-sm">
                        <span className="truncate pr-2 font-medium text-obsidian-800">
                          {item.item_name}
                        </span>
                        <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">
                          {item.total_qty} sold
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-neutral-500">Sales data will populate once orders arrive.</p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-card">
                <h2 className="mb-4 font-display text-xl font-bold text-obsidian-950">Quick Links</h2>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/admin/foods"
                    className="flex flex-col items-center gap-1.5 rounded-xl border border-neutral-200 p-3 text-xs font-bold hover:border-brand-500 hover:text-brand-600"
                  >
                    <UtensilsCrossed className="h-5 w-5" /> Menu Items
                  </Link>
                  <Link
                    to="/admin/coupons"
                    className="flex flex-col items-center gap-1.5 rounded-xl border border-neutral-200 p-3 text-xs font-bold hover:border-brand-500 hover:text-brand-600"
                  >
                    <Tag className="h-5 w-5" /> Coupons
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
