import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { sendOrderEmails } from '../utils/sendEmail';

const STEPS = ['Information', 'Delivery', 'Payment'];

const Field = ({ placeholder, type = 'text', value, onChange }) => (
  <input
    type={type}
    placeholder={placeholder}
    value={value}
    onChange={onChange}
    className="border border-gray-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400 w-full"
  />
);

export default function Checkout() {
  const { cart, cartTotal, placeOrder, currentUser } = useShop();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState(null);
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [form, setForm] = useState({
    email: currentUser?.email || '',
    phone: '',
    locLat: null,
    locLng: null,
    locNote: '',
  });

  const f = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const total = cartTotal;

  if (done) return (
    <div className="max-w-sm mx-auto px-4 py-20 text-center">
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
        <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h2 className="font-display text-4xl mb-3">ORDER PLACED!</h2>
      <p className="text-gray-600 mb-1">Thank you, {currentUser?.name}!</p>
      <p className="text-gray-400 text-sm mb-8">We received your order and will contact you shortly.</p>
      <div className="flex flex-col gap-3">
        <Link
          to={`/track/${placedOrderId}`}
          className="w-full py-4 bg-rose-700 text-white text-sm font-bold uppercase tracking-widest hover:bg-rose-800 transition flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          Track My Order
        </Link>
        <Link
          to="/"
          className="w-full py-4 border border-gray-200 text-gray-600 text-sm font-semibold uppercase tracking-widest hover:bg-gray-50 transition"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );

  if (!currentUser || cart.length === 0) {
    navigate('/cart');
    return null;
  }

  const handleShareLocation = () => {
    if (!navigator.geolocation) {
      setLocError('Location not supported on this device.');
      return;
    }
    setLocLoading(true);
    setLocError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({ ...prev, locLat: pos.coords.latitude, locLng: pos.coords.longitude }));
        setLocLoading(false);
      },
      () => {
        setLocError('Could not get location. Please allow location access or type your address below.');
        setLocLoading(false);
      }
    );
  };

  const mapsUrl = form.locLat
    ? `https://www.google.com/maps?q=${form.locLat},${form.locLng}`
    : null;

  const validatePhone = (val) => {
    const digits = val.replace(/\D/g, '');
    return digits.length === 8;
  };

  const handleContinue = async () => {
    if (step === 0) {
      if (!validatePhone(form.phone)) {
        setPhoneError('Please enter a valid 8-digit phone number.');
        return;
      }
      setPhoneError('');
    }
    if (step < STEPS.length - 1) { setStep(step + 1); return; }
    const order = await placeOrder({
      name: currentUser.name,
      id: currentUser.id,
      email: currentUser.email,
      phone: form.phone,
      paymentMethod,
      locLat: form.locLat,
      locLng: form.locLng,
      locNote: form.locNote,
    });
    if (!order) return;
    sendOrderEmails(order);
    setPlacedOrderId(order.id);
    setDone(true);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Back */}
      <Link to="/cart" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-black transition mb-8">
        <svg className="w-8 h-0.5 bg-gray-400" /><span>Back</span>
      </Link>

      <h1 className="font-display text-3xl md:text-5xl tracking-wide mb-8">CHECKOUT</h1>

      {/* Steps */}
      <div className="flex items-center gap-2 mb-10">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <button
              onClick={() => i < step && setStep(i)}
              className={`text-sm font-bold uppercase tracking-wider transition ${
                i === step ? 'text-rose-700 border-b-2 border-rose-700 pb-0.5'
                : i < step ? 'text-gray-400 hover:text-gray-700 cursor-pointer'
                : 'text-gray-300 cursor-default'
              }`}
            >
              {s}
            </button>
            {i < STEPS.length - 1 && <span className="text-gray-300 text-sm">›</span>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
        {/* Form */}
        <div>
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-widest mb-4">Contact Info</h2>
              <Field placeholder="Email address" type="email" value={form.email} onChange={f('email')} />
              <div>
                <Field
                  placeholder="Phone number (8 digits)"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => { setPhoneError(''); f('phone')(e); }}
                />
                {phoneError && <p className="text-xs text-red-500 mt-1.5">{phoneError}</p>}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-widest mb-4">Delivery Location</h2>

              {/* Location pin button */}
              {!mapsUrl ? (
                <button
                  type="button"
                  onClick={handleShareLocation}
                  disabled={locLoading}
                  className="w-full flex items-center justify-center gap-3 border-2 border-dashed border-rose-300 bg-rose-50 text-rose-700 py-5 text-sm font-semibold hover:border-rose-500 hover:bg-rose-100 transition disabled:opacity-60"
                >
                  {locLoading ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      Getting your location...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      Share My Location
                    </>
                  )}
                </button>
              ) : (
                <div className="border border-green-200 bg-green-50 rounded-sm p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-green-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="text-sm font-medium text-green-700">Location pinned</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-green-700 underline hover:text-green-900"
                    >
                      View on Maps
                    </a>
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, locLat: null, locLng: null }))}
                      className="text-xs text-gray-400 hover:text-red-500 transition"
                    >
                      ✕ Remove
                    </button>
                  </div>
                </div>
              )}

              {locError && <p className="text-xs text-red-500">{locError}</p>}

              {/* Optional address note */}
              <textarea
                placeholder="Address note (optional) — e.g. Zgharta, near the church, 2nd floor..."
                value={form.locNote}
                onChange={f('locNote')}
                rows={3}
                className="border border-gray-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400 w-full resize-none"
              />
              <p className="text-xs text-gray-400">Share your location pin and/or describe your address so we can deliver to you.</p>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-widest mb-4">Payment Method</h2>

              {/* Cash on Delivery */}
              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className={`w-full flex items-center gap-4 border-2 p-4 transition text-left ${
                  paymentMethod === 'cod' ? 'border-rose-700 bg-rose-50' : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  paymentMethod === 'cod' ? 'border-rose-700' : 'border-gray-300'
                }`}>
                  {paymentMethod === 'cod' && <div className="w-2.5 h-2.5 rounded-full bg-rose-700" />}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Cash on Delivery</p>
                  <p className="text-xs text-gray-400 mt-0.5">Pay in cash when your order arrives</p>
                </div>
                <svg className="w-6 h-6 text-gray-400 ml-auto shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </button>

              {/* Whish */}
              <button
                type="button"
                onClick={() => setPaymentMethod('whish')}
                className={`w-full flex items-center gap-4 border-2 p-4 transition text-left ${
                  paymentMethod === 'whish' ? 'border-rose-700 bg-rose-50' : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  paymentMethod === 'whish' ? 'border-rose-700' : 'border-gray-300'
                }`}>
                  {paymentMethod === 'whish' && <div className="w-2.5 h-2.5 rounded-full bg-rose-700" />}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Online via Whish</p>
                  <p className="text-xs text-gray-400 mt-0.5">Pay instantly using your Whish account</p>
                </div>
                <span className="ml-auto text-lg font-black text-rose-700 shrink-0 tracking-tight">W</span>
              </button>

              {paymentMethod === 'whish' && (
                <div className="bg-rose-50 border border-rose-200 p-4 text-sm space-y-1">
                  <p className="font-semibold text-rose-800">How to pay with Whish:</p>
                  <p className="text-rose-700 text-xs">1. Open your Whish app</p>
                  <p className="text-rose-700 text-xs">2. Send payment to <span className="font-bold">71 991 366</span></p>
                  <p className="text-rose-700 text-xs">3. Use your name as the transfer note</p>
                  <p className="text-rose-700 text-xs">4. We'll confirm your order once payment is received</p>
                </div>
              )}
            </div>
          )}

          <button
            onClick={handleContinue}
            className="mt-8 flex items-center gap-3 bg-rose-700 text-white px-8 py-4 text-sm font-bold uppercase tracking-widest hover:bg-rose-800 transition"
          >
            {step < STEPS.length - 1 ? STEPS[step + 1] : 'Place Order'}
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </button>
        </div>

        {/* Your Order */}
        <div className="bg-white rounded-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-bold uppercase tracking-widest">Your Order</h2>
            <span className="text-xs text-gray-400">({cart.reduce((s, i) => s + i.qty, 0)})</span>
          </div>

          <div className="space-y-4 mb-6">
            {cart.map(item => (
              <div key={`${item.id}-${item.size}`} className="flex gap-3">
                <div className="w-16 aspect-[3/4] bg-gray-100 overflow-hidden rounded-sm shrink-0">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{item.name}</p>
                  <p className="text-xs text-gray-400">Size: {item.size} · Qty: {item.qty}</p>
                  <p className="text-sm font-semibold mt-1">${(item.price * item.qty).toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-100 pt-4 space-y-2.5">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Subtotal</span>
              <span>${cartTotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Shipping</span>
              <span className="text-green-600 font-medium">Free</span>
            </div>
          </div>
          <div className="border-t border-gray-100 pt-4 mt-4 flex justify-between font-bold">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
