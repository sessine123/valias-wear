import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext';

export default function Navbar() {
  const { cartCount, categories, currentUser, signOut } = useShop();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setUserOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleSignOut = () => { signOut(); setUserOpen(false); navigate('/'); };

  const IconBtn = ({ children, className = '', ...props }) => (
    <button
      className={`w-11 h-11 rounded-full bg-rose-700 text-white flex items-center justify-center hover:bg-rose-800 transition shrink-0 ${className}`}
      {...props}
    >
      {children}
    </button>
  );

  return (
    <nav className="sticky top-0 z-50 border-b border-pink-200" style={{ backgroundColor: '#fdf2f8' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center">

        {/* Left */}
        <div className="flex-1 flex items-center gap-6 min-w-0">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex flex-col gap-1.5 w-6 shrink-0"
            aria-label="Menu"
          >
            <span className={`block h-0.5 bg-gray-900 transition-all ${menuOpen ? 'w-6 rotate-45 translate-y-2' : 'w-6'}`} />
            <span className={`block h-0.5 bg-gray-900 transition-all ${menuOpen ? 'opacity-0 w-0' : 'w-4'}`} />
            <span className={`block h-0.5 bg-gray-900 transition-all ${menuOpen ? 'w-6 -rotate-45 -translate-y-2' : 'w-6'}`} />
          </button>
          <div className="hidden md:flex items-center gap-7 overflow-hidden">
            <Link to="/" className="text-sm font-medium text-gray-700 hover:text-black transition-colors shrink-0">Home</Link>
            {categories.map((cat) => (
              <Link key={cat.id} to={`/shop?category=${cat.name}`} className="text-sm font-medium text-gray-700 hover:text-black transition-colors shrink-0">
                {cat.label}
              </Link>
            ))}
            <Link to="/shop" className="text-sm font-medium text-gray-700 hover:text-black transition-colors shrink-0">All</Link>
          </div>
        </div>

        {/* Center logo */}
        <div className="flex-shrink-0 px-4">
          <Link to="/" className="font-display text-xl tracking-[0.2em] text-gray-900 hidden md:block whitespace-nowrap">
            VALIA'S WEAR
          </Link>
          <Link to="/" className="font-display text-xl tracking-[0.2em] text-gray-900 md:hidden">VALIA'S WEAR</Link>
        </div>

        {/* Right */}
        <div className="flex-1 flex items-center justify-end gap-2">
          {/* Wishlist */}
          {currentUser && (
            <Link to="/cart?tab=favourites" aria-label="Favourites">
              <IconBtn aria-label="Favourites">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </IconBtn>
            </Link>
          )}

          {/* Track */}
          <Link to="/orders" aria-label="Track Order">
            <IconBtn aria-label="Track Order">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </IconBtn>
          </Link>

          {/* Cart */}
          <Link to="/cart">
            <div className="relative">
              <IconBtn aria-label="Cart">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </IconBtn>
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-white text-gray-900 text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold border border-gray-200">
                  {cartCount}
                </span>
              )}
            </div>
          </Link>

          {/* User */}
          {currentUser ? (
            <div className="relative" ref={dropdownRef}>
              <IconBtn onClick={() => setUserOpen(!userOpen)} aria-label="Account">
                <span className="text-sm font-bold">{currentUser.name.charAt(0).toUpperCase()}</span>
              </IconBtn>
              {userOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white border border-gray-200 rounded-xl shadow-lg py-1 z-50">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-xs font-semibold">{currentUser.name}</p>
                    <p className="text-xs text-gray-400 truncate mt-0.5">{currentUser.email}</p>
                  </div>
                  <Link to="/orders" onClick={() => setUserOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    My Orders
                  </Link>
                  <button onClick={handleSignOut} className="w-full text-left px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition border-t border-gray-100">
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/signin">
              <IconBtn aria-label="Sign In">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </IconBtn>
            </Link>
          )}
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="border-t border-pink-200 bg-[#fdf2f8]">
          <div className="max-w-7xl mx-auto px-4 py-4 space-y-1">
            <Link to="/" className="block py-2.5 text-sm font-medium" onClick={() => setMenuOpen(false)}>Home</Link>
            {categories.map((cat) => (
              <Link key={cat.id} to={`/shop?category=${cat.name}`} className="block py-2.5 text-sm font-medium" onClick={() => setMenuOpen(false)}>
                {cat.label}
              </Link>
            ))}
            <Link to="/shop" className="block py-2.5 text-sm font-medium" onClick={() => setMenuOpen(false)}>All</Link>
            <div className="pt-3 border-t border-gray-200">
              {currentUser ? (
                <>
                  <p className="text-xs text-gray-400 py-1">Signed in as <span className="font-medium text-gray-700">{currentUser.name}</span></p>
                  <Link to="/orders" className="block py-2.5 text-sm font-medium text-gray-700" onClick={() => setMenuOpen(false)}>My Orders</Link>
                  <Link to="/orders" className="block py-2.5 text-sm font-medium text-rose-700" onClick={() => setMenuOpen(false)}>Track an Order</Link>
                  <button onClick={() => { handleSignOut(); setMenuOpen(false); }} className="block w-full text-left py-2.5 text-sm text-red-500">Sign Out</button>
                </>
              ) : (
                <Link to="/signin" className="block py-2.5 text-sm font-medium" onClick={() => setMenuOpen(false)}>Sign In / Create Account</Link>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
