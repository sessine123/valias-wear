import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';

const STATUS_STEPS = ['pending', 'accepted', 'delivering', 'delivered'];

const STATUS_META = {
  pending:    { label: 'Pending',          color: 'text-purple-700', dot: 'bg-purple-500',  bar: 'bg-purple-400'  },
  accepted:   { label: 'Accepted',         color: 'text-yellow-700', dot: 'bg-yellow-500',  bar: 'bg-yellow-400'  },
  delivering: { label: 'Out for Delivery', color: 'text-blue-700',   dot: 'bg-blue-500',    bar: 'bg-blue-400'    },
  delivered:  { label: 'Delivered',        color: 'text-green-700',  dot: 'bg-green-500',   bar: 'bg-green-400'   },
  rejected:   { label: 'Rejected',         color: 'text-red-600',    dot: 'bg-red-500',     bar: 'bg-red-400'     },
};

function MiniProgress({ status }) {
  if (status === 'rejected') {
    return (
      <div className="flex items-center gap-2 mt-3">
        <div className="h-1.5 flex-1 bg-red-100 rounded-full">
          <div className="h-full w-full bg-red-400 rounded-full" />
        </div>
        <span className="text-xs text-red-500 font-medium shrink-0">Cancelled</span>
      </div>
    );
  }

  const currentIdx = STATUS_STEPS.indexOf(status);

  return (
    <div className="mt-3">
      <div className="flex items-center gap-1">
        {STATUS_STEPS.map((step, i) => {
          const done = i <= currentIdx;
          const active = i === currentIdx;
          return (
            <div key={step} className="flex items-center flex-1 last:flex-none">
              <div className={`w-2.5 h-2.5 rounded-full shrink-0 transition-all ${
                done
                  ? active ? 'bg-rose-700 ring-2 ring-rose-200 scale-110' : 'bg-rose-700'
                  : 'bg-gray-200'
              }`} />
              {i < STATUS_STEPS.length - 1 && (
                <div className={`h-0.5 flex-1 mx-0.5 ${done && currentIdx > i ? 'bg-rose-700' : 'bg-gray-200'}`} />
              )}
            </div>
          );
        })}
      </div>
      <div className="flex justify-between mt-1.5">
        {STATUS_STEPS.map((step, i) => (
          <span key={step} className={`text-[9px] uppercase tracking-wide font-medium ${
            i <= currentIdx ? (i === currentIdx ? 'text-rose-700' : 'text-gray-500') : 'text-gray-300'
          }`}>
            {step === 'pending' ? 'Placed' : step === 'accepted' ? 'Prep' : step === 'delivering' ? 'Delivery' : 'Done'}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function MyOrders() {
  const { orders, currentUser } = useShop();

  const myOrders = orders
    .filter((o) => o.customerId === currentUser?.id || o.customerEmail === currentUser?.email)
    .sort((a, b) => b.id - a.id);

  if (!currentUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center">
        <p className="font-display text-5xl text-gray-200 mb-4">MY ORDERS</p>
        <p className="text-gray-400 mb-6">Sign in to view your orders.</p>
        <Link to="/signin" className="inline-block px-8 py-4 bg-rose-700 text-white text-sm font-bold uppercase tracking-widest hover:bg-rose-800 transition">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
      {/* Header */}
      <p className="text-xs text-gray-400 uppercase tracking-widest mb-4">
        <Link to="/" className="hover:text-black transition">Home</Link> / My Orders
      </p>
      <div className="flex items-end justify-between mb-8">
        <h1 className="font-display text-4xl tracking-wide">MY ORDERS</h1>
        {myOrders.length > 0 && (
          <span className="text-sm text-gray-400">{myOrders.length} order{myOrders.length !== 1 ? 's' : ''}</span>
        )}
      </div>

      {myOrders.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
          </div>
          <p className="text-gray-500 font-semibold mb-1">No orders yet</p>
          <p className="text-sm text-gray-400 mb-6">Your past orders will show up here.</p>
          <Link to="/shop" className="inline-block px-8 py-4 bg-rose-700 text-white text-sm font-bold uppercase tracking-widest hover:bg-rose-800 transition">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {myOrders.map((order) => {
            const meta = STATUS_META[order.status] || STATUS_META.pending;
            return (
              <div key={order.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">

                {/* Top bar: order id + status */}
                <div className="flex items-center justify-between px-5 py-3 bg-gray-50 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <p className="text-xs font-mono text-gray-400">#{String(order.id).slice(-6)}</p>
                    <span className="text-gray-300">·</span>
                    <p className="text-xs text-gray-400">{order.date}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                    <span className={`text-xs font-bold uppercase tracking-wide ${meta.color}`}>
                      {meta.label}
                    </span>
                  </div>
                </div>

                <div className="px-5 py-4">
                  {/* Items */}
                  <div className="space-y-3 mb-4">
                    {order.items.map((item, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <div className="w-14 h-16 bg-gray-100 overflow-hidden rounded-lg shrink-0">
                          {item.image
                            ? <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                            : <div className="w-full h-full flex items-center justify-center text-gray-300">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                              </div>
                          }
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">{item.name}</p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            Size <span className="font-medium text-gray-600">{item.size}</span>
                            <span className="mx-1.5 text-gray-300">·</span>
                            Qty <span className="font-medium text-gray-600">{item.qty}</span>
                          </p>
                        </div>
                        <p className="text-sm font-bold text-gray-900 shrink-0">${(item.price * item.qty).toFixed(2)}</p>
                      </div>
                    ))}
                  </div>

                  {/* Progress bar */}
                  <MiniProgress status={order.status} />

                  {/* Footer */}
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                    <div>
                      <p className="text-xs text-gray-400">
                        {order.paymentMethod === 'whish' ? 'Paid via Whish' : 'Cash on Delivery'}
                      </p>
                      <p className="text-base font-bold text-gray-900 mt-0.5">${order.total.toFixed(2)}</p>
                    </div>
                    <Link
                      to={`/track/${order.id}`}
                      className="flex items-center gap-2 px-4 py-2.5 bg-rose-700 text-white text-xs font-bold uppercase tracking-widest rounded-xl hover:bg-rose-800 transition"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      Track Order
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
