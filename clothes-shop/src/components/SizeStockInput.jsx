const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export default function SizeStockInput({ value = {}, onChange }) {
  const toggle = (size) => {
    const next = { ...value };
    if (size in next) delete next[size];
    else next[size] = 0;
    onChange(next);
  };

  const setQty = (size, qty) => {
    onChange({ ...value, [size]: Math.max(0, parseInt(qty) || 0) });
  };

  return (
    <div>
      <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-2">
        Sizes & Stock — tap a size to add it
      </p>
      <div className="grid grid-cols-3 gap-2">
        {ALL_SIZES.map((size) => {
          const included = size in value;
          return (
            <div
              key={size}
              className={`rounded-lg border p-2.5 transition ${
                included ? 'border-rose-400 bg-rose-50' : 'border-gray-200 bg-gray-50'
              }`}
            >
              <button
                type="button"
                onClick={() => toggle(size)}
                className="w-full flex items-center justify-between mb-1.5"
              >
                <span className={`text-sm font-bold ${included ? 'text-rose-700' : 'text-gray-400'}`}>
                  {size}
                </span>
                <span className={`text-xs font-semibold ${included ? 'text-rose-400' : 'text-gray-300'}`}>
                  {included ? '✓' : '+'}
                </span>
              </button>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={included ? value[size] : ''}
                disabled={!included}
                onChange={(e) => setQty(size, e.target.value)}
                onFocus={(e) => e.target.select()}
                placeholder="qty"
                className="w-full text-center text-sm border border-gray-200 rounded-md px-1 py-1 focus:outline-none focus:ring-1 focus:ring-pink-400 disabled:bg-gray-100 disabled:text-gray-300 disabled:cursor-not-allowed"
              />
            </div>
          );
        })}
      </div>
      {Object.keys(value).length > 0 && (
        <p className="text-xs text-gray-400 mt-2">
          Total stock: <span className="font-semibold text-gray-600">{Object.values(value).reduce((a, b) => a + b, 0)}</span>
        </p>
      )}
    </div>
  );
}
