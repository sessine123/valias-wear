import { useShop, totalStock } from '../../context/ShopContext';

const LOW = 2;

export default function LowStock() {
  const { products } = useShop();

  const lowStockProducts = products
    .map((p) => ({ ...p, total: totalStock(p.sizes) }))
    .filter((p) => Object.values(p.sizes).some((qty) => qty <= LOW))
    .sort((a, b) => {
      const minA = Math.min(...Object.values(a.sizes));
      const minB = Math.min(...Object.values(b.sizes));
      return minA - minB;
    });

  return (
    <div className="p-4 md:p-8">
      <h1 className="text-2xl font-bold mb-1">Low Stock</h1>
      <p className="text-gray-400 text-sm mb-6">Products with {LOW} or fewer units remaining.</p>

      {lowStockProducts.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <p className="text-green-600 font-semibold text-lg mb-1">All good!</p>
          <p className="text-gray-400 text-sm">No products are running low on stock.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Product</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Category</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Stock by Size</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {lowStockProducts.map((p) => (
                <tr key={p.id} className={p.total === 0 ? 'bg-red-50' : 'hover:bg-gray-50'}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.images?.[0] && (
                        <img src={p.images[0]} alt={p.name} className="w-10 h-12 object-cover rounded-md shrink-0" />
                      )}
                      <div>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-xs text-gray-400">${p.price}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500 capitalize">{p.category}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(p.sizes).map(([size, qty]) => (
                        <span
                          key={size}
                          className={`px-2 py-0.5 rounded text-xs font-medium ${
                            qty === 0
                              ? 'bg-red-100 text-red-600'
                              : qty <= LOW
                              ? 'bg-orange-100 text-orange-600'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {size}: {qty}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`font-bold text-sm ${p.total === 0 ? 'text-red-600' : 'text-orange-500'}`}>
                      {p.total === 0 ? 'Out of stock' : `${p.total} left`}
                    </span>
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
