import { useState, useRef } from 'react';
import { useShop } from '../../context/ShopContext';
import { supabase } from '../../lib/supabase';
import MultiImageUpload from '../../components/MultiImageUpload';
import SizeStockInput from '../../components/SizeStockInput';
import { totalStock } from '../../context/ShopContext';

async function uploadColorImage(file) {
  const ext = file.name.split('.').pop();
  const path = `colors/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const { data, error } = await supabase.storage.from('product-images').upload(path, file, { contentType: file.type });
  if (error) throw error;
  const { data: urlData } = supabase.storage.from('product-images').getPublicUrl(data.path);
  return urlData.publicUrl;
}

const INPUT_CLS = 'w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400';
const makeEmptyForm = (firstCat = '') => ({ name: '', category: firstCat, type: 'Dress', price: '', salePrice: '', material: '', colors: [], description: '', images: [], sizes: {} });

const PRESET_COLORS = [
  { name: 'Black', hex: '#1a1a1a' }, { name: 'White', hex: '#f5f5f5' },
  { name: 'Red', hex: '#ef4444' }, { name: 'Rose', hex: '#f43f5e' },
  { name: 'Pink', hex: '#ec4899' }, { name: 'Navy', hex: '#1e3a5f' },
  { name: 'Blue', hex: '#3b82f6' }, { name: 'Green', hex: '#22c55e' },
  { name: 'Beige', hex: '#d4b896' }, { name: 'Brown', hex: '#92400e' },
  { name: 'Yellow', hex: '#eab308' }, { name: 'Purple', hex: '#a855f7' },
];

function sumColorSizes(colors) {
  const totals = {};
  colors.forEach(c => {
    Object.entries(c.sizes || {}).forEach(([sz, qty]) => {
      totals[sz] = (totals[sz] || 0) + qty;
    });
  });
  return totals;
}

const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

function compressImage(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const max = 800;
        let { width, height } = img;
        if (width > height) { if (width > max) { height = Math.round(height * max / width); width = max; } }
        else { if (height > max) { width = Math.round(width * max / height); height = max; } }
        const canvas = document.createElement('canvas');
        canvas.width = width; canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function ColorImageCell({ image, onImage }) {
  const ref = useRef(null);
  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    onImage(await compressImage(file));
    e.target.value = '';
  };
  return (
    <div className="relative w-8 h-10 cursor-pointer" onClick={() => ref.current?.click()}>
      {image
        ? <img src={image} alt="" className="w-full h-full object-cover rounded border border-gray-200" />
        : <div className="w-full h-full border-2 border-dashed border-gray-200 rounded flex items-center justify-center text-gray-300 hover:border-rose-400 hover:text-rose-400 transition">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </div>
      }
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={handleFile} />
    </div>
  );
}

// Unified color+size stock component — compact table layout
function ColorSizeStock({ colors, sizes, onChange }) {
  const [customName, setCustomName] = useState('');
  const [customHex, setCustomHex] = useState('#e11d48');

  const setCell = (colorHex, size, val) => {
    const qty = Math.max(0, parseInt(val) || 0);
    const updated = colors.map(c =>
      c.hex === colorHex ? { ...c, sizes: { ...c.sizes, [size]: qty } } : c
    );
    onChange(updated, sumColorSizes(updated));
  };

  const setColorImage = (colorHex, image) => {
    const updated = colors.map(c => c.hex === colorHex ? { ...c, image } : c);
    onChange(updated, sumColorSizes(updated));
  };

  const addColor = (color) => {
    if (colors.find(c => c.hex === color.hex)) return;
    const updated = [...colors, { ...color, sizes: {} }];
    onChange(updated, sumColorSizes(updated));
    setCustomName('');
  };

  const removeColor = (hex) => {
    const updated = colors.filter(c => c.hex !== hex);
    onChange(updated, updated.length === 0 ? sizes : sumColorSizes(updated));
  };

  return (
    <div className="space-y-3">
      {/* No colors: regular size stock */}
      {colors.length === 0 && (
        <SizeStockInput value={sizes} onChange={(s) => onChange([], s)} />
      )}

      {/* Compact table: colors × sizes */}
      {colors.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr>
                <th className="text-left pr-2 pb-1.5 text-gray-500 font-medium w-20">Color</th>
                <th className="text-center pb-1.5 text-gray-500 font-medium w-10">Img</th>
                {ALL_SIZES.map(s => (
                  <th key={s} className="text-center pb-1.5 text-gray-500 font-medium w-10">{s}</th>
                ))}
                <th className="w-6" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {colors.map(color => (
                <tr key={color.hex}>
                  <td className="pr-2 py-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full border border-gray-200 shrink-0" style={{ backgroundColor: color.hex }} />
                      <span className="text-gray-700 font-medium truncate max-w-[52px]">{color.name}</span>
                    </div>
                  </td>
                  <td className="text-center py-1.5 px-0.5">
                    <ColorImageCell
                      image={color.image}
                      onImage={(img) => setColorImage(color.hex, img)}
                    />
                  </td>
                  {ALL_SIZES.map(size => (
                    <td key={size} className="text-center py-1.5 px-0.5">
                      <input
                        type="number"
                        min="0"
                        value={color.sizes?.[size] ?? ''}
                        onChange={e => setCell(color.hex, size, e.target.value)}
                        placeholder="—"
                        className="w-9 text-center text-xs border border-gray-200 rounded py-1 focus:outline-none focus:ring-1 focus:ring-pink-400 bg-white"
                      />
                    </td>
                  ))}
                  <td className="pl-1">
                    <button type="button" onClick={() => removeColor(color.hex)}
                      className="text-gray-300 hover:text-red-400 transition">✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-gray-400 mt-1">
            Total: {colors.reduce((sum, c) => sum + Object.values(c.sizes || {}).reduce((a, b) => a + b, 0), 0)} units
          </p>
        </div>
      )}

      {/* Color adder */}
      <div className="border border-dashed border-gray-200 rounded-lg p-3 space-y-2">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          {colors.length === 0 ? 'Add colors (optional)' : 'Add color'}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_COLORS.filter(p => !colors.find(c => c.hex === p.hex)).map(color => (
            <button key={color.hex} type="button" onClick={() => addColor(color)} title={color.name}
              className="w-6 h-6 rounded-full border-2 border-transparent hover:border-gray-400 hover:scale-110 transition"
              style={{ backgroundColor: color.hex }} />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input type="color" value={customHex} onChange={e => setCustomHex(e.target.value)}
            className="w-7 h-7 rounded-full border border-gray-200 cursor-pointer p-0.5 bg-white" />
          <input type="text" placeholder="Custom color name" value={customName}
            onChange={e => setCustomName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addColor({ name: customName.trim() || 'Custom', hex: customHex }))}
            className="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400" />
          <button type="button"
            onClick={() => addColor({ name: customName.trim() || 'Custom', hex: customHex })}
            className="px-3 py-1.5 bg-rose-700 text-white text-sm rounded-lg hover:bg-rose-800 transition">
            Add
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Products() {
  const { products, addProduct, updateProduct, deleteProduct, categories } = useShop();
  const [modal, setModal] = useState(null); // null | 'add' | product object
  const [form, setForm] = useState(() => makeEmptyForm(categories[0]?.name ?? ''));
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.includes(search.toLowerCase()) ||
      p.type.includes(search.toLowerCase())
  );

  const openAdd = () => {
    setForm(makeEmptyForm(categories[0]?.name ?? ''));
    setModal('add');
  };

  const openEdit = (product) => {
    setForm({
      name: product.name,
      category: product.category,
      type: product.type,
      price: String(product.price),
      salePrice: product.salePrice ? String(product.salePrice) : '',
      material: product.material || '',
      colors: product.colors || [],
      description: product.description,
      images: product.images ?? (product.image ? [product.image] : []),
      sizes: Array.isArray(product.sizes) ? {} : { ...product.sizes },
    });
    setModal(product);
  };

  const handleSave = () => {
    const data = {
      name: form.name,
      category: form.category,
      type: form.type,
      price: parseFloat(form.price),
      salePrice: form.salePrice ? parseFloat(form.salePrice) : null,
      material: form.material.trim() || null,
      colors: form.colors,
      description: form.description,
      images: form.images || [],
      sizes: form.sizes,
    };
    if (modal === 'add') {
      addProduct(data);
    } else {
      updateProduct(modal.id, data);
    }
    setModal(null);
  };

  const hasStock = form.colors.length > 0
    ? form.colors.every(c => Object.keys(c.sizes || {}).length > 0)
    : Object.keys(form.sizes).length > 0;
  const isFormValid = form.name.trim() && form.price && hasStock;

  return (
    <div className="p-4 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Products</h1>
        <button
          onClick={openAdd}
          className="px-4 py-2 bg-rose-700 text-white text-sm font-medium rounded-lg hover:bg-rose-800 transition"
        >
          + Add Product
        </button>
      </div>

      <div className="mb-5">
        <input
          type="text"
          placeholder="Search by name, category, or type..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-gray-200 rounded-lg px-4 py-2 text-sm w-72 focus:outline-none focus:ring-2 focus:ring-pink-400"
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Product</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Category</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Price</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Stock</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Featured</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">New</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((product) => (
              <tr key={product.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={product.images?.[0] || ''}
                      alt={product.name}
                      className="w-10 h-12 object-cover rounded bg-gray-100 shrink-0"
                    />
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="text-xs text-gray-400 capitalize">{product.type}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 capitalize text-gray-600">{product.category}</td>
                <td className="px-4 py-3 font-medium">${product.price.toFixed(2)}</td>
                <td className="px-4 py-3">
                  <div className="space-y-0.5">
                    {Object.entries(product.sizes || {}).map(([size, qty]) => (
                      <div key={size} className="flex items-center gap-1.5 text-xs">
                        <span className="font-semibold text-gray-500 w-7">{size}</span>
                        <span className={qty === 0 ? 'text-red-400' : qty <= 3 ? 'text-orange-500' : 'text-gray-700'}>
                          {qty === 0 ? 'out' : qty}
                        </span>
                      </div>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => updateProduct(product.id, { featured: !product.featured })}
                    title={product.featured ? 'Remove from featured' : 'Add to featured'}
                    className={`text-xl transition hover:scale-110 ${product.featured ? 'text-yellow-400' : 'text-gray-300 hover:text-yellow-300'}`}
                  >
                    ★
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => updateProduct(product.id, { isNew: !product.isNew })}
                    title={product.isNew ? 'Remove New badge' : 'Mark as New Arrival'}
                    className={`text-xs font-bold px-2 py-1 rounded transition ${product.isNew ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400 hover:bg-blue-100 hover:text-blue-600'}`}
                  >
                    NEW
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button
                      onClick={() => openEdit(product)}
                      className="px-3 py-1 text-xs border border-gray-200 rounded-lg hover:bg-gray-100 transition"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setConfirmDelete(product)}
                      className="px-3 py-1 text-xs border border-red-200 text-red-500 rounded-lg hover:bg-red-50 transition"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p className="text-center text-gray-400 py-10">No products found.</p>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modal !== null && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold">{modal === 'add' ? 'Add New Product' : 'Edit Product'}</h2>
              <button onClick={() => setModal(null)} className="text-gray-400 hover:text-gray-700 transition">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-3">
              <input
                className={INPUT_CLS}
                placeholder="Product name *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  className={INPUT_CLS}
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>{cat.label}</option>
                  ))}
                  {categories.length === 0 && (
                    <option value="">No categories — add one first</option>
                  )}
                </select>
                <input
                  className={INPUT_CLS}
                  placeholder="Type (e.g. t-shirt)"
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <input
                    className={INPUT_CLS}
                    placeholder="Price ($) *"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                  />
                </div>
                <div>
                  <input
                    className={INPUT_CLS}
                    placeholder="Sale price ($) — optional"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.salePrice}
                    onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
                  />
                </div>
              </div>
              <input
                className={INPUT_CLS}
                placeholder="Material (e.g. 100% Cotton, Satin blend)"
                value={form.material}
                onChange={(e) => setForm({ ...form, material: e.target.value })}
              />
              <ColorSizeStock
                colors={form.colors}
                sizes={form.sizes}
                onChange={(colors, sizes) => setForm({ ...form, colors, sizes })}
              />
              <MultiImageUpload value={form.images || []} onChange={(v) => setForm({ ...form, images: v })} />
              <textarea
                className={`${INPUT_CLS} resize-none`}
                rows={3}
                placeholder="Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setModal(null)}
                className="flex-1 py-2.5 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!isFormValid}
                className="flex-1 py-2.5 bg-rose-700 text-white rounded-lg text-sm font-medium disabled:opacity-40 hover:bg-rose-800 transition"
              >
                {modal === 'add' ? 'Add Product' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full">
            <h3 className="font-bold text-lg mb-2">Delete Product?</h3>
            <p className="text-gray-600 text-sm mb-1">
              <span className="font-medium">{confirmDelete.name}</span> will be permanently removed.
            </p>
            <p className="text-gray-400 text-xs mb-6">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDelete(null)}
                className="flex-1 py-2.5 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => { deleteProduct(confirmDelete.id); setConfirmDelete(null); }}
                className="flex-1 py-2.5 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
