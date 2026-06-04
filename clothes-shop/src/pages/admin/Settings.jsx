import { useState } from 'react';
import { useShop } from '../../context/ShopContext';

export default function Settings() {
  const { storeInfo, updateStoreInfo } = useShop();
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState('');

  const handleChange = (field) => (e) => {
    updateStoreInfo({ [field]: e.target.value });
  };

  const handleUseMyLocation = () => {
    setLocError('');
    if (!navigator.geolocation) {
      setLocError('Your browser does not support location access.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        updateStoreInfo({
          mapsUrl: `https://www.google.com/maps?q=${coords.latitude},${coords.longitude}`,
        });
        setLocating(false);
      },
      () => {
        setLocError('Could not get location. Please allow location access and try again.');
        setLocating(false);
      }
    );
  };

  return (
    <div className="p-4 md:p-6 max-w-xl">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-bold text-gray-900">Store Settings</h1>
        <span className="text-xs text-green-600 font-medium">● Live — changes apply instantly</span>
      </div>
      <p className="text-sm text-gray-500 mb-8">Changes show on the home page and footer in real time.</p>

      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4 mb-4">
        <h2 className="text-sm font-bold uppercase tracking-widest text-gray-700">Contact</h2>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp Number</label>
          <input
            type="text"
            value={storeInfo.whatsappNumber || ''}
            onChange={handleChange('whatsappNumber')}
            placeholder="e.g. 96171991366"
            className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
          />
          <p className="text-xs text-gray-400 mt-1">Include country code, no spaces or dashes (e.g. 96171991366).</p>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4 mb-4">
        <h2 className="text-sm font-bold uppercase tracking-widest text-gray-700">Social Media</h2>
        {[
          { field: 'instagram', label: 'Instagram URL', placeholder: 'https://instagram.com/valiaswear' },
          { field: 'facebook',  label: 'Facebook URL',  placeholder: 'https://facebook.com/valiaswear' },
          { field: 'tiktok',    label: 'TikTok URL',    placeholder: 'https://tiktok.com/@valiaswear' },
        ].map(({ field, label, placeholder }) => (
          <div key={field}>
            <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
            <input
              type="url"
              value={storeInfo[field] || ''}
              onChange={handleChange(field)}
              placeholder={placeholder}
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
          </div>
        ))}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-widest text-gray-700">Location</h2>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Location Text</label>
          <input
            type="text"
            value={storeInfo.locationText}
            onChange={handleChange('locationText')}
            placeholder="e.g. Zgharta, Lebanon"
            className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
          />
          <p className="text-xs text-gray-400 mt-1">Shown as the location label on the store.</p>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-sm font-medium text-gray-700">Google Maps Pin</label>
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:text-rose-900 transition disabled:opacity-50"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              {locating ? 'Getting location…' : 'Use My Current Location'}
            </button>
          </div>

          <input
            type="url"
            value={storeInfo.mapsUrl}
            onChange={handleChange('mapsUrl')}
            placeholder="Auto-filled when you use the button above"
            className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
          />

          {storeInfo.mapsUrl && (
            <a
              href={storeInfo.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline mt-1.5"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              Preview on Google Maps
            </a>
          )}

          {locError && <p className="text-xs text-red-500 mt-1">{locError}</p>}
          {!storeInfo.mapsUrl && !locError && (
            <p className="text-xs text-gray-400 mt-1">Click "Use My Current Location" to auto-set your pin, or paste a Maps link manually.</p>
          )}
        </div>
      </div>
    </div>
  );
}
