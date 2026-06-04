import { useShop } from '../../context/ShopContext';

export default function Customers() {
  const { users, orders } = useShop();

  const customers = users.map((u) => {
    const userOrders = orders.filter(
      (o) => o.customerId === u.id || o.customerEmail?.toLowerCase() === u.email.toLowerCase()
    );
    const totalSpent = userOrders
      .filter(o => o.status !== 'rejected')
      .reduce((sum, o) => sum + o.total, 0);
    return { ...u, orderCount: userOrders.length, totalSpent };
  }).sort((a, b) => b.totalSpent - a.totalSpent);

  return (
    <div className="p-4 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Customers</h1>
          <p className="text-sm text-gray-400 mt-0.5">{customers.length} registered account{customers.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {customers.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <p className="text-gray-400">No customers yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Name</th>
                <th className="hidden sm:table-cell px-4 py-3 text-left font-medium text-gray-600">Email</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Orders</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Total Spent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center text-sm font-bold shrink-0">
                        {(c.name || c.email || '?').charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium">{c.name || c.email}</span>
                    </div>
                  </td>
                  <td className="hidden sm:table-cell px-4 py-3 text-gray-500 text-xs">{c.email}</td>
                  <td className="px-4 py-3">
                    <span className={`font-medium ${c.orderCount > 0 ? 'text-gray-900' : 'text-gray-400'}`}>
                      {c.orderCount}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-gray-900">
                    ${c.totalSpent.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
