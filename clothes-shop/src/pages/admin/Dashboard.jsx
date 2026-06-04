import { Link } from 'react-router-dom';
import { useShop, totalStock } from '../../context/ShopContext';

function StatusBadge({ status }) {
  const colors = {
    pending:    'bg-purple-100 text-purple-700',
    accepted:   'bg-yellow-100 text-yellow-700',
    delivering: 'bg-blue-100 text-blue-700',
    delivered:  'bg-green-100 text-green-700',
    rejected:   'bg-red-100 text-red-700',
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${colors[status] || 'bg-gray-100 text-gray-600'}`}>
      {status}
    </span>
  );
}

function RevenueChart({ orders }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split('T')[0];
  });

  const data = days.map(date => ({
    label: new Date(date + 'T12:00:00').toLocaleDateString('en', { weekday: 'short' }),
    value: orders
      .filter(o => o.date === date && o.status !== 'rejected')
      .reduce((sum, o) => sum + o.total, 0),
  }));

  const max = Math.max(...data.map(d => d.value), 1);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 mb-8">
      <h2 className="font-bold text-sm mb-4">Revenue — Last 7 Days</h2>
      <div className="flex items-end gap-2 h-32">
        {data.map((d, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <span className="text-[10px] text-gray-400">{d.value > 0 ? `$${d.value.toFixed(0)}` : ''}</span>
            <div
              className="w-full bg-rose-600 rounded-t-sm transition-all"
              style={{ height: `${Math.max((d.value / max) * 96, d.value > 0 ? 4 : 0)}px` }}
            />
            <span className="text-[10px] text-gray-500 font-medium">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { products, orders } = useShop();

  const totalRevenue = orders.filter(o => o.status !== 'rejected').reduce((sum, o) => sum + o.total, 0);
  const pendingOrders = orders.filter((o) => o.status === 'pending').length;
  const lowStockCount = products.filter((p) => Object.values(p.sizes).some((qty) => qty <= 2)).length;

  const stats = [
    { label: 'Total Products', value: products.length, to: '/admin/products', color: 'bg-blue-50 border-blue-100 text-blue-700' },
    { label: 'Total Orders', value: orders.length, to: '/admin/orders', color: 'bg-green-50 border-green-100 text-green-700' },
    { label: 'Pending Orders', value: pendingOrders, to: '/admin/orders', color: 'bg-yellow-50 border-yellow-100 text-yellow-700' },
    { label: 'Revenue', value: `$${totalRevenue.toFixed(2)}`, to: '/admin/orders', color: 'bg-purple-50 border-purple-100 text-purple-700' },
  ];

  const recentOrders = [...orders].reverse().slice(0, 5);

  return (
    <div className="p-4 md:p-8">
      <h1 className="text-2xl font-bold mb-1">Dashboard</h1>
      <p className="text-gray-500 text-sm mb-8">Welcome back, Valia 👋</p>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <Link
            key={s.label}
            to={s.to}
            className={`${s.color} border rounded-xl p-5 hover:opacity-80 transition`}
          >
            <p className="text-3xl font-bold mb-1">{s.value}</p>
            <p className="text-sm font-medium">{s.label}</p>
          </Link>
        ))}
      </div>

      {/* Revenue chart */}
      <RevenueChart orders={orders} />

      {/* Low stock alert */}
      {lowStockCount > 0 && (
        <div className="bg-orange-50 border border-orange-200 text-orange-700 rounded-xl p-4 mb-8 flex items-center gap-3">
          <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p className="text-sm font-medium">
            {lowStockCount} product{lowStockCount > 1 ? 's' : ''} with low stock (≤2 units).{' '}
            <Link to="/admin/low-stock" className="underline">Review now →</Link>
          </p>
        </div>
      )}

      {/* Recent Orders */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-lg">Recent Orders</h2>
          <Link to="/admin/orders" className="text-sm text-gray-500 hover:text-black transition">View all →</Link>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Order</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Customer</th>
                <th className="hidden sm:table-cell px-4 py-3 text-left font-medium text-gray-600">Date</th>
                <th className="hidden sm:table-cell px-4 py-3 text-left font-medium text-gray-600">Total</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentOrders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-gray-500 text-xs">#{String(order.id).slice(-6)}</td>
                  <td className="px-4 py-3 font-medium">{order.customer}</td>
                  <td className="hidden sm:table-cell px-4 py-3 text-gray-600">{order.date}</td>
                  <td className="hidden sm:table-cell px-4 py-3 font-medium">${order.total.toFixed(2)}</td>
                  <td className="px-4 py-3"><StatusBadge status={order.status} /></td>
                </tr>
              ))}
              {recentOrders.length === 0 && (
                <tr><td colSpan={5} className="text-center text-gray-400 py-8">No orders yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
