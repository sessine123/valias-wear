import { useState } from 'react';
import { useShop, totalStock } from '../../context/ShopContext';
import MultiImageUpload from '../../components/MultiImageUpload';
import SizeStockInput from '../../components/SizeStockInput';

const INPUT_CLS = 'w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400';

const makeEmptyForm = (cat) => ({
  name: '', category: cat, type: 'Dress', price: '', description: '', images: [], sizes: {},
});

export default function Categories() {
  const { categories, addCategory, updateCategory, deleteCategory, products, addProduct, updateProduct, deleteProduct } = useShop();

  // Category state
  const [newLabel, setNewLabel] = useState('');
  const [catError, setCatError] = useState('');
  const [editCatId, setEditCatId] = useState(null);
  const [editCatLabel, setEditCatLabel] = useState('');
  const [confirmDeleteCat, setConfirmDeleteCat] = useState(null);
  const [expandedCat, setExpandedCat] = useState(null);

  // Product modal state
  const [productModal, setProductModal] = useState(null); // null | 'add' | product object
  const [form, setForm] = useState({});
  const [confirmDeleteProduct, setConfirmDeleteProduct] = useState(null);

  // --- Category handlers ---
  const handleAddCat = async () => {
    if (!newLabel.trim()) return;
    const ok = await addCategory(newLabel);
    if (!ok) { setCatError('A category with that name already exists.'); return; }
    setNewLabel('');
    setCatError('');
  };

  const handleEditCatSave = async (id) => {
    if (!editCatLabel.trim()) return;
    await updateCategory(id, editCatLabel.trim());
    setEditCatId(null);
  };

  const catProducts = (catName) => products.filter((p) => p.category === catName);

  // --- Product handlers ---
  const openAddProduct = (catName) => {
    setForm(makeEmptyForm(catName));
    setProductModal('add');
  };

  const openEditProduct = (product) => {
    setForm({
      name: product.name,
      category: product.category,
      type: product.type,
      price: String(product.price),
      description: product.description,
      images: product.images ?? (product.image ? [product.image] : []),
      sizes: Array.isArray(product.sizes) ? {} : { ...product.sizes },
    });
    setProductModal(product);
  };

  const handleSaveProduct = async () => {
    const data = {
      name: form.name, category: form.category, type: form.type,
      price: parseFloat(form.price), description: form.description,
      images: form.images || [], sizes: form.sizes,
    };
    if (productModal === 'add') await addProduct(data);
    else await updateProduct(productModal.id, data);
    setProductModal(null);
  };

  const isFormValid = form.name?.trim() && form.price && Object.keys(form.sizes || {}).length > 0;

  const f = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-1">Categories</h1>
      <p className="text-gray-500 text-sm mb-8">
        Manage your shop sections. Expand any category to add or edit its products.
      </p>

      {/* Add new category */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
        <h2 className="font-semibold text-sm mb-3">Add New Category</h2>
        <div className="flex gap-3">
          <input
            type="text"
            placeholder="e.g. Dresses, Tops, Accessories, Sale..."
            value={newLabel}
            onChange={(e) => { setNewLabel(e.target.value); setCatError(''); }}
            onKeyDown={(e) => e.key === 'Enter' && handleAddCat()}
            className="flex-1 border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
          />
          <button
            onClick={handleAddCat}
            disabled={!newLabel.trim()}
            className="px-6 py-2.5 bg-rose-700 text-white text-sm font-medium rounded-lg hover:bg-rose-800 transition disabled:opacity-40"
          >
            Add
          </button>
        </div>
        {catError && <p className="text-red-500 text-xs mt-2">{catError}</p>}
      </div>

      {/* Category list */}
      <div className="space-y-3">
        {categories.map((cat) => {
          const catProds = catProducts(cat.name);
          const isExpanded = expandedCat === cat.id;

          return (
            <div key={cat.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              {/* Header row */}
              <div className="flex items-center gap-3 px-5 py-4">
                <button
                  onClick={() => setExpandedCat(isExpanded ? null : cat.id)}
                  className="flex items-center gap-3 flex-1 text-left min-w-0"
                >
                  <svg
                    className={`w-4 h-4 text-gray-400 transition-transform shrink-0 ${isExpanded ? 'rotate-90' : ''}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>

                  {editCatId === cat.id ? (
                    <input
                      autoFocus
                      value={editCatLabel}
                      onChange={(e) => setEditCatLabel(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleEditCatSave(cat.id);
                        if (e.key === 'Escape') setEditCatId(null);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400 w-44"
                    />
                  ) : (
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-gray-900">{cat.label}</span>
                      <span className="font-mono text-xs bg-gray-100 text-gray-400 px-1.5 py-0.5 rounded shrink-0">
                        {cat.name}
                      </span>
                    </div>
                  )}

                  <span className="ml-auto mr-4 text-sm text-gray-400 shrink-0">
                    {catProds.length} product{catProds.length !== 1 ? 's' : ''}
                  </span>
                </button>

                {/* Actions */}
                {editCatId === cat.id ? (
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => handleEditCatSave(cat.id)} className="px-3 py-1.5 text-xs bg-rose-700 text-white rounded-lg hover:bg-rose-800 transition">
                      Save
                    </button>
                    <button onClick={() => setEditCatId(null)} className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg hover:bg-gray-100 transition">
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => { openAddProduct(cat.name); setExpandedCat(cat.id); }}
                      className="px-3 py-1.5 text-xs bg-rose-700 text-white rounded-lg hover:bg-rose-800 transition"
                    >
                      + Add Product
                    </button>
                    <button
                      onClick={() => { setEditCatId(cat.id); setEditCatLabel(cat.label); }}
                      className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg hover:bg-gray-100 transition"
                    >
                      Rename
                    </button>
                    <button
                      onClick={() => setConfirmDeleteCat(cat)}
                      className="px-3 py-1.5 text-xs border border-red-200 text-red-500 rounded-lg hover:bg-red-50 transition"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>

              {/* Expanded products */}
              {isExpanded && (
                <div className="border-t border-gray-100">
                  {catProds.length === 0 ? (
                    <div className="text-center py-10 text-sm text-gray-400">
                      No products here yet.{' '}
                      <button onClick={() => openAddProduct(cat.name)} className="underline text-black hover:text-gray-600">
                        Add the first one
                      </button>
                    </div>
                  ) : (
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 border-b border-gray-100">
                        <tr>
                          <th className="px-5 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                          <th className="px-5 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                          <th className="px-5 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
                          <th className="px-5 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {catProds.map((product) => (
                          <tr key={product.id} className="hover:bg-gray-50">
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-3">
                                <img
                                  src={product.images?.[0] || ''}
                                  alt={product.name}
                                  className="w-9 h-11 object-cover rounded bg-gray-100 shrink-0"
                                />
                                <div>
                                  <p className="font-medium text-gray-900">{product.name}</p>
                                  <p className="text-xs text-gray-400 capitalize">{product.type}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-3 font-medium">${product.price.toFixed(2)}</td>
                            <td className="px-5 py-3">
                              {(() => {
                                const stock = totalStock(product.sizes);
                                return (
                                  <span className={`font-medium ${stock <= 5 ? 'text-red-500' : stock <= 15 ? 'text-orange-500' : 'text-gray-700'}`}>
                                    {stock}
                                  </span>
                                );
                              })()}
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex gap-2">
                                <button
                                  onClick={() => openEditProduct(product)}
                                  className="px-3 py-1 text-xs border border-gray-200 rounded-lg hover:bg-gray-100 transition"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => setConfirmDeleteProduct(product)}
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
                  )}
                </div>
              )}
            </div>
          );
        })}

        {categories.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-200 text-center py-12 text-gray-400 text-sm">
            No categories yet. Add one above.
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {productModal !== null && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold mb-1">
              {productModal === 'add' ? 'Add Product' : 'Edit Product'}
            </h2>
            {productModal === 'add' && (
              <p className="text-sm text-gray-400 mb-4">
                Adding to:{' '}
                <span className="font-semibold text-gray-800">
                  {categories.find((c) => c.name === form.category)?.label || form.category}
                </span>
              </p>
            )}
            <div className="space-y-3">
              <input className={INPUT_CLS} placeholder="Product name *" value={form.name || ''} onChange={f('name')} />
              <div className="grid grid-cols-2 gap-3">
                {productModal !== 'add' && (
                  <select className={INPUT_CLS} value={form.category || ''} onChange={f('category')}>
                    {categories.map((c) => <option key={c.id} value={c.name}>{c.label}</option>)}
                  </select>
                )}
                <input
                  className={`${INPUT_CLS} ${productModal === 'add' ? 'col-span-2' : ''}`}
                  placeholder="Type (e.g. t-shirt, dress)"
                  value={form.type || ''}
                  onChange={f('type')}
                />
              </div>
              <input className={INPUT_CLS} placeholder="Price ($) *" type="number" min="0" step="0.01" value={form.price || ''} onChange={f('price')} />
              <SizeStockInput value={form.sizes || {}} onChange={(v) => setForm({ ...form, sizes: v })} />
              <MultiImageUpload value={form.images || []} onChange={(v) => setForm({ ...form, images: v })} />
              <textarea
                className={`${INPUT_CLS} resize-none`}
                rows={3}
                placeholder="Description"
                value={form.description || ''}
                onChange={f('description')}
              />
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setProductModal(null)} className="flex-1 py-2.5 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition">
                Cancel
              </button>
              <button
                onClick={handleSaveProduct}
                disabled={!isFormValid}
                className="flex-1 py-2.5 bg-rose-700 text-white rounded-lg text-sm font-medium disabled:opacity-40 hover:bg-rose-800 transition"
              >
                {productModal === 'add' ? 'Add Product' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Product Confirm */}
      {confirmDeleteProduct && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full">
            <h3 className="font-bold text-lg mb-2">Delete Product?</h3>
            <p className="text-sm text-gray-600 mb-4">
              <span className="font-medium">{confirmDeleteProduct.name}</span> will be permanently removed.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDeleteProduct(null)} className="flex-1 py-2.5 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition">Cancel</button>
              <button
                onClick={() => { deleteProduct(confirmDeleteProduct.id); setConfirmDeleteProduct(null); }}
                className="flex-1 py-2.5 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Category Confirm */}
      {confirmDeleteCat && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full">
            <h3 className="font-bold text-lg mb-2">Delete "{confirmDeleteCat.label}"?</h3>
            {catProducts(confirmDeleteCat.name).length > 0 ? (
              <p className="text-sm text-orange-600 mb-4">
                Warning: <strong>{catProducts(confirmDeleteCat.name).length} product(s)</strong> in this category
                won't appear in any section filter until reassigned.
              </p>
            ) : (
              <p className="text-sm text-gray-600 mb-4">This category has no products and will be removed.</p>
            )}
            <div className="flex gap-3">
              <button onClick={() => setConfirmDeleteCat(null)} className="flex-1 py-2.5 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition">Cancel</button>
              <button
                onClick={() => { deleteCategory(confirmDeleteCat.id); setConfirmDeleteCat(null); }}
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
