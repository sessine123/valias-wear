import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';

const STEPS = [
  {
    key: 'pending',
    label: 'Order Placed',
    desc: 'We received your order and are reviewing it.',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
      </svg>
    ),
  },
  {
    key: 'accepted',
    label: 'Being Prepared',
    desc: 'Your order is confirmed and being prepared at the shop.',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
    ),
  },
  {
    key: 'delivering',
    label: 'Out for Delivery',
    desc: 'Your order is on its way to you!',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
  {
    key: 'delivered',
    label: 'Delivered',
    desc: 'Your order has arrived. Enjoy!',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
    ),
  },
];

const STATUS_ORDER = ['pending', 'accepted', 'delivering', 'delivered'];

export default function TrackOrder() {
  const { orderId } = useParams();
  const { orders, confirmOrderDelivery } = useShop();
  const [justConfirmed, setJustConfirmed] = useState(false);

  const order = orders.find((o) => String(o.id) === orderId);

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="font-display text-5xl text-gray-200 mb-4">NOT FOUND</p>
          <p className="text-gray-400 text-sm mb-6">This tracking link may be incorrect.</p>
          <Link to="/" className="text-sm text-rose-700 underline">← Go to store</Link>
        </div>
      </div>
    );
  }

  if (order.status === 'rejected') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h2 className="font-display text-3xl mb-2">ORDER CANCELLED</h2>
          <p className="text-gray-500 text-sm mb-2">Order #{String(order.id).slice(-6)}</p>
          <p className="text-gray-400 text-sm mb-6">
            We're sorry — your order could not be fulfilled. Please contact us for more information.
          </p>
          <a
            href={`https://wa.me/${window.__WHATSAPP__ || '96171991366'}`}
            className="inline-block px-6 py-3 bg-green-500 text-white text-sm font-semibold rounded-lg hover:bg-green-600 transition mb-4"
          >
            Contact us on WhatsApp
          </a>
          <br />
          <Link to="/shop" className="text-sm text-rose-700 underline">Browse store →</Link>
        </div>
      </div>
    );
  }

  const currentStep = STATUS_ORDER.indexOf(order.status);
  const confirmed = order.customerConfirmed || justConfirmed;

  const handleConfirm = () => {
    confirmOrderDelivery(order.id);
    setJustConfirmed(true);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-lg mx-auto px-4 py-12">

        {/* Header */}
        <div className="text-center mb-10">
          <Link to="/" className="text-xs text-gray-400 uppercase tracking-widest hover:text-black transition">
            Valia's Wear
          </Link>
          <h1 className="font-display text-4xl tracking-wide mt-2 mb-1">TRACK ORDER</h1>
          <p className="text-gray-400 text-sm">#{String(order.id).slice(-6)} · {order.date}</p>
        </div>

        {/* Timeline */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-5">
          <div className="space-y-0">
            {STEPS.map((step, i) => {
              const done = i <= currentStep;
              const active = i === currentStep;
              const isLast = i === STEPS.length - 1;

              return (
                <div key={step.key} className="flex gap-4">
                  {/* Spine */}
                  <div className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all ${
                      done
                        ? active
                          ? 'bg-rose-700 text-white ring-4 ring-rose-100'
                          : 'bg-rose-700 text-white'
                        : 'bg-gray-100 text-gray-300'
                    }`}>
                      {done && !active ? (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : step.icon}
                    </div>
                    {!isLast && (
                      <div className={`w-0.5 flex-1 my-1 min-h-[24px] transition-all ${done && currentStep > i ? 'bg-rose-700' : 'bg-gray-200'}`} />
                    )}
                  </div>

                  {/* Text */}
                  <div className={`pb-6 ${isLast ? 'pb-0' : ''} flex-1`}>
                    <p className={`font-semibold text-sm mt-2 ${done ? 'text-gray-900' : 'text-gray-300'}`}>
                      {step.label}
                    </p>
                    {active && (
                      <p className="text-xs text-rose-600 font-medium mt-0.5">{step.desc}</p>
                    )}
                    {done && !active && (
                      <p className="text-xs text-gray-400 mt-0.5">Completed</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Confirm receipt */}
        {order.status === 'delivered' && !confirmed && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-5 mb-5 text-center">
            <p className="font-semibold text-green-800 mb-1">Did you receive your order?</p>
            <p className="text-xs text-green-600 mb-4">Tap below to confirm delivery.</p>
            <button
              onClick={handleConfirm}
              className="px-8 py-3 bg-green-600 text-white text-sm font-bold rounded-xl hover:bg-green-700 transition"
            >
              Yes, I received it ✓
            </button>
          </div>
        )}

        {confirmed && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 mb-5 text-center">
            <p className="text-2xl mb-1">🎉</p>
            <p className="font-semibold text-rose-800">Thank you for confirming!</p>
            <p className="text-xs text-rose-500 mt-1">We hope you love your new pieces.</p>
            <Link to="/shop" className="inline-block mt-3 text-xs text-rose-700 underline">
              Shop new arrivals →
            </Link>
          </div>
        )}

        {/* Order summary */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Order Summary</h3>
          <div className="space-y-2.5 mb-4">
            {order.items.map((item, i) => (
              <div key={i} className="flex items-start justify-between gap-3 text-sm">
                <div>
                  <p className="font-medium text-gray-900">{item.name}</p>
                  <p className="text-xs text-gray-400">Size {item.size} · Qty {item.qty}</p>
                </div>
                <span className="font-semibold text-gray-900 shrink-0">${(item.price * item.qty).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-100 pt-3 flex justify-between text-sm font-bold">
            <span>Total</span>
            <span>${order.total.toFixed(2)}</span>
          </div>
        </div>

        <p className="text-center text-xs text-gray-300 mt-8">
          Questions? <a href={`https://wa.me/96171991366`} className="underline hover:text-gray-400">WhatsApp us</a>
        </p>
      </div>
    </div>
  );
}
