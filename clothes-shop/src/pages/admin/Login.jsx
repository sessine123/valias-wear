import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useShop } from '../../context/ShopContext';

export default function Login() {
  const { adminLogin, isAdmin } = useShop();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (isAdmin) navigate('/admin'); }, [isAdmin, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const ok = await adminLogin(form.username, form.password);
    setLoading(false);
    if (ok) navigate('/admin');
    else setError('Invalid email or password.');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 w-full max-w-sm p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold tracking-[0.2em] uppercase">Valia's Wear</h1>
          <p className="text-gray-500 text-sm mt-1">Admin Login</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" placeholder="Admin email" value={form.username} autoComplete="email"
            onChange={(e) => { setError(''); setForm({ ...form, username: e.target.value }); }}
            className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400" />
          <input type="password" placeholder="Password" value={form.password} autoComplete="current-password"
            onChange={(e) => { setError(''); setForm({ ...form, password: e.target.value }); }}
            className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400" />
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button type="submit" disabled={loading}
            className="w-full bg-rose-700 text-white py-3 rounded-lg text-sm font-semibold hover:bg-rose-800 transition disabled:opacity-60">
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
        <p className="text-center text-xs text-gray-400 mt-6">
          <Link to="/" className="hover:text-gray-600">← Back to store</Link>
        </p>
      </div>
    </div>
  );
}
