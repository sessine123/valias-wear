import { useRef, useState } from 'react';
import { supabase } from '../lib/supabase';

const MAX_IMAGES = 6;

async function uploadToStorage(file) {
  const ext = file.name.split('.').pop();
  const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const { data, error } = await supabase.storage.from('product-images').upload(path, file, { contentType: file.type });
  if (error) throw error;
  const { data: urlData } = supabase.storage.from('product-images').getPublicUrl(data.path);
  return urlData.publicUrl;
}

export default function MultiImageUpload({ value = [], onChange }) {
  const inputRef = useRef(null);
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    setUploading(true);
    try {
      const toAdd = files.slice(0, MAX_IMAGES - value.length);
      const urls = await Promise.all(toAdd.map(uploadToStorage));
      onChange([...value, ...urls]);
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const remove = (i) => onChange(value.filter((_, idx) => idx !== i));

  const addUrl = () => {
    const url = urlInput.trim();
    if (!url || value.length >= MAX_IMAGES) return;
    onChange([...value, url]);
    setUrlInput('');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {value.map((img, i) => (
          <div key={i} className="relative w-20 h-24 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
            <img src={img} alt="" className="w-full h-full object-cover" />
            {i === 0 && (
              <span className="absolute bottom-0 left-0 right-0 text-[9px] text-center bg-rose-700 text-white py-0.5">Main</span>
            )}
            <button type="button" onClick={() => remove(i)}
              className="absolute top-1 right-1 w-5 h-5 bg-black/70 text-white rounded-full flex items-center justify-center text-xs hover:bg-black transition">
              ×
            </button>
          </div>
        ))}

        {value.length < MAX_IMAGES && (
          <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}
            className="w-20 h-24 border-2 border-dashed border-gray-200 rounded-lg flex flex-col items-center justify-center text-gray-400 hover:border-rose-400 hover:text-rose-400 transition shrink-0 disabled:opacity-50">
            {uploading ? (
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
            ) : (
              <>
                <svg className="w-5 h-5 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                </svg>
                <span className="text-[10px]">Add</span>
              </>
            )}
          </button>
        )}
      </div>

      <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFiles} />

      {value.length < MAX_IMAGES && (
        <div className="flex gap-2">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-xs text-gray-300 pointer-events-none">URL</span>
            <input type="text" placeholder="or paste an image URL" value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addUrl()}
              className="w-full border border-gray-200 rounded-lg pl-10 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400 text-gray-600" />
          </div>
          <button type="button" onClick={addUrl} disabled={!urlInput.trim()}
            className="px-3 py-2 bg-rose-700 text-white text-xs rounded-lg hover:bg-rose-800 transition disabled:opacity-40">
            Add
          </button>
        </div>
      )}

      {value.length > 0 && (
        <p className="text-xs text-gray-400">
          First image is the main photo. {MAX_IMAGES - value.length} slot{MAX_IMAGES - value.length !== 1 ? 's' : ''} remaining.
        </p>
      )}
    </div>
  );
}
