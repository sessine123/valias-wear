import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useShop } from '../context/ShopContext';

export default function SignIn() {
  const { signIn, signUp, currentUser, requestPasswordReset } = useShop();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  const [tab, setTab] = useState(location.state?.tab || 'signin');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // forgot flow
  const [resetStep, setResetStep] = useState('email'); // email | sent
  const [resetEmail, setResetEmail] = useState('');

  if (currentUser) { navigate(from, { replace: true }); return null; }

  const update = (field) => (e) => { setForm({ ...form, [field]: e.target.value }); setError(''); };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setLoading(true);
    const result = await signIn(form.email, form.password);
    setLoading(false);
    if (result.error) return setError(result.error);
    navigate(from, { replace: true });
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Please enter your name.');
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');
    setLoading(true);
    const result = await signUp(form.name, form.email, form.password);
    setLoading(false);
    if (result.error) return setError(result.error);
    navigate(from, { replace: true });
  };

  const handleSendReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    const result = await requestPasswordReset(resetEmail.trim());
    setLoading(false);
    if (result.error) return setError(result.error);
    setResetStep('sent');
  };

  const cancelForgot = () => { setTab('signin'); setError(''); setResetStep('email'); setResetEmail(''); };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm w-full max-w-sm p-8">
        <div className="text-center mb-6">
          <Link to="/" className="text-2xl font-bold tracking-[0.2em] uppercase">Valia's Wear</Link>
          <p className="text-gray-500 text-sm mt-1">
            {tab === 'forgot' ? 'Reset your password' : tab === 'signin' ? 'Sign in to your account' : 'Create an account'}
          </p>
        </div>

        {tab !== 'forgot' && (
          <div className="flex border border-gray-200 rounded-lg p-1 mb-6">
            <button onClick={() => { setTab('signin'); setError(''); }}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition ${tab === 'signin' ? 'bg-rose-700 text-white' : 'text-gray-500 hover:text-rose-700'}`}>
              Sign In
            </button>
            <button onClick={() => { setTab('signup'); setError(''); }}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition ${tab === 'signup' ? 'bg-rose-700 text-white' : 'text-gray-500 hover:text-rose-700'}`}>
              Create Account
            </button>
          </div>
        )}

        {tab === 'forgot' ? (
          resetStep === 'sent' ? (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="text-sm text-gray-700 font-medium">Check your email</p>
              <p className="text-xs text-gray-400">We sent a reset link to <span className="font-medium text-gray-600">{resetEmail}</span>.</p>
              <button onClick={cancelForgot} className="text-xs text-rose-700 underline hover:text-rose-800">Back to sign in</button>
            </div>
          ) : (
            <form onSubmit={handleSendReset} className="space-y-4">
              <p className="text-xs text-gray-500 -mt-2">Enter your email and we'll send you a reset link.</p>
              <input type="email" placeholder="Email address" value={resetEmail}
                onChange={(e) => { setResetEmail(e.target.value); setError(''); }} required
                className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400" />
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <button type="submit" disabled={loading}
                className="w-full bg-rose-700 text-white py-3 rounded-lg text-sm font-semibold hover:bg-rose-800 transition disabled:opacity-60">
                {loading ? 'Sending…' : 'Send Reset Link'}
              </button>
              <button type="button" onClick={cancelForgot}
                className="w-full text-sm text-gray-500 hover:text-gray-700 transition">Back to sign in</button>
            </form>
          )
        ) : tab === 'signin' ? (
          <form onSubmit={handleSignIn} className="space-y-4">
            <input type="email" placeholder="Email address" value={form.email} onChange={update('email')} required
              className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400" />
            <div>
              <input type="password" placeholder="Password" value={form.password} onChange={update('password')} required
                className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400" />
              <div className="text-right mt-1">
                <button type="button" onClick={() => { setTab('forgot'); setError(''); setResetEmail(form.email); }}
                  className="text-xs text-rose-700 underline hover:text-rose-800">Forgot password?</button>
              </div>
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button type="submit" disabled={loading}
              className="w-full bg-rose-700 text-white py-3 rounded-lg text-sm font-semibold hover:bg-rose-800 transition disabled:opacity-60">
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignUp} className="space-y-4">
            <input type="text" placeholder="Full name" value={form.name} onChange={update('name')} required
              className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400" />
            <input type="email" placeholder="Email address" value={form.email} onChange={update('email')} required
              className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400" />
            <input type="password" placeholder="Password (min. 6 characters)" value={form.password} onChange={update('password')} required
              className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400" />
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button type="submit" disabled={loading}
              className="w-full bg-rose-700 text-white py-3 rounded-lg text-sm font-semibold hover:bg-rose-800 transition disabled:opacity-60">
              {loading ? 'Creating…' : 'Create Account'}
            </button>
          </form>
        )}

        {tab !== 'forgot' && (
          <p className="text-center text-xs text-gray-400 mt-5">
            {tab === 'signin' ? (<>No account?{' '}<button onClick={() => { setTab('signup'); setError(''); }} className="underline hover:text-gray-600">Create one</button></>) : (<>Already have an account?{' '}<button onClick={() => { setTab('signin'); setError(''); }} className="underline hover:text-gray-600">Sign in</button></>)}
          </p>
        )}
      </div>
    </div>
  );
}
