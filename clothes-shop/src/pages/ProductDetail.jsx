import { useState } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { useShop, totalStock } from '../context/ShopContext';
import ProductCard from '../components/ProductCard';

const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

const SIZE_GUIDE = [
  { size: 'XS', chest: '31–32"', waist: '24–25"', hips: '34–35"' },
  { size: 'S',  chest: '33–34"', waist: '26–27"', hips: '36–37"' },
  { size: 'M',  chest: '35–36"', waist: '28–29"', hips: '38–39"' },
  { size: 'L',  chest: '37–39"', waist: '30–32"', hips: '40–42"' },
  { size: 'XL', chest: '40–42"', waist: '33–35"', hips: '43–45"' },
  { size: 'XXL',chest: '43–45"', waist: '36–38"', hips: '46–48"' },
];

export default function ProductDetail() {
  const { id } = useParams();
  const { products, addToCart, currentUser, storeInfo } = useShop();
  const navigate = useNavigate();
  const location = useLocation();
  const product = products.find(p => p.id === Number(id));
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [selectedImg, setSelectedImg] = useState(0);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const baseImages = product?.images?.length ? product.images : (product?.image ? [product.image] : []);
  const selectedColorObj = product.colors?.find(c => c.name === selectedColor);
  const images = selectedColorObj?.image ? [selectedColorObj.image, ...baseImages] : baseImages;

  if (!product) return (
    <div className="max-w-4xl mx-auto px-4 py-24 text-center">
      <p className="text-gray-400">Product not found.</p>
      <Link to="/shop" className="underline text-sm mt-4 block">← Back to shop</Link>
    </div>
  );

  // If product has colors, sizes come from the selected color
  const hasColors = product.colors?.length > 0;
  const activeSizes = hasColors && selectedColor
    ? (product.colors.find(c => c.name === selectedColor)?.sizes ?? {})
    : product.sizes;
  const maxQty = selectedSize ? (activeSizes[selectedSize] ?? 0) : 0;

  const handleAdd = () => {
    if (!selectedSize) return;
    if (hasColors && !selectedColor) return;
    if (!currentUser) { navigate('/signin', { state: { from: location.pathname } }); return; }
    addToCart(product, selectedSize, qty, selectedColor || null);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const displayPrice = product.salePrice || product.price;
  const whatsappMsg = encodeURIComponent(`Hi, I'd like to order:\n${product.name}${selectedColor ? `\nColor: ${selectedColor}` : ''}\nSize: ${selectedSize || '(please select size)'}\nQty: ${qty}\nPrice: $${(displayPrice * qty).toFixed(2)}`);
  const whatsappUrl = `https://wa.me/${storeInfo.whatsappNumber || '96171991366'}?text=${whatsappMsg}`;

  const related = products
    .filter(p => p.id !== product.id && p.category === product.category && totalStock(p.sizes) > 0)
    .slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Breadcrumb */}
      <p className="text-xs text-gray-400 uppercase tracking-widest mb-6">
        <Link to="/" className="hover:text-black">Home</Link> /{' '}
        <Link to="/shop" className="hover:text-black">Products</Link> /{' '}
        <span className="text-gray-700">{product.name}</span>
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Left: main image + thumbnails below */}
        <div>
          <div className="aspect-[3/4] bg-white overflow-hidden rounded-sm">
            {images[selectedImg] ? (
              <img src={images[selectedImg]} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-pink-100 to-rose-200 flex items-center justify-center p-4">
                <p className="font-display text-2xl text-rose-400 text-center tracking-widest">{product.name.toUpperCase()}</p>
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImg(i)}
                  className={`w-16 aspect-square bg-white overflow-hidden rounded-sm shrink-0 border-2 transition ${i === selectedImg ? 'border-rose-700' : 'border-transparent hover:border-rose-300'}`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info card */}
        <div className="bg-white rounded-sm p-6 md:sticky md:top-20">
          <p className="text-xs text-gray-400 uppercase tracking-widest mb-2">{product.category} · {product.type}</p>
          <h1 className="font-display text-3xl tracking-wide mb-2">{product.name.toUpperCase()}</h1>

          {/* Price */}
          {product.salePrice ? (
            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-2xl font-bold text-rose-600">${product.salePrice.toFixed(2)}</span>
              <span className="text-lg text-gray-400 line-through">${product.price.toFixed(2)}</span>
              <span className="text-xs font-bold bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full">
                -{Math.round((1 - product.salePrice / product.price) * 100)}% OFF
              </span>
            </div>
          ) : (
            <p className="text-2xl font-semibold mb-1">${product.price.toFixed(2)}</p>
          )}
          <p className="text-xs text-gray-400 mb-5">MRP incl. of all taxes</p>

          <p className="text-sm text-gray-600 leading-relaxed mb-4">{product.description}</p>

          {/* Material */}
          {product.material && (
            <p className="text-xs text-gray-400 mb-5">
              <span className="font-semibold text-gray-600">Material:</span> {product.material}
            </p>
          )}

          {/* Colors */}
          {hasColors && (
            <div className="mb-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold uppercase tracking-wider">Color</p>
                {selectedColor
                  ? <p className="text-xs text-gray-600 font-medium">{selectedColor}</p>
                  : <p className="text-xs text-orange-500">Select a color</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                {product.colors.map(c => {
                  const colorStock = Object.values(c.sizes || {}).reduce((a, b) => a + b, 0);
                  return (
                    <button
                      key={c.hex}
                      onClick={() => { setSelectedColor(c.name); setSelectedSize(''); setSelectedImg(0); }}
                      title={`${c.name} — ${colorStock > 0 ? `${colorStock} left` : 'Out of stock'}`}
                      disabled={colorStock === 0}
                      className={`relative w-9 h-9 rounded-full border-2 transition hover:scale-110 ${
                        colorStock === 0 ? 'opacity-30 cursor-not-allowed' :
                        selectedColor === c.name ? 'border-rose-600 scale-110 ring-2 ring-rose-200' : 'border-gray-200'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Size */}
          <div className="mb-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold uppercase tracking-wider">Size</p>
              <div className="flex items-center gap-3">
                {selectedSize && (
                  <p className={`text-xs ${
                    (product.sizes[selectedSize] ?? 0) > 5 ? 'text-green-600'
                    : (product.sizes[selectedSize] ?? 0) > 0 ? 'text-orange-500'
                    : 'text-red-500'
                  }`}>
                    {(product.sizes[selectedSize] ?? 0) > 5 ? 'In Stock'
                     : (product.sizes[selectedSize] ?? 0) > 0 ? `Only ${product.sizes[selectedSize]} left`
                     : 'Out of Stock'}
                  </p>
                )}
                <button onClick={() => setShowSizeGuide(true)} className="text-xs text-rose-700 underline hover:text-rose-900">
                  Size Guide
                </button>
              </div>
            </div>
            {hasColors && !selectedColor ? (
              <p className="text-xs text-orange-500">Select a color first to see available sizes</p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {(hasColors ? ALL_SIZES : Object.keys(activeSizes)).map(size => {
                    const qty = activeSizes[size] ?? 0;
                    const available = qty > 0;
                    return (
                      <button
                        key={size}
                        onClick={() => { if (available) { setSelectedSize(size); setQty(1); } }}
                        disabled={!available}
                        className={`w-12 h-12 text-sm font-medium border transition ${
                          selectedSize === size
                            ? 'border-rose-700 bg-rose-700 text-white'
                            : !available
                            ? 'border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed line-through'
                            : 'border-gray-200 bg-white text-gray-700 hover:border-rose-400'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
                {!selectedSize && <p className="text-xs text-gray-400 mt-2">Select a size to continue</p>}
              </>
            )}
          </div>

          {/* Quantity */}
          {selectedSize && maxQty > 0 && (
            <div className="mb-5">
              <p className="text-sm font-semibold uppercase tracking-wider mb-3">Quantity</p>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setQty(q => Math.max(1, q - 1))}
                  className="w-9 h-9 border border-gray-200 flex items-center justify-center text-lg hover:bg-gray-50 transition"
                >−</button>
                <span className="w-8 text-center text-sm font-medium">{qty}</span>
                <button
                  onClick={() => setQty(q => Math.min(maxQty, q + 1))}
                  disabled={qty >= maxQty}
                  className="w-9 h-9 border border-gray-200 flex items-center justify-center text-lg hover:bg-gray-50 transition disabled:opacity-30 disabled:cursor-not-allowed"
                >+</button>
                <span className="text-xs text-gray-400">({maxQty} available)</span>
              </div>
            </div>
          )}

          {/* Add button */}
          <button
            onClick={handleAdd}
            disabled={!selectedSize || maxQty === 0 || (hasColors && !selectedColor)}
            className={`w-full py-4 text-sm font-bold uppercase tracking-widest transition mb-3 ${
              added ? 'bg-green-600 text-white'
              : selectedSize && maxQty > 0 ? 'bg-rose-700 text-white hover:bg-rose-800'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {added ? '✓ Added to Bag'
              : hasColors && !selectedColor ? 'Select a Color'
              : !selectedSize ? 'Select a Size'
              : maxQty === 0 ? 'Out of Stock'
              : 'Add to Bag'}
          </button>

          {/* WhatsApp order */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-4 text-sm font-bold uppercase tracking-widest border border-green-500 text-green-600 bg-white hover:bg-green-50 transition flex items-center justify-center gap-2 mb-3"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
              <path d="M12 0C5.373 0 0 5.373 0 12c0 2.096.537 4.065 1.482 5.779L.054 23.25a.75.75 0 00.916.916l5.47-1.428A11.944 11.944 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.9 0-3.68-.497-5.22-1.365l-.374-.218-3.879 1.013 1.013-3.879-.218-.374A9.944 9.944 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/>
            </svg>
            Order on WhatsApp
          </a>

          <button
            onClick={() => navigate('/cart')}
            className="w-full py-4 text-sm font-bold uppercase tracking-widest border border-rose-700 text-rose-700 bg-white hover:bg-pink-50 transition"
          >
            View Bag
          </button>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-3xl tracking-wide mb-6">YOU MAY ALSO LIKE</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 gap-y-8">
            {related.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* Size Guide Modal */}
      {showSizeGuide && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-lg">Size Guide</h3>
              <button onClick={() => setShowSizeGuide(false)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p className="text-xs text-gray-400 mb-4">All measurements are in inches. For the best fit, measure yourself and compare to the chart below.</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="py-2 text-left font-semibold text-gray-700">Size</th>
                    <th className="py-2 text-left font-semibold text-gray-700">Chest</th>
                    <th className="py-2 text-left font-semibold text-gray-700">Waist</th>
                    <th className="py-2 text-left font-semibold text-gray-700">Hips</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {SIZE_GUIDE.map(row => (
                    <tr key={row.size} className={selectedSize === row.size ? 'bg-rose-50' : ''}>
                      <td className="py-2.5 font-semibold text-gray-900">{row.size}</td>
                      <td className="py-2.5 text-gray-600">{row.chest}</td>
                      <td className="py-2.5 text-gray-600">{row.waist}</td>
                      <td className="py-2.5 text-gray-600">{row.hips}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-gray-400 mt-4">If you're between sizes, we recommend sizing up.</p>
          </div>
        </div>
      )}
    </div>
  );
}
