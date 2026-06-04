import { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useShop, totalStock } from '../context/ShopContext';
import ProductCard from '../components/ProductCard';

const DISPLAY_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2X'];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name_asc', label: 'Name: A–Z' },
];

function FilterSection({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-gray-200 py-3">
      <button onClick={() => setOpen(!open)} className="flex items-center justify-between w-full text-sm font-semibold text-gray-800">
        <span>{title}</span>
        <svg className={`w-4 h-4 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}

function FilterPanel({ categories, category, setCategory, selectedSizes, toggleSize, maxPrice, setMaxPrice }) {
  return (
    <>
      <div className="border-b border-gray-200 pb-4 mb-0">
        <p className="text-sm font-semibold text-gray-800 mb-3">Size</p>
        <div className="flex flex-wrap gap-1.5">
          {DISPLAY_SIZES.map(s => (
            <button
              key={s}
              onClick={() => toggleSize(s)}
              className={`px-3 py-1.5 text-xs font-medium border transition ${
                selectedSizes.includes(s) ? 'border-rose-700 bg-rose-700 text-white' : 'border-gray-300 text-gray-600 bg-white hover:border-rose-400'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <FilterSection title="Category">
        <div className="space-y-1.5">
          <button onClick={() => setCategory('all')} className={`block w-full text-left text-sm py-1 transition ${category === 'all' ? 'font-semibold text-black' : 'text-gray-500 hover:text-black'}`}>All</button>
          {categories.map(cat => (
            <button key={cat.id} onClick={() => setCategory(cat.name)} className={`block w-full text-left text-sm py-1 transition ${category === cat.name ? 'font-semibold text-black' : 'text-gray-500 hover:text-black'}`}>
              {cat.label}
            </button>
          ))}
        </div>
      </FilterSection>

      <FilterSection title="Price Range">
        <div>
          <input type="range" min={10} max={500} value={maxPrice} onChange={e => setMaxPrice(Number(e.target.value))} className="w-full accent-rose-600" />
          <div className="flex justify-between text-xs text-gray-400 mt-1"><span>$10</span><span className="text-gray-700 font-medium">${maxPrice}</span></div>
        </div>
      </FilterSection>
    </>
  );
}

export default function Shop() {
  const { products, categories } = useShop();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [maxPrice, setMaxPrice] = useState(500);
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [sort, setSort] = useState('newest');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const category = searchParams.get('category') || 'all';
  const activeLabel = category === 'all' ? 'Products' : (categories.find(c => c.name === category)?.label ?? category);

  const setCategory = (cat) => {
    const p = new URLSearchParams(searchParams);
    if (cat === 'all') p.delete('category'); else p.set('category', cat);
    setSearchParams(p);
    setMobileFiltersOpen(false);
  };

  const toggleSize = (s) => setSelectedSizes(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);

  const types = [...new Set(products.map(p => p.type))].filter(Boolean);
  const [activeType, setActiveType] = useState('');

  const filtered = useMemo(() => {
    let list = products.filter(p => {
      const matchCat = category === 'all' || p.category === category;
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
      const matchPrice = p.price <= maxPrice;
      const matchSize = selectedSizes.length === 0 || selectedSizes.some(s => (p.sizes[s] ?? 0) > 0 || (s === '2X' && (p.sizes['XXL'] ?? 0) > 0));
      const matchType = !activeType || p.type === activeType;
      return matchCat && matchSearch && matchPrice && matchSize && matchType;
    });

    if (sort === 'price_asc') list = [...list].sort((a, b) => a.price - b.price);
    else if (sort === 'price_desc') list = [...list].sort((a, b) => b.price - a.price);
    else if (sort === 'name_asc') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    else list = [...list].sort((a, b) => b.id - a.id);

    // Always push out-of-stock to the end
    list = [
      ...list.filter(p => totalStock(p.sizes) > 0),
      ...list.filter(p => totalStock(p.sizes) === 0),
    ];

    return list;
  }, [products, category, search, maxPrice, selectedSizes, activeType, sort]);

  const hasActiveFilters = activeType || selectedSizes.length > 0 || search || maxPrice < 500;
  const clearFilters = () => { setActiveType(''); setSelectedSizes([]); setSearch(''); setMaxPrice(500); };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Breadcrumb */}
      <p className="text-xs text-gray-400 uppercase tracking-widest mb-4">
        <Link to="/" className="hover:text-black transition">Home</Link>
        {' / '}
        <span className="text-gray-700 font-medium">{activeLabel}</span>
      </p>

      <h1 className="font-display text-4xl md:text-6xl tracking-wide mb-6">PRODUCTS</h1>

      <div className="flex gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-52 shrink-0">
          <p className="text-xs font-bold uppercase tracking-widest mb-3 text-gray-800">Filters</p>
          <FilterPanel
            categories={categories} category={category} setCategory={setCategory}
            selectedSizes={selectedSizes} toggleSize={toggleSize}
            maxPrice={maxPrice} setMaxPrice={setMaxPrice}
          />
        </aside>

        {/* Main */}
        <div className="flex-1 min-w-0">
          {/* Search + sort row */}
          <div className="flex gap-2 mb-4">
            <div className="relative flex-1">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-white border-0 rounded-none pl-9 pr-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400"
              />
            </div>

            {/* Mobile filter button */}
            <button
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden flex items-center gap-2 px-4 py-3 bg-white border-0 text-sm font-medium text-gray-700 hover:text-black transition"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
              </svg>
              Filters
              {hasActiveFilters && <span className="w-2 h-2 rounded-full bg-rose-600" />}
            </button>

            {/* Sort dropdown */}
            <select
              value={sort}
              onChange={e => setSort(e.target.value)}
              className="bg-white border-0 text-sm text-gray-700 py-3 px-3 focus:outline-none focus:ring-1 focus:ring-gray-400 cursor-pointer"
            >
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          {/* Type pills */}
          {types.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {types.map(t => (
                <button
                  key={t}
                  onClick={() => setActiveType(activeType === t ? '' : t)}
                  className={`px-4 py-1.5 text-xs font-semibold uppercase tracking-wider border transition ${
                    activeType === t ? 'bg-rose-700 text-white border-rose-700' : 'bg-white text-gray-600 border-gray-200 hover:border-rose-400'
                  }`}
                >
                  {t}
                </button>
              ))}
              {hasActiveFilters && (
                <button onClick={clearFilters} className="px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-red-500 border border-red-200 hover:bg-red-50 transition">
                  Clear all
                </button>
              )}
            </div>
          )}

          <p className="text-xs text-gray-400 mb-5">{filtered.length} item{filtered.length !== 1 ? 's' : ''}</p>

          {filtered.length === 0 ? (
            <div className="text-center py-24">
              <p className="font-display text-5xl text-gray-200 mb-3">NO RESULTS</p>
              <p className="text-sm text-gray-400">Try different filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 gap-y-8">
              {filtered.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileFiltersOpen(false)} />
          <div className="absolute right-0 top-0 bottom-0 w-72 bg-white shadow-xl flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
              <p className="font-bold text-sm uppercase tracking-widest">Filters</p>
              <button onClick={() => setMobileFiltersOpen(false)}>
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <FilterPanel
                categories={categories} category={category} setCategory={setCategory}
                selectedSizes={selectedSizes} toggleSize={toggleSize}
                availability={availability} setAvailability={setAvailability}
                maxPrice={maxPrice} setMaxPrice={setMaxPrice}
              />
            </div>
            <div className="p-4 border-t border-gray-200 flex gap-3">
              <button onClick={clearFilters} className="flex-1 py-2.5 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 transition">Clear</button>
              <button onClick={() => setMobileFiltersOpen(false)} className="flex-1 py-2.5 bg-rose-700 text-white rounded-lg text-sm font-medium hover:bg-rose-800 transition">Apply</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
