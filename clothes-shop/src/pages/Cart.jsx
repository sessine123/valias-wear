import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import ProductCard from '../components/ProductCard';

function CartCard({ item, onRemove, onQtyChange, maxQty }) {
  const atMax = item.qty >= maxQty;
  return (
    <div className="bg-white rounded-sm p-3 relative">
      <button onClick={() => onRemove(item.id, item.size)} className="absolute top-3 right-3 text-gray-400 hover:text-gray-900 transition z-10">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <div className="flex gap-3">
        <div className="w-24 aspect-[3/4] bg-gray-100 overflow-hidden rounded-sm shrink-0">
          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
        </div>
        <div className="flex flex-col justify-between py-1">
          <div className="space-y-0.5">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{item.size}</span>
            {item.color && (
              <span className="text-[10px] text-gray-400 block">{item.color}</span>
            )}
          </div>
          <div className="flex flex-col items-center gap-1">
            <button
              onClick={() => !atMax && onQtyChange(item.id, item.size, item.qty + 1)}
              disabled={atMax}
              className={`w-7 h-7 border border-gray-200 flex items-center justify-center text-sm transition ${atMax ? 'opacity-30 cursor-not-allowed' : 'hover:bg-gray-50'}`}
            >+</button>
            <span className="text-sm font-medium w-7 text-center">{item.qty}</span>
            <button onClick={() => onQtyChange(item.id, item.size, item.qty - 1)} className="w-7 h-7 border border-gray-200 flex items-center justify-center text-sm hover:bg-gray-50">−</button>
          </div>
          {atMax && maxQty > 0 && (
            <span className="text-[10px] text-orange-500 font-medium mt-1">Max stock</span>
          )}
        </div>
      </div>

      <div className="mt-3">
        <div className="flex items-start justify-between gap-1">
          <p className="text-sm font-semibold leading-snug">{item.name}</p>
          <p className="text-sm font-semibold shrink-0">${(item.price * item.qty).toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
}

export default function Cart() {
  const { cart, removeFromCart, updateCartQty, cartTotal, currentUser, products, wishlist, toggleWishlist } = useShop();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') === 'favourites' ? 'favourites' : 'bag');
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    if (!currentUser) navigate('/signin', { state: { from: location.pathname }, replace: true });
  }, [currentUser, navigate, location]);

  if (!currentUser) return null;

  const wishlistProducts = products.filter(p => wishlist.includes(p.id));

  if (cart.length === 0 && activeTab === 'bag') return (
    <div className="max-w-4xl mx-auto px-4 py-24 text-center">
      <h2 className="font-display text-5xl mb-4">SHOPPING BAG</h2>
      <p className="text-gray-500 mb-8">Your bag is empty.</p>
      <Link to="/shop" className="inline-block px-8 py-4 bg-rose-700 text-white text-sm font-bold uppercase tracking-widest hover:bg-rose-800 transition">
        Continue Shopping
      </Link>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Tabs */}
      <div className="flex items-center gap-8 border-b border-gray-300 mb-8">
        <button
          onClick={() => setActiveTab('bag')}
          className={`pb-3 text-sm font-bold uppercase tracking-widest transition -mb-px ${activeTab === 'bag' ? 'border-b-2 border-rose-700 text-rose-700' : 'text-gray-400 hover:text-gray-600'}`}
        >
          Shopping Bag {cart.length > 0 && `(${cart.reduce((s, i) => s + i.qty, 0)})`}
        </button>
        <button
          onClick={() => setActiveTab('favourites')}
          className={`pb-3 text-sm font-bold uppercase tracking-widest transition -mb-px ${activeTab === 'favourites' ? 'border-b-2 border-rose-700 text-rose-700' : 'text-gray-400 hover:text-gray-600'}`}
        >
          Favourites {wishlistProducts.length > 0 && `(${wishlistProducts.length})`}
        </button>
      </div>

      {/* Favourites tab */}
      {activeTab === 'favourites' && (
        <div>
          {wishlistProducts.length === 0 ? (
            <div className="text-center py-20">
              <p className="font-display text-4xl text-gray-200 mb-3">NO FAVOURITES</p>
              <p className="text-sm text-gray-400 mb-6">Tap the ♡ on any product to save it here.</p>
              <Link to="/shop" className="inline-block px-8 py-4 bg-rose-700 text-white text-sm font-bold uppercase tracking-widest hover:bg-rose-800 transition">
                Browse Products
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 gap-y-8">
              {wishlistProducts.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      )}

      {/* Bag tab */}
      {activeTab === 'bag' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {cart.map(item => {
                const product = products.find(p => p.id === item.id);
                const maxQty = (product?.sizes?.[item.size] ?? 0) + item.qty;
                return (
                  <CartCard
                    key={`${item.id}-${item.size}`}
                    item={item}
                    maxQty={maxQty}
                    onRemove={removeFromCart}
                    onQtyChange={updateCartQty}
                  />
                );
              })}
            </div>
          </div>

          {/* Order Summary */}
          <div className="bg-white rounded-sm p-6">
            <h2 className="text-sm font-bold uppercase tracking-widest mb-6">Order Summary</h2>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Subtotal</span>
                <span className="font-medium">${cartTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Shipping</span>
                <span className="text-green-600 font-medium">Free</span>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4 mb-6">
              <div className="flex justify-between items-baseline">
                <span className="text-sm font-bold uppercase tracking-wider">Total</span>
                <div className="text-right">
                  <span className="text-xl font-bold">${cartTotal.toFixed(2)}</span>
                  <p className="text-xs text-gray-400">(Tax incl.)</p>
                </div>
              </div>
            </div>

            <label className="flex items-start gap-2.5 mb-5 cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={e => setAgreed(e.target.checked)}
                className="mt-0.5 accent-rose-600"
              />
              <span className="text-xs text-gray-500 leading-relaxed">
                I agree to the <span className="underline">Terms and Conditions</span>
              </span>
            </label>

            {!agreed && (
              <p className="text-xs text-orange-500 mb-3">Please accept the Terms and Conditions to continue.</p>
            )}

            <button
              onClick={() => agreed && navigate('/checkout')}
              disabled={!agreed}
              className={`w-full py-4 text-sm font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition ${
                agreed ? 'bg-rose-700 text-white hover:bg-rose-800' : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
            >
              Continue
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
