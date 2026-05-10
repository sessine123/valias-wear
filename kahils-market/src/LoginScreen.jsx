import { useState } from 'react'
import { supabase } from './supabase'

// Supabase requires min 6 chars by default; padding keeps UX as a 4-digit PIN
function toPassword(pin) { return pin + '!K' }

export default function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState(() => localStorage.getItem('pos_email') || '')
  const [pin, setPin] = useState('')
  const [showEmail, setShowEmail] = useState(!localStorage.getItem('pos_email'))
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function attempt(fullPin) {
    const trimEmail = email.trim()
    if (!trimEmail || fullPin.length < 4) return
    setLoading(true)
    setError('')

    const { data, error: signInErr } = await supabase.auth.signInWithPassword({
      email: trimEmail,
      password: toPassword(fullPin),
    })

    if (data?.session) {
      localStorage.setItem('pos_email', trimEmail)
      onLogin(data.session)
      return
    }

    if (signInErr?.message?.includes('Invalid login credentials') && showEmail) {
      // First time — try sign up
      const { data: sd, error: se } = await supabase.auth.signUp({
        email: trimEmail,
        password: toPassword(fullPin),
      })
      if (sd?.session) {
        localStorage.setItem('pos_email', trimEmail)
        onLogin(sd.session)
        return
      }
      setError(se?.message || 'Check your email to confirm your account, then sign in again.')
    } else {
      setError('Wrong PIN. Try again.')
    }

    setPin('')
    setLoading(false)
  }

  function press(d) {
    if (loading) return
    const next = pin + d
    if (next.length > 4) return
    setPin(next)
    setError('')
    if (next.length === 4) attempt(next)
  }

  function del() {
    setPin(p => p.slice(0, -1))
    setError('')
  }

  const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, null, 0, '⌫']

  return (
    <div className="min-h-screen bg-[#d0e8da] flex flex-col items-center justify-center p-6">
      <div className="mb-8 text-center">
        <h1 className="text-4xl text-[#1a3d2b]">
          <span style={{ fontFamily: "'Playfair Display', serif", fontStyle: 'italic' }}>Kahil's</span>
          <span className="font-light tracking-wide"> Market</span>
        </h1>
        <p className="text-[0.6rem] tracking-[0.38em] font-mono text-[#3a8c6e] mt-1">POINT OF SALE</p>
      </div>

      <div className="bg-white rounded-3xl p-8 w-full max-w-sm shadow-sm">
        {showEmail ? (
          <div className="mb-5">
            <label className="font-mono text-[0.6rem] tracking-widest text-gray-400 block mb-1.5">EMAIL</label>
            <input
              autoFocus
              value={email}
              onChange={e => { setEmail(e.target.value); setPin(''); setError('') }}
              type="email"
              placeholder="store@email.com"
              className="w-full border border-gray-200 rounded-xl px-5 py-4 text-base focus:outline-none focus:ring-2 focus:ring-[#3a8c6e]/20 focus:border-[#3a8c6e] transition-colors"
            />
          </div>
        ) : (
          <p className="text-center text-sm text-gray-500 font-mono mb-5">{email}</p>
        )}

        <p className="font-mono text-[0.6rem] tracking-[0.28em] text-gray-400 text-center mb-4">
          {showEmail ? 'CREATE OR ENTER YOUR 4-DIGIT PIN' : 'ENTER YOUR PIN'}
        </p>

        <div className="flex justify-center gap-4 mb-5">
          {[0, 1, 2, 3].map(i => (
            <div
              key={i}
              className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                pin.length > i ? 'bg-[#1a3d2b] border-[#1a3d2b]' : 'border-gray-300'
              }`}
            />
          ))}
        </div>

        {error && (
          <p className="text-center text-red-500 text-sm font-mono mb-4 leading-snug">{error}</p>
        )}

        <div className="grid grid-cols-3 gap-3">
          {keys.map((key, i) =>
            key === null ? (
              <div key={i} />
            ) : (
              <button
                key={i}
                onClick={() => key === '⌫' ? del() : press(String(key))}
                disabled={loading}
                className={`h-16 rounded-2xl font-mono text-2xl font-medium transition-all active:scale-95 disabled:opacity-50
                  ${key === '⌫'
                    ? 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    : 'bg-[#eaf6f0] text-[#1a3d2b] hover:bg-[#d4ede0]'}`}
              >
                {loading && pin.length === 4 && key === '⌫' ? '···' : key}
              </button>
            )
          )}
        </div>

        <button
          onClick={() => { setShowEmail(v => !v); setPin(''); setError('') }}
          className="w-full text-center text-[0.6rem] font-mono tracking-widest text-gray-400 hover:text-gray-600 mt-6 transition-colors"
        >
          {showEmail ? '← BACK' : 'USE DIFFERENT ACCOUNT ›'}
        </button>
      </div>
    </div>
  )
}
