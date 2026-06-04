import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import ProductCard from '../components/ProductCard';

const CARD_COLORS = [
  { bg: 'bg-rose-800', text: 'text-white' },
  { bg: 'bg-pink-700', text: 'text-white' },
  { bg: 'bg-rose-600', text: 'text-white' },
  { bg: 'bg-fuchsia-800', text: 'text-white' },
  { bg: 'bg-pink-900', text: 'text-white' },
  { bg: 'bg-rose-700', text: 'text-white' },
];

export default function Home() {
  const { products, categories, storeInfo } = useShop();
  const WHATSAPP_NUMBER = storeInfo.whatsappNumber || '96171991366';
  const featured = products.filter((p) => p.featured);

  return (
    <div>

      {/* ── Hero ── */}
      <section className="bg-rose-900 text-white">
        <div className="max-w-7xl mx-auto px-6 py-20 md:py-28 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.4em] text-gray-400 mb-6">
            New Collection — Summer 2026
          </p>
          <h1 className="font-display text-4xl md:text-8xl tracking-wide mb-6 leading-none">
            WEAR YOUR<br />OWN STORY
          </h1>
          <p className="text-gray-400 mb-10 text-base max-w-md mx-auto">
            Modern women's wear. Confidence in every fit.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            {categories.slice(0, 3).map((cat) => (
              <Link
                key={cat.id}
                to={`/shop?category=${cat.name}`}
                className="px-8 py-3.5 border border-white text-white text-sm font-semibold uppercase tracking-widest hover:bg-white hover:text-rose-900 transition"
              >
                Shop {cat.label}
              </Link>
            ))}
            <Link
              to="/shop"
              className="px-8 py-3.5 bg-white text-rose-900 text-sm font-semibold uppercase tracking-widest hover:bg-pink-50 transition"
            >
              View All
            </Link>
          </div>
        </div>
      </section>

      {/* ── Strip ── */}
      <section className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-5 grid grid-cols-3 gap-4 text-center">
          {/* Delivery — info only */}
          <div className="flex flex-col items-center gap-1 py-2">
            <span className="text-xl">📦</span>
            <p className="text-xs font-semibold text-gray-800">Delivery Available</p>
            <p className="text-xs text-gray-400">Lebanon-wide · fast & safe</p>
          </div>

          {/* WhatsApp */}
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-1 py-2 hover:opacity-70 transition"
          >
            <span className="text-xl">💬</span>
            <p className="text-xs font-semibold text-gray-800">Order on WhatsApp</p>
            <p className="text-xs text-gray-400">Tap to chat with us</p>
          </a>

          {/* Location — always opens map */}
          <a
            href={storeInfo.mapsUrl || `https://www.google.com/maps/search/${encodeURIComponent(storeInfo.locationText || 'Zgharta, Lebanon')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-1 py-2 hover:opacity-70 transition"
          >
            <span className="text-xl">📍</span>
            <p className="text-xs font-semibold text-gray-800">{storeInfo.locationText || 'Zgharta, Lebanon'}</p>
            <p className="text-xs text-gray-400">Find us here</p>
          </a>
        </div>
      </section>

      {/* ── Collections ── */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-6 py-14">
          <div className="flex items-end justify-between mb-7">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-1">Browse by</p>
              <h2 className="font-display text-4xl tracking-wide">COLLECTIONS</h2>
            </div>
            <Link to="/shop" className="text-xs font-semibold uppercase tracking-widest text-gray-400 hover:text-black transition">
              View all →
            </Link>
          </div>

          <div className={`grid gap-4 ${
            categories.length === 1 ? 'grid-cols-1 max-w-sm'
            : categories.length === 2 ? 'grid-cols-2'
            : categories.length === 3 ? 'grid-cols-3'
            : 'grid-cols-2 md:grid-cols-4'
          }`}>
            {categories.map((cat, i) => {
              const c = CARD_COLORS[i % CARD_COLORS.length];
              return (
                <Link
                  key={cat.id}
                  to={`/shop?category=${cat.name}`}
                  className={`group relative overflow-hidden rounded-sm ${c.bg} flex flex-col items-center justify-center text-center h-44 gap-2 hover:opacity-90 transition`}
                >
                  <p className={`font-display text-3xl tracking-widest ${c.text}`}>
                    {cat.label.toUpperCase()}
                  </p>
                  <span className="text-xs uppercase tracking-widest text-gray-400 group-hover:text-white transition-colors">
                    Shop now →
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Featured Products ── */}
      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-6 pb-16">
          <div className="flex items-end justify-between mb-7">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-1">Hand-picked for you</p>
              <h2 className="font-display text-4xl tracking-wide">FEATURED</h2>
            </div>
            <Link to="/shop" className="text-xs font-semibold uppercase tracking-widest text-gray-400 hover:text-black transition">
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
            {featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* ── Bottom CTA ── */}
      <section className="bg-rose-900 text-white">
        <div className="max-w-7xl mx-auto px-6 py-16 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="font-display text-4xl tracking-wide mb-2">START SHOPPING</h3>
            <p className="text-gray-400 text-sm">Delivery available · {storeInfo.locationText || 'Zgharta, Lebanon'}</p>
          </div>
          <Link
            to="/shop"
            className="px-10 py-4 bg-white text-rose-900 text-sm font-bold uppercase tracking-widest hover:bg-pink-50 transition shrink-0"
          >
            Explore All →
          </Link>
        </div>
      </section>
    </div>
  );
}
