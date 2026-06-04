import { useState } from 'react';
import { useShop } from '../../context/ShopContext';
import { sendStatusEmail } from '../../utils/sendEmail';

const STATUSES = ['pending', 'accepted', 'delivering', 'delivered', 'rejected'];

const STATUS_STYLES = {
  pending:    'bg-purple-100 text-purple-700',
  accepted:   'bg-yellow-100 text-yellow-700',
  delivering: 'bg-blue-100 text-blue-700',
  delivered:  'bg-green-100 text-green-700',
  rejected:   'bg-red-100 text-red-700',
};

const STATUS_LABELS = {
  pending:    'Pending',
  accepted:   'Accepted',
  delivering: 'Delivering',
  delivered:  'Delivered',
  rejected:   'Rejected',
};

function StatusBadge({ status }) {
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_STYLES[status] || 'bg-gray-100 text-gray-600'}`}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

function exportCSV(orders) {
  const rows = [
    ['Order ID', 'Customer', 'Email', 'Phone', 'Date', 'Items', 'Total', 'Payment', 'Status'],
    ...orders.map(o => [
      `#${String(o.id).slice(-6)}`,
      o.customer,
      o.customerEmail || '',
      o.phone || '',
      o.date,
      o.items.map(i => `${i.name} x${i.qty} (${i.size})`).join(' | '),
      `$${o.total.toFixed(2)}`,
      o.paymentMethod === 'whish' ? 'Whish' : 'Cash on Delivery',
      o.status,
    ]),
  ];
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `orders_${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Orders() {
  const { orders, updateOrderStatus } = useShop();
  const [filter, setFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  const today = new Date().toISOString().split('T')[0];

  const setQuickDate = (range) => {
    const now = new Date();
    if (range === 'today') {
      setDateFrom(today); setDateTo(today);
    } else if (range === 'week') {
      const start = new Date(now); start.setDate(now.getDate() - now.getDay());
      setDateFrom(start.toISOString().split('T')[0]); setDateTo(today);
    } else if (range === 'month') {
      setDateFrom(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`);
      setDateTo(today);
    } else {
      setDateFrom(''); setDateTo('');
    }
  };

  const filtered = orders.filter((o) => {
    if (filter !== 'all' && o.status !== filter) return false;
    if (dateFrom && o.date < dateFrom) return false;
    if (dateTo && o.date > dateTo) return false;
    if (search && !o.customer.toLowerCase().includes(search.toLowerCase()) &&
        !String(o.id).includes(search)) return false;
    return true;
  });
  const sorted = [...filtered].reverse();

  const handleStatusUpdate = async (orderId, status) => {
    const order = orders.find((o) => o.id === orderId);
    await updateOrderStatus(orderId, status);
    if (order) sendStatusEmail({ ...order, status }, status);
    setSelected(null);
  };

  const mapsUrl = selected?.delivery?.locLat
    ? `https://www.google.com/maps?q=${selected.delivery.locLat},${selected.delivery.locLng}`
    : null;

  return (
    <div className="p-4 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Orders</h1>
        <button
          onClick={() => exportCSV(sorted)}
          className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
          </svg>
          Export CSV
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {['all', ...STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
              filter === s ? 'bg-rose-700 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {s === 'all'
              ? `All (${orders.length})`
              : `${STATUS_LABELS[s]} (${orders.filter((o) => o.status === s).length})`}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Search by customer name or order ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-gray-200 rounded-lg px-4 py-2 text-sm w-full max-w-xs focus:outline-none focus:ring-2 focus:ring-pink-400"
        />
      </div>

      {/* Date filter */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex gap-1.5">
          {[['today', 'Today'], ['week', 'This Week'], ['month', 'This Month']].map(([val, label]) => (
            <button
              key={val}
              onClick={() => setQuickDate(val)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition"
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-600 focus:outline-none focus:ring-1 focus:ring-rose-400"
          />
          <span className="text-gray-400 text-xs">—</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-600 focus:outline-none focus:ring-1 focus:ring-rose-400"
          />
          {(dateFrom || dateTo) && (
            <button
              onClick={() => { setDateFrom(''); setDateTo(''); }}
              className="text-xs text-gray-400 hover:text-gray-600 transition"
            >
              ✕ Clear
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-3 py-3 text-left font-medium text-gray-600">Order ID</th>
              <th className="px-3 py-3 text-left font-medium text-gray-600">Customer</th>
              <th className="hidden sm:table-cell px-3 py-3 text-left font-medium text-gray-600">Date</th>
              <th className="hidden md:table-cell px-3 py-3 text-left font-medium text-gray-600">Items</th>
              <th className="px-3 py-3 text-left font-medium text-gray-600">Total</th>
              <th className="hidden lg:table-cell px-3 py-3 text-left font-medium text-gray-600">Payment</th>
              <th className="px-3 py-3 text-left font-medium text-gray-600">Status</th>
              <th className="px-3 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {sorted.map((order) => (
              <tr key={order.id} className="hover:bg-gray-50">
                <td className="px-3 py-3 font-mono text-gray-500 text-xs">#{String(order.id).slice(-6)}</td>
                <td className="px-3 py-3 font-medium">{order.customer}</td>
                <td className="hidden sm:table-cell px-3 py-3 text-gray-600">{order.date}</td>
                <td className="hidden md:table-cell px-3 py-3 text-gray-600">{order.items.reduce((s, i) => s + i.qty, 0)} item(s)</td>
                <td className="px-3 py-3 font-medium">${order.total.toFixed(2)}</td>
                <td className="hidden lg:table-cell px-3 py-3 text-gray-600 text-xs">
                  {order.paymentMethod === 'whish' ? 'Whish' : 'Cash on Delivery'}
                </td>
                <td className="px-3 py-3"><StatusBadge status={order.status} /></td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => setSelected(order)}
                    className="px-3 py-1 text-xs border border-gray-200 rounded-lg hover:bg-gray-100 transition"
                  >
                    Manage
                  </button>
                </td>
              </tr>
            ))}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center text-gray-400 py-10">No orders found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Order detail modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-lg">Order #{String(selected.id).slice(-6)}</h3>
                <p className="text-xs text-gray-400">{selected.date}</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 p-1">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Customer info */}
            <div className="bg-gray-50 rounded-xl p-4 mb-4 space-y-2 text-sm">
              <p><span className="text-gray-500 w-24 inline-block">Customer</span><span className="font-medium">{selected.customer}</span></p>
              {selected.customerEmail && (
                <p><span className="text-gray-500 w-24 inline-block">Email</span>
                  <a href={`mailto:${selected.customerEmail}`} className="text-rose-700 underline">{selected.customerEmail}</a>
                </p>
              )}
              {selected.phone && (
                <p><span className="text-gray-500 w-24 inline-block">Phone</span>
                  <a href={`tel:${selected.phone}`} className="font-medium">{selected.phone}</a>
                </p>
              )}
              <p><span className="text-gray-500 w-24 inline-block">Payment</span>
                <span className="font-medium">{selected.paymentMethod === 'whish' ? 'Whish' : 'Cash on Delivery'}</span>
              </p>
            </div>

            {/* Delivery location */}
            {(selected.delivery?.locNote || mapsUrl) && (
              <div className="bg-rose-50 border border-rose-100 rounded-xl p-4 mb-4 text-sm space-y-1.5">
                <p className="font-semibold text-rose-800 text-xs uppercase tracking-wider mb-2">Delivery Location</p>
                {selected.delivery?.locNote && (
                  <p className="text-gray-700">{selected.delivery.locNote}</p>
                )}
                {mapsUrl && (
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-rose-700 underline text-xs font-medium">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    View on Google Maps
                  </a>
                )}
              </div>
            )}

            {/* Items */}
            <div className="space-y-2 mb-4">
              {selected.items.map((item, i) => (
                <div key={i} className="flex justify-between text-sm">
                  <span className="text-gray-700">
                    {item.name} × {item.qty}
                    <span className="text-gray-400 ml-1">(Size: {item.size})</span>
                  </span>
                  <span className="font-medium">${(item.price * item.qty).toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-gray-100 pt-3 flex justify-between font-bold text-base mb-6">
              <span>Total</span>
              <span>${selected.total.toFixed(2)}</span>
            </div>

            {/* Action buttons */}
            <div className="space-y-3">
              <p className="text-sm font-semibold">Update Status</p>

              {selected.status === 'pending' && (
                <div className="flex gap-3">
                  <button
                    onClick={() => handleStatusUpdate(selected.id, 'accepted')}
                    className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl text-sm font-semibold transition"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Accept
                  </button>
                  <button
                    onClick={() => handleStatusUpdate(selected.id, 'rejected')}
                    className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl text-sm font-semibold transition"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Reject
                  </button>
                </div>
              )}

              {selected.status !== 'pending' && (
                <div className="grid grid-cols-2 gap-2">
                  {['accepted', 'delivering', 'delivered', 'rejected'].map((s) => (
                    <button
                      key={s}
                      onClick={() => s !== selected.status && handleStatusUpdate(selected.id, s)}
                      className={`py-2.5 rounded-xl text-sm font-semibold transition ${
                        selected.status === s
                          ? s === 'rejected'   ? 'bg-red-600 text-white cursor-default'
                          : s === 'delivered'  ? 'bg-green-600 text-white cursor-default'
                          : s === 'delivering' ? 'bg-blue-600 text-white cursor-default'
                          : 'bg-rose-700 text-white cursor-default'
                          : s === 'rejected'
                          ? 'border border-red-300 text-red-600 hover:bg-red-50'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {STATUS_LABELS[s]}
                    </button>
                  ))}
                </div>
              )}

              {selected.customerConfirmed && (
                <p className="text-xs text-green-600 font-medium text-center pt-1">
                  ✓ Customer confirmed receipt
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
