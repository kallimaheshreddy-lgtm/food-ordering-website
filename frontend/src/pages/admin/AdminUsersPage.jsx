import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatINR } from '../../utils/format';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const load = () => {
    setLoading(true);
    adminService
      .listUsers({ search })
      .then(setUsers)
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = window.setTimeout(load, 180);
    return () => window.clearTimeout(t);
  }, [search]);

  const handleToggle = async (u) => {
    try {
      const res = await adminService.toggleUserStatus(u.id, !u.is_active);
      showToast(res.message);
      setUsers((prev) =>
        prev.map((row) => (row.id === u.id ? { ...row, is_active: res.data.is_active } : row))
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <AdminLayout title="Customers" subtitle="View registered users, orders, and account access">
      <div className="mb-5 relative max-w-xs">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer..."
          className="input-field rounded-full py-2 pl-10 text-xs"
        />
      </div>

      {loading ? (
        <LoadingSpinner label="Loading customers..." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white shadow-card">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              <tr>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Phone</th>
                <th className="px-4 py-3.5">Orders</th>
                <th className="px-4 py-3.5">Total Spent</th>
                <th className="px-4 py-3.5">Joined</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-neutral-50">
                  <td className="px-4 py-3">
                    <p className="font-bold text-obsidian-950">{u.full_name}</p>
                    <p className="text-xs text-neutral-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-700">{u.phone || '—'}</td>
                  <td className="px-4 py-3 font-semibold">{u.total_orders || 0}</td>
                  <td className="px-4 py-3 font-bold text-brand-700">{formatINR(u.total_spent)}</td>
                  <td className="px-4 py-3 text-xs text-neutral-500">{formatDate(u.created_at)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {u.is_active ? 'Active' : 'Blocked'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggle(u)}
                      className="rounded-full border border-neutral-200 px-3 py-1 text-xs font-bold hover:border-brand-500"
                    >
                      {u.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
