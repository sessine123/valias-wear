import { useState } from 'react';
import { Link } from 'react-router-dom';
import { totalStock, useShop } from '../context/ShopContext';

export default function ProductCard({ product }) {
  const { toggleWishlist, isWishlisted } = useShop();
  const [imgError, setImgError] = useState(false);
  const mainImage = product.images?.[0] || product.image || '';
  const liked = isWishlisted(product.id);

  return (
    <Link to={`/product/${product.id}`} className="group block">
      <div className="overflow-hidden bg-pink-50 aspect-[3/4] rounded-sm mb-3 relative">
        {!imgError && mainImage ? (
          <img
            src={mainImage}
            alt={product.name}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-pink-100 to-rose-200 flex items-center justify-center p-4">
            <p className="font-display text-xl text-rose-400 text-center tracking-widest leading-tight">
              {product.name.toUpperCase()}
            </p>
          </div>
        )}

        {totalStock(product.sizes) === 0 && (
          <div className="absolute inset-0 bg-white/50 flex items-center justify-center">
            <span className="text-xs font-semibold uppercase tracking-widest text-gray-500 bg-white px-3 py-1">Sold Out</span>
          </div>
        )}

        {/* Badges — top left */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {product.salePrice && (
            <span className="text-[10px] font-semibold uppercase tracking-wider bg-rose-600 text-white px-2 py-0.5">
              Sale
            </span>
          )}
          {!product.salePrice && totalStock(product.sizes) > 0 && totalStock(product.sizes) <= 2 && (
            <span className="text-[10px] font-semibold uppercase tracking-wider bg-rose-700 text-white px-2 py-0.5">
              Low Stock
            </span>
          )}
          {product.isNew && (
            <span className="text-[10px] font-semibold uppercase tracking-wider bg-blue-600 text-white px-2 py-0.5">
              New
            </span>
          )}
        </div>

        {/* Heart / wishlist button */}
        <button
          onClick={(e) => { e.preventDefault(); toggleWishlist(product.id); }}
          className="absolute top-2 right-2 w-8 h-8 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center shadow-sm hover:bg-white transition"
          aria-label="Add to wishlist"
        >
          <svg className={`w-4 h-4 transition-colors ${liked ? 'fill-rose-600 stroke-rose-600' : 'fill-none stroke-gray-400 hover:stroke-rose-400'}`} viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        </button>
      </div>

      <p className="text-[11px] text-gray-400 uppercase tracking-widest mb-0.5">{product.category} · {product.type}</p>
      <div className="flex items-start justify-between gap-1">
        <h3 className="text-sm font-semibold text-gray-900 leading-snug">{product.name}</h3>
        <div className="text-right shrink-0">
          {product.salePrice ? (
            <>
              <span className="text-sm font-bold text-rose-600">${product.salePrice.toFixed(2)}</span>
              <span className="text-xs text-gray-400 line-through ml-1">${product.price.toFixed(2)}</span>
            </>
          ) : (
            <span className="text-sm font-semibold text-gray-900">${product.price.toFixed(2)}</span>
          )}
        </div>
      </div>
      {product.colors?.length > 0 && (
        <div className="flex gap-1 mt-1.5">
          {product.colors.slice(0, 5).map(c => (
            <span key={c.hex} className="w-3 h-3 rounded-full border border-gray-200" style={{ backgroundColor: c.hex }} title={c.name} />
          ))}
          {product.colors.length > 5 && <span className="text-[10px] text-gray-400">+{product.colors.length - 5}</span>}
        </div>
      )}
    </Link>
  );
}
