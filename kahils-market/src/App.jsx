import { useState, useEffect, useRef } from 'react'
import * as XLSX from 'xlsx'
import { supabase } from './supabase'
import LoginScreen from './LoginScreen'

function fmt(n) {
  return Number(n).toLocaleString()
}

function fmtPriceInput(val) {
  const digits = val.replace(/\D/g, '')
  if (!digits) return ''
  return Number(digits).toLocaleString()
}

function stripCommas(val) {
  return val.replace(/,/g, '')
}

function fmtUsd(n) {
  return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function fmtUsdInput(val) {
  const clean = val.replace(/[^0-9.]/g, '')
  const parts = clean.split('.')
  if (parts.length > 2) return parts[0] + '.' + parts.slice(1).join('')
  return clean
}

function parseLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}

export default function App() {
  // ── Auth ──
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [recoveringPassword, setRecoveringPassword] = useState(false)
  const [newPin, setNewPin] = useState('')
  const [newPinError, setNewPinError] = useState('')
  const [newPinLoading, setNewPinLoading] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setAuthLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setSession(session)
        setRecoveringPassword(true)
        setAuthLoading(false)
      } else {
        setSession(session)
        setAuthLoading(false)
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  async function submitNewPin(pin) {
    setNewPinLoading(true)
    setNewPinError('')
    const { error } = await supabase.auth.updateUser({ password: pin + '!K' })
    if (error) {
      setNewPinError(error.message)
      setNewPin('')
    } else {
      setRecoveringPassword(false)
      setNewPin('')
    }
    setNewPinLoading(false)
  }

  function pressNewPin(d) {
    if (newPinLoading) return
    const next = newPin + d
    if (next.length > 4) return
    setNewPin(next)
    setNewPinError('')
    if (next.length === 4) submitNewPin(next)
  }

  // ── POS state ──
  const [storeName, setStoreName] = useState("Kahil's Market")
  const [products, setProducts] = useState([])
  const [usdRate, setUsdRate] = useState(0)
  const [cart, setCart] = useState([])
  const [activeTab, setActiveTab] = useState('scanner')
  const [scanInput, setScanInput] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [form, setForm] = useState({ name: '', barcode: '', price: '', stock: '' })
  const [restock, setRestock] = useState({ qty: '', perBox: '', loose: '' })
  const [editingId, setEditingId] = useState(null)
  const [showMenu, setShowMenu] = useState(false)
  const [showCheckout, setShowCheckout] = useState(false)
  const [renamingStore, setRenamingStore] = useState(false)
  const [tempName, setTempName] = useState('')
  const [showRateModal, setShowRateModal] = useState(false)
  const [tempRate, setTempRate] = useState('')
  const [currency, setCurrency] = useState('lbp')
  const [toast, setToast] = useState(null)
  const [unknownBarcode, setUnknownBarcode] = useState(null)
  const [quickAdd, setQuickAdd] = useState({ name: '', price: '', stock: '' })
  const [importData, setImportData] = useState(null)
  const [importMapping, setImportMapping] = useState({ name: '', barcode: '', price: '' })
  const menuRef = useRef(null)
  const scanRef = useRef(null)
  const importRef = useRef(null)
  const formRef = useRef(null)
  const [showAllLow, setShowAllLow] = useState(false)
  const [showAllOut, setShowAllOut] = useState(false)

  // ── Load data from Supabase on login ──
  useEffect(() => {
    if (!session) return
    loadFromSupabase()
  }, [session]) // eslint-disable-line react-hooks/exhaustive-deps

  async function loadFromSupabase() {
    const uid = session.user.id
    const { data: settings } = await supabase
      .from('settings')
      .select('*')
      .eq('user_id', uid)
      .single()

    if (!settings) {
      // First login — migrate any existing localStorage data
      const localName = parseLocal('pos_store_name', "Kahil's Market")
      const localRate = parseLocal('pos_usd_rate', 0)
      const localRaw = parseLocal('pos_products', [])

      // Apply LBP → USD migration if old data used price instead of priceUsd
      const localProducts = localRaw.map(p => {
        if (p.priceUsd != null) return p
        const priceUsd = localRate > 0 ? (p.price ?? 0) / localRate : 0
        const { price, ...rest } = p
        return { ...rest, priceUsd }
      })

      await supabase.from('settings').insert({ user_id: uid, store_name: localName, usd_rate: localRate })
      setStoreName(localName)
      setUsdRate(localRate)

      if (localProducts.length > 0) {
        const rows = localProducts.map(p => ({
          id: p.id, user_id: uid, name: p.name,
          barcode: p.barcode, price_usd: p.priceUsd ?? 0, stock: p.stock ?? null,
        }))
        await supabase.from('products').insert(rows)
        setProducts(localProducts)
      }
    } else {
      setStoreName(settings.store_name)
      setUsdRate(settings.usd_rate)

      const { data: rows } = await supabase
        .from('products')
        .select('*')
        .eq('user_id', uid)
        .order('created_at')

      setProducts((rows || []).map(r => ({
        id: r.id, name: r.name, barcode: r.barcode,
        priceUsd: r.price_usd, stock: r.stock,
      })))
    }
  }

  // ── Supabase DB helpers ──
  async function dbInsert(p) {
    await supabase.from('products').insert({
      id: p.id, user_id: session.user.id, name: p.name,
      barcode: p.barcode, price_usd: p.priceUsd, stock: p.stock ?? null,
    })
  }

  async function dbUpdate(p) {
    await supabase.from('products').update({
      name: p.name, barcode: p.barcode, price_usd: p.priceUsd, stock: p.stock ?? null,
    }).eq('id', p.id)
  }

  async function dbDelete(id) {
    await supabase.from('products').delete().eq('id', id)
  }

  async function dbSettings(updates) {
    await supabase.from('settings').upsert(
      { user_id: session.user.id, ...updates },
      { onConflict: 'user_id' }
    )
  }

  // ── LBP = priceUsd × rate (null if no rate set) ──
  function lbp(priceUsd) {
    return usdRate > 0 ? Math.round((priceUsd ?? 0) * usdRate) : null
  }

  const totalUsd = cart.reduce((s, i) => s + (i.priceUsd ?? 0) * i.qty, 0)
  const total = usdRate ? Math.round(totalUsd * usdRate) : 0

  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  function showToast(msg, error = false) {
    setToast({ msg, error })
    setTimeout(() => setToast(null), 2200)
  }

  function handleScan() {
    const code = scanInput.trim()
    if (!code) return
    const product = products.find(p => p.barcode === code)
    if (!product) {
      setScanInput('')
      setUnknownBarcode(code)
      setQuickAdd({ name: '', price: '', stock: '' })
      return
    }
    if (product.stock != null && product.stock <= 0) {
      setScanInput('')
      showToast(`Out of stock: ${product.name}`, true)
      scanRef.current?.focus()
      return
    }
    setCart(prev => {
      const hit = prev.find(i => i.pid === product.id)
      if (hit) return prev.map(i => i.pid === product.id ? { ...i, qty: i.qty + 1 } : i)
      return [...prev, { pid: product.id, name: product.name, barcode: product.barcode, priceUsd: product.priceUsd ?? 0, qty: 1 }]
    })
    setScanInput('')
    showToast(`Added: ${product.name}`)
    scanRef.current?.focus()
  }

  function saveQuickAdd() {
    const name = quickAdd.name.trim()
    const priceUsd = Number(quickAdd.price)
    if (!name || !priceUsd) return
    const id = crypto.randomUUID()
    const stock = quickAdd.stock !== '' ? Number(quickAdd.stock) : null
    const newProduct = { id, name, barcode: unknownBarcode, priceUsd, stock }
    setProducts(prev => [...prev, newProduct])
    setCart(prev => [...prev, { pid: id, name, barcode: unknownBarcode, priceUsd, qty: 1 }])
    dbInsert(newProduct)
    setUnknownBarcode(null)
    showToast(`Added: ${name}`)
    scanRef.current?.focus()
  }

  function changeQty(pid, delta) {
    setCart(prev => prev.map(i => i.pid === pid ? { ...i, qty: i.qty + delta } : i).filter(i => i.qty > 0))
  }

  function saveProduct() {
    const name = form.name.trim()
    const barcode = form.barcode.trim()
    const priceUsd = Number(form.price)
    const pendingAdd = (Number(restock.qty || 0) * Number(restock.perBox || 0)) + Number(restock.loose || 0)
    const baseStock = form.stock !== '' ? Number(form.stock) : null
    const stock = baseStock != null ? baseStock + pendingAdd : (pendingAdd > 0 ? pendingAdd : null)
    if (!name || !barcode || !priceUsd) return
    if (editingId) {
      const updated = { id: editingId, name, barcode, priceUsd, stock }
      setProducts(prev => prev.map(p => p.id === editingId ? updated : p))
      setCart(prev => prev.map(i => i.pid === editingId ? { ...i, name, barcode, priceUsd } : i))
      dbUpdate(updated)
      setEditingId(null)
      showToast('Product updated')
    } else {
      if (products.some(p => p.barcode === barcode)) { showToast('Barcode already exists', true); return }
      const newProduct = { id: crypto.randomUUID(), name, barcode, priceUsd, stock }
      setProducts(prev => [...prev, newProduct])
      dbInsert(newProduct)
      showToast('Product added')
    }
    setForm({ name: '', barcode: '', price: '', stock: '' })
    setRestock({ qty: '', perBox: '', loose: '' })
  }

  function handleImportFile(e) {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const workbook = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' })
      const sheet = workbook.Sheets[workbook.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' })
      if (rows.length < 2) { showToast('File appears empty', true); return }
      const headers = rows[0].map((h, i) => String(h).trim() || `Column ${i + 1}`)
      const dataRows = rows.slice(1).filter(r => r.some(c => String(c).trim() !== ''))
      const mapping = { name: '', barcode: '', price: '' }
      headers.forEach((h, i) => {
        const l = h.toLowerCase()
        if (/name|product|item|اسم/.test(l)) mapping.name = String(i)
        if (/barcode|code|bar|كود|upc/.test(l)) mapping.barcode = String(i)
        if (/price|سعر|ثمن|cost|\$|usd/.test(l)) mapping.price = String(i)
      })
      setImportMapping(mapping)
      setImportData({ headers, rows: dataRows })
    }
    reader.readAsArrayBuffer(file)
    e.target.value = ''
  }

  async function runImport() {
    const { name: ni, barcode: bi, price: pi } = importMapping
    if (ni === '' || bi === '' || pi === '') { showToast('Please map all 3 columns', true); return }
    let added = 0, skipped = 0
    const newProducts = []
    importData.rows.forEach(row => {
      const name = String(row[Number(ni)] ?? '').trim()
      const barcode = String(row[Number(bi)] ?? '').trim()
      const priceUsd = Number(String(row[Number(pi)] ?? '').replace(/[^0-9.]/g, ''))
      if (!name || !barcode || !priceUsd) { skipped++; return }
      if (products.some(p => p.barcode === barcode)) { skipped++; return }
      newProducts.push({ id: crypto.randomUUID(), name, barcode, priceUsd })
      added++
    })
    if (newProducts.length > 0) {
      setProducts(prev => [...prev, ...newProducts])
      await supabase.from('products').insert(
        newProducts.map(p => ({
          id: p.id, user_id: session.user.id, name: p.name,
          barcode: p.barcode, price_usd: p.priceUsd, stock: null,
        }))
      )
    }
    setImportData(null)
    showToast(`Imported ${added} products${skipped ? `, skipped ${skipped}` : ''}`)
  }

  function startEdit(p) {
    setEditingId(p.id)
    setForm({ name: p.name, barcode: p.barcode, price: String(p.priceUsd ?? ''), stock: p.stock != null ? String(p.stock) : '' })
    setRestock({ qty: '', perBox: '', loose: '' })
    setActiveTab('products')
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  function deleteProduct(id) {
    if (!confirm('Delete this product?')) return
    setProducts(prev => prev.filter(p => p.id !== id))
    setCart(prev => prev.filter(i => i.pid !== id))
    dbDelete(id)
  }

  function completeSale() {
    const cartMap = Object.fromEntries(cart.map(i => [i.pid, i.qty]))
    const nextProducts = products.map(p => {
      if (!cartMap[p.id] || p.stock == null) return p
      return { ...p, stock: Math.max(0, p.stock - cartMap[p.id]) }
    })
    setProducts(nextProducts)
    nextProducts.forEach(p => { if (cartMap[p.id] && p.stock != null) dbUpdate(p) })
    setCart([])
    setShowCheckout(false)
    showToast('Sale complete!')
  }

  function exportProducts() {
    const blob = new Blob([JSON.stringify(products, null, 2)], { type: 'application/json' })
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(blob),
      download: 'products.json',
    })
    a.click()
    setShowMenu(false)
  }

  function saveRate() {
    const r = Number(stripCommas(tempRate))
    if (r > 0) {
      setUsdRate(r)
      dbSettings({ usd_rate: r })
    }
    setShowRateModal(false)
  }

  function handleRenameStore() {
    const name = tempName.trim() || storeName
    setStoreName(name)
    dbSettings({ store_name: name })
    setRenamingStore(false)
  }

  async function signOut() {
    await supabase.auth.signOut()
    setSession(null)
    setProducts([])
    setCart([])
    setShowMenu(false)
  }

  function printReceipt() {
    const now = new Date()
    const dateStr = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    const itemsHtml = cart.map(item => {
      const lbpVal = usdRate > 0 ? Math.round((item.priceUsd ?? 0) * usdRate) : null
      return `<tr>
        <td style="padding:3px 4px">${item.name}</td>
        <td style="padding:3px 4px;text-align:center">×${item.qty}</td>
        <td style="padding:3px 4px;text-align:right">$${fmtUsd((item.priceUsd ?? 0) * item.qty)}</td>
        ${lbpVal != null ? `<td style="padding:3px 4px;text-align:right">${fmt(lbpVal * item.qty)} L</td>` : ''}
      </tr>`
    }).join('')
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Receipt</title>
    <style>body{font-family:monospace;max-width:300px;margin:0 auto;padding:20px}
    h1{text-align:center;font-size:18px;margin:0}
    .sub{text-align:center;font-size:11px;color:#666;margin-bottom:12px}
    table{width:100%;border-collapse:collapse;font-size:13px}
    .line{border-top:1px dashed #000;margin:8px 0}
    .total td{font-weight:bold;font-size:15px;padding:4px}
    .foot{text-align:center;font-size:11px;color:#666;margin-top:12px}
    </style></head><body>
    <h1>${storeName}</h1>
    <div class="sub">${dateStr} &nbsp; ${timeStr}</div>
    <div class="line"></div>
    <table>${itemsHtml}</table>
    <div class="line"></div>
    <table>
      <tr class="total"><td>TOTAL USD</td><td colspan="3" style="text-align:right">$${fmtUsd(totalUsd)}</td></tr>
      ${usdRate > 0 ? `<tr class="total"><td>TOTAL LBP</td><td colspan="3" style="text-align:right">${fmt(total)}</td></tr>` : ''}
    </table>
    <div class="foot">Thank you!</div>
    </body></html>`
    const win = window.open('', '_blank', 'width=400,height=600')
    win.document.write(html)
    win.document.close()
    setTimeout(() => { win.print(); win.close() }, 400)
  }

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.barcode.includes(searchTerm)
  )

  const parts = storeName.trim().split(' ')
  const brandWord = parts[0]
  const restWords = parts.slice(1).join(' ')

  // ── Auth gate ──
  if (authLoading) return (
    <div className="h-screen bg-[#d0e8da] flex items-center justify-center">
      <p className="font-mono text-[#3a8c6e] tracking-widest text-sm animate-pulse">···</p>
    </div>
  )

  if (recoveringPassword) return (
    <div className="min-h-screen bg-[#d0e8da] flex flex-col items-center justify-center p-6">
      <div className="mb-8 text-center">
        <h1 className="text-4xl text-[#1a3d2b]">
          <span style={{ fontFamily: "'Playfair Display', serif", fontStyle: 'italic' }}>Kahil's</span>
          <span className="font-light tracking-wide"> Market</span>
        </h1>
        <p className="text-[0.6rem] tracking-[0.38em] font-mono text-[#3a8c6e] mt-1">POINT OF SALE</p>
      </div>
      <div className="bg-white rounded-3xl p-8 w-full max-w-sm shadow-sm">
        <p className="font-mono text-[0.6rem] tracking-[0.28em] text-gray-400 text-center mb-2">SET NEW PIN</p>
        <p className="text-center text-sm text-gray-500 mb-5">Choose a new 4-digit PIN</p>
        <div className="flex justify-center gap-4 mb-5">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${newPin.length > i ? 'bg-[#1a3d2b] border-[#1a3d2b]' : 'border-gray-300'}`} />
          ))}
        </div>
        {newPinError && <p className="text-center text-red-500 text-sm font-mono mb-4">{newPinError}</p>}
        <div className="grid grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, null, 0, '⌫'].map((key, i) =>
            key === null ? <div key={i} /> : (
              <button key={i}
                onClick={() => key === '⌫' ? setNewPin(p => p.slice(0, -1)) : pressNewPin(String(key))}
                disabled={newPinLoading}
                className={`h-16 rounded-2xl font-mono text-2xl font-medium transition-all active:scale-95 disabled:opacity-50
                  ${key === '⌫' ? 'bg-gray-100 text-gray-500 hover:bg-gray-200' : 'bg-[#eaf6f0] text-[#1a3d2b] hover:bg-[#d4ede0]'}`}
              >
                {newPinLoading && newPin.length === 4 && key === '⌫' ? '···' : key}
              </button>
            )
          )}
        </div>
      </div>
    </div>
  )

  if (!session) return <LoginScreen onLogin={setSession} />

  return (
    <div className="h-screen flex flex-col bg-[#d0e8da] overflow-hidden">

      {/* ── Header ── */}
      <header className="bg-[#1a3d2b] text-white px-6 py-4 flex items-center shrink-0 relative">
        <div className="flex-1" />
        <div className="flex-1 text-center">
          <h1 className="text-3xl leading-tight">
            <span style={{ fontFamily: "'Playfair Display', serif", fontStyle: 'italic' }}>{brandWord}</span>
            {restWords && <span className="font-light tracking-wide"> {restWords}</span>}
          </h1>
          <p className="text-[0.6rem] tracking-[0.38em] font-mono text-[#7cba98] mt-0.5">POINT OF SALE</p>
        </div>
        <div className="flex-1 flex justify-end items-center gap-3" ref={menuRef}>
          <div className="text-right">
            <p className="text-[0.55rem] tracking-[0.28em] font-mono text-[#7cba98]">TOTAL</p>
            {currency === 'usd' || !usdRate ? (
              <>
                <p className="text-lg font-mono font-semibold leading-tight">
                  ${fmtUsd(totalUsd)}
                </p>
                {usdRate > 0 && <p className="text-[0.6rem] font-mono text-[#7cba98] leading-tight">{fmt(total)} LBP</p>}
              </>
            ) : (
              <>
                <p className="text-lg font-mono font-semibold leading-tight">
                  {fmt(total)} <span className="text-[#7cba98] text-sm font-normal">LBP</span>
                </p>
                <p className="text-[0.6rem] font-mono text-[#7cba98] leading-tight">${fmtUsd(totalUsd)}</p>
              </>
            )}
            {usdRate > 0 ? (
              <button
                onClick={() => { setTempRate(fmt(usdRate)); setShowRateModal(true) }}
                className="text-[0.5rem] font-mono text-[#4a8f6a] hover:text-[#7cba98] transition-colors tracking-widest leading-none mt-0.5"
              >
                @ {fmt(usdRate)} / $
              </button>
            ) : (
              <button
                onClick={() => { setTempRate(''); setShowRateModal(true) }}
                className="text-[0.5rem] font-mono text-amber-400 hover:text-amber-300 transition-colors tracking-widest leading-none mt-0.5"
              >
                SET LBP RATE ▸
              </button>
            )}
          </div>
          <button
            onClick={() => setShowMenu(v => !v)}
            className="w-9 h-9 rounded-full border border-[#3d6e52] text-[#9abfaa] hover:border-[#6aab84] hover:text-white transition-colors flex items-center justify-center tracking-widest text-xs"
          >
            ···
          </button>
          {showMenu && (
            <div className="absolute right-6 top-full mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 z-50 w-52 overflow-hidden">
              <button onClick={() => { setTempName(storeName); setRenamingStore(true); setShowMenu(false) }}
                className="w-full text-left px-5 py-3.5 text-[0.65rem] font-mono tracking-widest text-gray-600 hover:bg-gray-50 border-b border-gray-100">
                RENAME STORE
              </button>
              <button onClick={() => { setTempRate(usdRate ? fmt(usdRate) : ''); setShowRateModal(true); setShowMenu(false) }}
                className="w-full text-left px-5 py-3.5 text-[0.65rem] font-mono tracking-widest text-gray-600 hover:bg-gray-50 border-b border-gray-100">
                SET LBP RATE
              </button>
              <button onClick={exportProducts}
                className="w-full text-left px-5 py-3.5 text-[0.65rem] font-mono tracking-widest text-gray-600 hover:bg-gray-50 border-b border-gray-100">
                EXPORT PRODUCTS
              </button>
              <button onClick={() => { setShowMenu(false); importRef.current?.click() }}
                className="w-full text-left px-5 py-3.5 text-[0.65rem] font-mono tracking-widest text-gray-600 hover:bg-gray-50 border-b border-gray-100">
                IMPORT FROM EXCEL
              </button>
              <button onClick={() => {
                if (confirm('Delete ALL products and clear the cart?')) {
                  setProducts([])
                  setCart([])
                  supabase.from('products').delete().eq('user_id', session.user.id)
                }
                setShowMenu(false)
              }}
                className="w-full text-left px-5 py-3.5 text-[0.65rem] font-mono tracking-widest text-red-400 hover:bg-red-50 border-b border-gray-100">
                CLEAR ALL DATA
              </button>
              <button onClick={signOut}
                className="w-full text-left px-5 py-3.5 text-[0.65rem] font-mono tracking-widest text-gray-500 hover:bg-gray-50">
                SIGN OUT
              </button>
            </div>
          )}
        </div>
      </header>

      {/* ── Tabs ── */}
      <div className="mx-6 mt-3 flex items-center gap-2 shrink-0">
        <div className="flex-1 flex bg-[#b0d4be] rounded-xl p-1 gap-1">
          {['scanner', 'products'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 rounded-lg font-mono text-sm tracking-[0.18em] font-medium transition-all ${
                activeTab === tab ? 'bg-white text-[#1a3d2b] shadow-sm' : 'text-[#2d6e50] hover:text-[#1a3d2b]'
              }`}
            >
              {tab.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="flex bg-[#b0d4be] rounded-xl p-1 gap-1">
          <button
            onClick={() => setCurrency('lbp')}
            className={`px-4 py-3 rounded-lg font-mono text-sm tracking-widest font-medium transition-all ${currency === 'lbp' ? 'bg-white text-[#1a3d2b] shadow-sm' : 'text-[#2d6e50] hover:text-[#1a3d2b]'}`}
          >
            LBP
          </button>
          <button
            onClick={() => setCurrency('usd')}
            className={`px-4 py-3 rounded-lg font-mono text-sm tracking-widest font-medium transition-all ${currency === 'usd' ? 'bg-white text-[#1a3d2b] shadow-sm' : 'text-[#2d6e50] hover:text-[#1a3d2b]'}`}
          >
            $
          </button>
        </div>
      </div>

      {/* ── Scrollable content ── */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">

        {activeTab === 'scanner' ? (
          <>
            {/* Scan input */}
            <div className="bg-white rounded-2xl p-6">
              <p className="font-mono text-xs tracking-[0.28em] text-[#3a8c6e] mb-3">SCAN BARCODE</p>
              <div className="flex gap-3">
                <input
                  ref={scanRef}
                  autoFocus
                  value={scanInput}
                  onChange={e => setScanInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleScan()}
                  placeholder="Point scanner here..."
                  className="flex-1 bg-[#eaf6f0] border border-[#afd9c4] rounded-xl px-5 py-4 font-mono text-base placeholder-[#85b89e] focus:outline-none focus:ring-2 focus:ring-[#3a8c6e]/20"
                />
                <button
                  onClick={handleScan}
                  className="px-8 py-4 bg-[#1a3d2b] text-white rounded-xl font-mono text-sm tracking-widest hover:bg-[#265c40] active:scale-95 transition-all"
                >
                  SCAN
                </button>
              </div>
            </div>

            {/* Cart */}
            <div className="bg-white rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs tracking-[0.28em] text-[#3a8c6e]">CART</span>
                  <span className="bg-[#1a3d2b] text-white text-[0.6rem] font-mono rounded-full w-5 h-5 flex items-center justify-center">
                    {cart.length}
                  </span>
                </div>
                <button
                  onClick={() => setCart([])}
                  className="font-mono text-xs tracking-widest text-red-400 hover:text-red-500 border border-red-200 hover:border-red-300 px-4 py-2 rounded-lg transition-colors"
                >
                  CLEAR ALL
                </button>
              </div>

              {cart.length === 0 ? (
                <p className="text-center text-[#85b89e] font-mono text-base py-16 tracking-wider">
                  — scan an item to begin —
                </p>
              ) : (
                <>
                  <div className="space-y-1">
                    {cart.map(item => {
                      const itemUsd = item.priceUsd ?? 0
                      const itemLbp = lbp(itemUsd)
                      const product = products.find(p => p.id === item.pid)
                      const overStock = product?.stock != null && item.qty > product.stock
                      return (
                        <div key={item.pid} className="flex items-center gap-4 py-3.5 border-b border-gray-50 last:border-0">
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-lg text-gray-800 truncate">{item.name}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <p className="text-xs text-[#3a8c6e] font-mono">{item.barcode}</p>
                              {overStock && (
                                <span className="text-[0.6rem] font-mono bg-amber-50 text-amber-600 border border-amber-200 px-2 py-0.5 rounded-full">only {product.stock} left</span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button onClick={() => changeQty(item.pid, -1)}
                              className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 font-bold text-lg leading-none">−</button>
                            <span className="w-8 text-center font-mono text-lg font-medium">{item.qty}</span>
                            <button onClick={() => changeQty(item.pid, 1)}
                              className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 font-bold text-lg leading-none">+</button>
                          </div>
                          <div className="text-right w-32">
                            {currency === 'usd' || itemLbp == null ? (
                              <>
                                <p className="font-mono text-lg font-semibold tabular-nums">${fmtUsd(itemUsd * item.qty)}</p>
                                {itemLbp != null && <p className="text-xs text-gray-400 font-mono">{fmt(itemLbp)} ea</p>}
                              </>
                            ) : (
                              <>
                                <p className="font-mono text-lg font-semibold tabular-nums">{fmt(itemLbp * item.qty)}</p>
                                <p className="text-xs text-gray-400 font-mono">${fmtUsd(itemUsd)} ea</p>
                              </>
                            )}
                          </div>
                          <button onClick={() => setCart(prev => prev.filter(i => i.pid !== item.pid))}
                            className="text-gray-300 hover:text-red-400 transition-colors text-lg ml-1">✕</button>
                        </div>
                      )
                    })}
                  </div>
                  <button
                    onClick={() => setShowCheckout(true)}
                    className="w-full mt-5 bg-[#1a3d2b] text-white py-4 rounded-xl font-mono tracking-widest text-base hover:bg-[#265c40] active:scale-[0.98] transition-all"
                  >
                    {currency === 'usd' || !usdRate
                      ? `CHECKOUT — $${fmtUsd(totalUsd)}`
                      : `CHECKOUT — ${fmt(total)} LBP`}
                  </button>
                </>
              )}
            </div>
          </>
        ) : (
          <>
            {/* Add / Edit form */}
            <div ref={formRef} className="bg-white rounded-2xl p-6">
              <p className="font-mono text-xs tracking-[0.28em] text-[#3a8c6e] mb-4">
                {editingId ? 'EDIT PRODUCT' : 'ADD PRODUCT'}
              </p>
              <div className="space-y-4">
                <div>
                  <label className="font-mono text-[0.6rem] tracking-widest text-gray-400 block mb-1.5">PRODUCT NAME</label>
                  <input
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    onKeyDown={e => e.key === 'Enter' && saveProduct()}
                    placeholder="e.g. Bread 500g"
                    className="w-full border border-gray-200 rounded-xl px-5 py-4 text-base focus:outline-none focus:ring-2 focus:ring-[#3a8c6e]/20 focus:border-[#3a8c6e] transition-colors"
                  />
                </div>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="font-mono text-[0.6rem] tracking-widest text-gray-400 block mb-1.5">BARCODE</label>
                    <input
                      value={form.barcode}
                      onChange={e => setForm(f => ({ ...f, barcode: e.target.value }))}
                      onKeyDown={e => e.key === 'Enter' && saveProduct()}
                      placeholder="6281001234"
                      className="w-full border border-gray-200 rounded-xl px-5 py-4 text-base font-mono focus:outline-none focus:ring-2 focus:ring-[#3a8c6e]/20 focus:border-[#3a8c6e] transition-colors"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="font-mono text-[0.6rem] tracking-widest text-gray-400 block mb-1.5">PRICE ($)</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#3a8c6e] font-mono font-semibold">$</span>
                      <input
                        value={form.price}
                        onChange={e => setForm(f => ({ ...f, price: fmtUsdInput(e.target.value) }))}
                        onKeyDown={e => e.key === 'Enter' && saveProduct()}
                        placeholder="0.00"
                        type="text"
                        inputMode="decimal"
                        className="w-full border border-[#afd9c4] bg-[#eaf6f0] rounded-xl pl-8 pr-4 py-4 text-base font-mono focus:outline-none focus:ring-2 focus:ring-[#3a8c6e]/20 focus:border-[#3a8c6e] transition-colors"
                      />
                    </div>
                    {form.price && usdRate > 0 && (
                      <p className="text-xs text-[#3a8c6e] font-mono mt-1.5 tracking-wide">
                        = {fmt(Math.round(Number(form.price) * usdRate))} LBP
                      </p>
                    )}
                  </div>
                </div>
                <div className="bg-gray-50 rounded-2xl p-4 space-y-4">

                  {/* Current stock */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="font-mono text-[0.6rem] tracking-widest text-gray-400">CURRENT STOCK</label>
                      {form.stock !== '' && (
                        <button onClick={() => { setForm(f => ({ ...f, stock: '' })); setRestock({ qty: '', perBox: '', loose: '' }) }}
                          className="text-[0.6rem] font-mono text-gray-300 hover:text-red-400 tracking-widest transition-colors">DON'T TRACK</button>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <button type="button"
                        onClick={() => setForm(f => ({ ...f, stock: f.stock === '' ? '' : String(Math.max(0, Number(f.stock) - 1)) }))}
                        disabled={form.stock === '' || Number(form.stock) === 0}
                        className="w-11 h-11 rounded-xl bg-white border border-gray-200 text-gray-500 hover:bg-gray-100 disabled:opacity-30 text-xl font-bold flex items-center justify-center transition-all shrink-0"
                      >−</button>
                      <input
                        value={form.stock}
                        onChange={e => setForm(f => ({ ...f, stock: e.target.value.replace(/\D/g, '') }))}
                        onKeyDown={e => e.key === 'Enter' && saveProduct()}
                        placeholder="— not tracked"
                        type="text"
                        inputMode="numeric"
                        className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-3 text-xl font-mono text-center focus:outline-none focus:ring-2 focus:ring-[#3a8c6e]/20 focus:border-[#3a8c6e] transition-colors"
                      />
                      <button type="button"
                        onClick={() => setForm(f => ({ ...f, stock: String(Number(f.stock || 0) + 1) }))}
                        className="w-11 h-11 rounded-xl bg-white border border-gray-200 text-gray-500 hover:bg-gray-100 text-xl font-bold flex items-center justify-center transition-all shrink-0"
                      >+</button>
                    </div>
                  </div>

                  {/* Restock calculator */}
                  <div className="border-t border-gray-200 pt-4">
                    <div className="flex items-center justify-between mb-2">
                      <label className="font-mono text-[0.6rem] tracking-widest text-gray-400">ADD RESTOCK</label>
                      {(restock.qty || restock.perBox || restock.loose) && (
                        <button onClick={() => setRestock({ qty: '', perBox: '', loose: '' })}
                          className="text-[0.6rem] font-mono text-gray-300 hover:text-red-400 tracking-widest transition-colors">CLEAR</button>
                      )}
                    </div>

                    {/* Boxes row */}
                    <div className="flex items-end gap-2 mb-2">
                      <div className="flex-1">
                        <p className="font-mono text-[0.55rem] tracking-widest text-gray-400 mb-1 text-center">BOXES</p>
                        <input
                          value={restock.qty}
                          onChange={e => setRestock(r => ({ ...r, qty: e.target.value.replace(/\D/g, '') }))}
                          placeholder="0"
                          type="text" inputMode="numeric"
                          className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-base font-mono text-center focus:outline-none focus:ring-2 focus:ring-[#3a8c6e]/20 focus:border-[#3a8c6e] transition-colors"
                        />
                      </div>
                      <span className="text-gray-300 font-mono text-lg pb-2.5">×</span>
                      <div className="flex-1">
                        <p className="font-mono text-[0.55rem] tracking-widest text-gray-400 mb-1 text-center">PER BOX</p>
                        <input
                          value={restock.perBox}
                          onChange={e => setRestock(r => ({ ...r, perBox: e.target.value.replace(/\D/g, '') }))}
                          placeholder="0"
                          type="text" inputMode="numeric"
                          className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-base font-mono text-center focus:outline-none focus:ring-2 focus:ring-[#3a8c6e]/20 focus:border-[#3a8c6e] transition-colors"
                        />
                      </div>
                      <span className="text-gray-300 font-mono text-lg pb-2.5">+</span>
                      <div className="flex-1">
                        <p className="font-mono text-[0.55rem] tracking-widest text-gray-400 mb-1 text-center">LOOSE</p>
                        <input
                          value={restock.loose}
                          onChange={e => setRestock(r => ({ ...r, loose: e.target.value.replace(/\D/g, '') }))}
                          placeholder="0"
                          type="text" inputMode="numeric"
                          className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-base font-mono text-center focus:outline-none focus:ring-2 focus:ring-[#3a8c6e]/20 focus:border-[#3a8c6e] transition-colors"
                        />
                      </div>
                    </div>

                    {/* Add button */}
                    {(() => {
                      const toAdd = (Number(restock.qty || 0) * Number(restock.perBox || 0)) + Number(restock.loose || 0)
                      const hasInput = restock.qty || restock.perBox || restock.loose
                      if (!hasInput) return (
                        <p className="text-[0.6rem] font-mono text-gray-300 text-center">enter boxes × per box + loose units to add</p>
                      )
                      const newTotal = Number(form.stock || 0) + toAdd
                      return (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between px-1">
                            <span className="text-xs font-mono text-gray-400">+ {toAdd} units</span>
                            <span className="text-sm font-mono font-semibold text-[#1a3d2b]">= {newTotal} total</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setForm(f => ({ ...f, stock: String(newTotal) }))
                              setRestock({ qty: '', perBox: '', loose: '' })
                              if (editingId) {
                                const updated = { id: editingId, name: form.name.trim(), barcode: form.barcode.trim(), priceUsd: Number(form.price), stock: newTotal }
                                setProducts(prev => prev.map(p => p.id === editingId ? { ...p, stock: newTotal } : p))
                                dbUpdate(updated)
                                showToast(`Stock updated → ${newTotal} units`)
                              }
                            }}
                            className="w-full py-3 rounded-xl bg-[#1a3d2b] text-white font-mono text-sm tracking-widest hover:bg-[#265c40] active:scale-[0.98] transition-all"
                          >
                            APPLY RESTOCK
                          </button>
                          <p className="text-[0.55rem] font-mono text-gray-300 text-center">or just click "Update product" below to save everything at once</p>
                        </div>
                      )
                    })()}
                  </div>
                </div>
                <div className="flex gap-3">
                  {editingId && (
                    <button
                      onClick={() => { setEditingId(null); setForm({ name: '', barcode: '', price: '', stock: '' }) }}
                      className="flex-1 py-4 rounded-xl border border-gray-200 text-base text-gray-500 hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    onClick={saveProduct}
                    disabled={!form.name.trim() || !form.barcode.trim() || !form.price}
                    className="flex-1 py-4 rounded-xl bg-[#1a3d2b] text-white text-base font-medium hover:bg-[#265c40] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    {editingId ? 'Update product' : 'Save product'}
                  </button>
                </div>
              </div>
            </div>

            {/* Search */}
            <input
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search products..."
              className="w-full bg-white border border-transparent rounded-2xl px-5 py-4 text-base focus:outline-none focus:ring-2 focus:ring-[#3a8c6e]/20 focus:border-[#3a8c6e] transition-colors"
            />

            {/* Stock alert banner */}
            {(() => {
              const outOf = products.filter(p => p.stock === 0)
              const low = products.filter(p => p.stock != null && p.stock > 0 && p.stock < 3)
              if (!outOf.length && !low.length) return null
              const LIMIT = 5
              const shownOut = showAllOut ? outOf : outOf.slice(0, LIMIT)
              const shownLow = showAllLow ? low : low.slice(0, LIMIT)
              return (
                <div className="rounded-2xl overflow-hidden border border-red-200 bg-red-50">
                  {outOf.length > 0 && (
                    <div className="px-5 py-3 border-b border-red-200 last:border-0">
                      <p className="font-mono text-[0.6rem] tracking-widest text-red-500 mb-1.5">OUT OF STOCK ({outOf.length})</p>
                      <div className="flex flex-wrap gap-2">
                        {shownOut.map(p => (
                          <button key={p.id} onClick={() => startEdit(p)}
                            className="text-sm font-semibold text-red-600 bg-white border border-red-200 px-3 py-1 rounded-lg hover:bg-red-100 transition-colors">
                            {p.name}
                          </button>
                        ))}
                        {outOf.length > LIMIT && (
                          <button onClick={() => setShowAllOut(v => !v)}
                            className="text-sm font-mono text-red-400 border border-red-200 bg-white px-3 py-1 rounded-lg hover:bg-red-50 transition-colors">
                            {showAllOut ? 'Show less' : `+${outOf.length - LIMIT} more`}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                  {low.length > 0 && (
                    <div className="px-5 py-3 bg-red-100 border-t border-red-200">
                      <p className="font-mono text-[0.6rem] tracking-widest text-red-500 mb-1.5">LOW STOCK ({low.length})</p>
                      <div className="flex flex-wrap gap-2">
                        {shownLow.map(p => (
                          <button key={p.id} onClick={() => startEdit(p)}
                            className="text-sm font-semibold text-red-600 bg-white border border-red-200 px-3 py-1 rounded-lg hover:bg-red-100 transition-colors">
                            {p.name} <span className="font-mono text-red-400">×{p.stock}</span>
                          </button>
                        ))}
                        {low.length > LIMIT && (
                          <button onClick={() => setShowAllLow(v => !v)}
                            className="text-sm font-mono text-red-400 border border-red-200 bg-white px-3 py-1 rounded-lg hover:bg-red-50 transition-colors">
                            {showAllLow ? 'Show less' : `+${low.length - LIMIT} more`}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })()}

            {/* Product list */}
            {filtered.length === 0 && (
              <p className="text-center text-[#85b89e] font-mono text-base py-10 tracking-wider">
                {searchTerm ? '— no results —' : '— no products yet —'}
              </p>
            )}
            <div className="space-y-2 pb-4">
              {filtered.map(p => {
                const priceUsd = p.priceUsd ?? 0
                const lbpVal = lbp(priceUsd)
                const isOut = p.stock === 0
                const isLow = p.stock != null && p.stock > 0 && p.stock < 3
                return (
                  <div key={p.id} className={`rounded-2xl px-5 py-4 flex items-center gap-4 border ${
                    isOut ? 'bg-red-100 border-red-300' :
                    isLow ? 'bg-red-50 border-red-200' :
                    'bg-white border-transparent'
                  }`}>
                    <div className="flex-1 min-w-0">
                      <p className={`font-semibold text-lg ${isOut ? 'text-red-700' : isLow ? 'text-red-600' : 'text-gray-800'}`}>{p.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className={`text-xs font-mono ${isOut ? 'text-red-400' : isLow ? 'text-red-400' : 'text-[#3a8c6e]'}`}>{p.barcode}</p>
                        {p.stock == null ? null : isOut ? (
                          <span className="text-[0.6rem] font-mono bg-red-100 text-red-600 border border-red-300 px-2 py-0.5 rounded-full font-semibold">OUT OF STOCK</span>
                        ) : isLow ? (
                          <span className="text-[0.6rem] font-mono bg-red-100 text-red-600 border border-red-200 px-2 py-0.5 rounded-full font-semibold">LOW: {p.stock} left</span>
                        ) : (
                          <span className="text-[0.6rem] font-mono bg-[#eaf6f0] text-[#3a8c6e] border border-[#afd9c4] px-2 py-0.5 rounded-full">{p.stock} in stock</span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-mono text-base font-semibold tabular-nums ${isOut ? 'text-red-600' : isLow ? 'text-red-600' : 'text-gray-700'}`}>${fmtUsd(priceUsd)}</p>
                      {lbpVal != null && (
                        <p className={`font-mono text-sm tabular-nums ${isOut ? 'text-red-400' : isLow ? 'text-red-400' : 'text-gray-500'}`}>{fmt(lbpVal)} <span className="text-xs opacity-60">LBP</span></p>
                      )}
                    </div>
                    <button onClick={() => startEdit(p)}
                      className={`px-5 py-2.5 rounded-xl border text-sm font-mono tracking-wide transition-colors ${isOut ? 'border-red-200 text-red-500 hover:bg-red-100' : isLow ? 'border-red-200 text-red-500 hover:bg-red-100' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                      Edit
                    </button>
                    <button onClick={() => deleteProduct(p.id)}
                      className="px-5 py-2.5 rounded-xl border border-red-100 text-sm text-red-400 hover:bg-red-50 font-mono tracking-wide transition-colors">
                      Del
                    </button>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>

      {/* Hidden file input for Excel import */}
      <input ref={importRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleImportFile} className="hidden" />

      {/* ── Unknown barcode modal ── */}
      {unknownBarcode && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl w-full max-w-lg p-8">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-500 text-xl shrink-0">?</div>
              <div>
                <p className="font-semibold text-gray-800 text-lg">Product not found</p>
                <p className="text-sm text-gray-400 font-mono">{unknownBarcode}</p>
              </div>
            </div>
            <p className="text-gray-500 text-sm mt-3 mb-6">This barcode isn't in the database. Fill in the details below to add it, or cancel to skip.</p>
            <div className="space-y-3">
              <div>
                <label className="font-mono text-[0.6rem] tracking-widest text-gray-400 block mb-1.5">PRODUCT NAME</label>
                <input
                  autoFocus
                  value={quickAdd.name}
                  onChange={e => setQuickAdd(q => ({ ...q, name: e.target.value }))}
                  onKeyDown={e => e.key === 'Enter' && saveQuickAdd()}
                  placeholder="e.g. Bread 500g"
                  className="w-full border border-gray-200 rounded-xl px-5 py-4 text-base focus:outline-none focus:ring-2 focus:ring-[#3a8c6e]/20 focus:border-[#3a8c6e] transition-colors"
                />
              </div>
              <div>
                <label className="font-mono text-[0.6rem] tracking-widest text-gray-400 block mb-1.5">PRICE ($)</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#3a8c6e] font-mono font-semibold">$</span>
                  <input
                    value={quickAdd.price}
                    onChange={e => setQuickAdd(q => ({ ...q, price: fmtUsdInput(e.target.value) }))}
                    onKeyDown={e => e.key === 'Enter' && saveQuickAdd()}
                    placeholder="0.00"
                    type="text"
                    inputMode="decimal"
                    className="w-full border border-[#afd9c4] bg-[#eaf6f0] rounded-xl pl-8 pr-4 py-4 text-base font-mono focus:outline-none focus:ring-2 focus:ring-[#3a8c6e]/20 focus:border-[#3a8c6e] transition-colors"
                  />
                </div>
                {quickAdd.price && usdRate > 0 && (
                  <p className="text-xs text-[#3a8c6e] font-mono mt-1.5">
                    = {fmt(Math.round(Number(quickAdd.price) * usdRate))} LBP
                  </p>
                )}
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-mono text-[0.6rem] tracking-widests text-gray-400">STOCK QTY <span className="text-gray-300">— optional</span></label>
                  {quickAdd.stock !== '' && (
                    <button onClick={() => setQuickAdd(q => ({ ...q, stock: '' }))} className="text-[0.6rem] font-mono text-gray-300 hover:text-red-400 tracking-widest transition-colors">CLEAR</button>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setQuickAdd(q => ({ ...q, stock: q.stock === '' ? '' : String(Math.max(0, Number(q.stock) - 1)) }))}
                    disabled={quickAdd.stock === '' || Number(quickAdd.stock) === 0}
                    className="w-12 h-12 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 text-xl font-bold flex items-center justify-center transition-all"
                  >−</button>
                  <input
                    value={quickAdd.stock}
                    onChange={e => setQuickAdd(q => ({ ...q, stock: e.target.value.replace(/\D/g, '') }))}
                    onKeyDown={e => e.key === 'Enter' && saveQuickAdd()}
                    placeholder="—"
                    type="text"
                    inputMode="numeric"
                    className="flex-1 border border-gray-200 rounded-xl px-4 py-3 text-xl font-mono text-center focus:outline-none focus:ring-2 focus:ring-[#3a8c6e]/20 focus:border-[#3a8c6e] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setQuickAdd(q => ({ ...q, stock: String(Number(q.stock || 0) + 1) }))}
                    className="w-12 h-12 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 text-xl font-bold flex items-center justify-center transition-all"
                  >+</button>
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => { setUnknownBarcode(null); scanRef.current?.focus() }}
                className="flex-1 py-4 rounded-xl border border-gray-200 text-base text-gray-500 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={saveQuickAdd}
                disabled={!quickAdd.name.trim() || !quickAdd.price}
                className="flex-1 py-4 rounded-xl bg-[#1a3d2b] text-white text-base font-medium hover:bg-[#265c40] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Add & scan to cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Excel import modal ── */}
      {importData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl w-full max-w-lg p-8">
            <p className="font-mono text-xs tracking-[0.35em] text-center text-[#3a8c6e] mb-1">IMPORT FROM EXCEL</p>
            <p className="text-center text-gray-400 text-sm mb-6">{importData.rows.length} rows found — map your columns below</p>

            <div className="space-y-3 mb-6">
              {[
                { label: 'PRODUCT NAME', key: 'name' },
                { label: 'BARCODE', key: 'barcode' },
                { label: 'PRICE ($)', key: 'price' },
              ].map(({ label, key }) => (
                <div key={key} className="flex items-center gap-4">
                  <span className="font-mono text-[0.6rem] tracking-widest text-gray-400 w-32 shrink-0">{label}</span>
                  <select
                    value={importMapping[key]}
                    onChange={e => setImportMapping(m => ({ ...m, [key]: e.target.value }))}
                    className="flex-1 border border-gray-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#3a8c6e]/20 focus:border-[#3a8c6e]"
                  >
                    <option value="">— select column —</option>
                    {importData.headers.map((h, i) => (
                      <option key={i} value={String(i)}>{h}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            {/* Preview */}
            <div className="bg-gray-50 rounded-xl p-3 mb-6 overflow-x-auto">
              <p className="font-mono text-[0.58rem] tracking-widest text-gray-400 mb-2">PREVIEW (first 3 rows)</p>
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    {importData.headers.map((h, i) => (
                      <th key={i} className="text-left font-mono text-[0.6rem] text-gray-400 pr-4 pb-1">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {importData.rows.slice(0, 3).map((row, i) => (
                    <tr key={i}>
                      {importData.headers.map((_, j) => (
                        <td key={j} className="pr-4 py-0.5 text-gray-600 truncate max-w-[120px]">{String(row[j] ?? '')}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setImportData(null)}
                className="flex-1 py-4 rounded-xl border border-gray-200 text-base text-gray-500 hover:bg-gray-50 transition-colors">
                Cancel
              </button>
              <button
                onClick={runImport}
                disabled={!importMapping.name && importMapping.name !== 0 || !importMapping.barcode && importMapping.barcode !== 0 || !importMapping.price && importMapping.price !== 0}
                className="flex-1 py-4 rounded-xl bg-[#1a3d2b] text-white text-base font-medium hover:bg-[#265c40] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Import {importData.rows.length} products
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ── */}
      {toast && (
        <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-full text-sm font-mono tracking-wide text-white shadow-lg z-50 whitespace-nowrap ${toast.error ? 'bg-red-500' : 'bg-[#1a3d2b]'}`}>
          {toast.msg}
        </div>
      )}

      {/* ── Checkout modal ── */}
      {showCheckout && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowCheckout(false)}>
          <div className="bg-white rounded-3xl w-full max-w-lg p-8" onClick={e => e.stopPropagation()}>
            <p className="font-mono text-xs tracking-[0.35em] text-center text-[#3a8c6e] mb-6">CHECKOUT</p>
            <div className="space-y-3 mb-6 max-h-64 overflow-y-auto">
              {cart.map(item => {
                const priceUsd = item.priceUsd ?? 0
                const lbpVal = lbp(priceUsd)
                return (
                  <div key={item.pid} className="flex justify-between text-base">
                    <span className="text-gray-700">{item.name} <span className="text-gray-400">×{item.qty}</span></span>
                    <div className="text-right">
                      {currency === 'usd' || lbpVal == null ? (
                        <>
                          <span className="font-mono font-medium tabular-nums">${fmtUsd(priceUsd * item.qty)}</span>
                          {lbpVal != null && <p className="text-xs text-gray-400 font-mono">{fmt(lbpVal * item.qty)} LBP</p>}
                        </>
                      ) : (
                        <>
                          <span className="font-mono font-medium tabular-nums">{fmt(lbpVal * item.qty)}</span>
                          <p className="text-xs text-gray-400 font-mono">${fmtUsd(priceUsd * item.qty)}</p>
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="border-t border-gray-100 pt-5 mb-6">
              {currency === 'usd' || !usdRate ? (
                <>
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-xs tracking-widest text-gray-400">TOTAL ($)</span>
                    <span className="font-mono text-3xl font-bold text-[#1a3d2b] tabular-nums">${fmtUsd(totalUsd)}</span>
                  </div>
                  {usdRate > 0 && (
                    <div className="flex justify-between items-center mt-1">
                      <span className="font-mono text-xs tracking-widest text-gray-400">TOTAL (LBP)</span>
                      <span className="font-mono text-xl font-semibold text-[#3a8c6e] tabular-nums">{fmt(total)}</span>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-xs tracking-widest text-gray-400">TOTAL (LBP)</span>
                    <span className="font-mono text-3xl font-bold text-[#1a3d2b] tabular-nums">{fmt(total)}</span>
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <span className="font-mono text-xs tracking-widest text-gray-400">TOTAL ($)</span>
                    <span className="font-mono text-xl font-semibold text-[#3a8c6e] tabular-nums">${fmtUsd(totalUsd)}</span>
                  </div>
                </>
              )}
            </div>
            <div className="flex gap-3">
              <button onClick={printReceipt}
                className="flex-1 py-4 rounded-2xl border border-[#1a3d2b] text-[#1a3d2b] font-mono tracking-widest text-base hover:bg-[#eaf6f0] active:scale-[0.98] transition-all">
                🖨 PRINT
              </button>
              <button onClick={completeSale}
                className="flex-1 bg-[#1a3d2b] text-white py-4 rounded-2xl font-mono tracking-widest text-base hover:bg-[#265c40] active:scale-[0.98] transition-all">
                COMPLETE SALE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Rename store modal ── */}
      {renamingStore && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl w-96 p-8">
            <p className="font-mono text-xs tracking-[0.35em] text-center text-[#3a8c6e] mb-5">STORE NAME</p>
            <input
              value={tempName}
              onChange={e => setTempName(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') handleRenameStore()
                if (e.key === 'Escape') setRenamingStore(false)
              }}
              autoFocus
              className="w-full border border-gray-200 rounded-xl px-5 py-4 font-mono text-center text-base focus:outline-none focus:ring-2 focus:ring-[#3a8c6e]/20"
            />
            <div className="flex gap-3 mt-5">
              <button onClick={() => setRenamingStore(false)}
                className="flex-1 py-3.5 rounded-xl border border-gray-200 font-mono text-xs tracking-widest text-gray-500 hover:bg-gray-50">
                CANCEL
              </button>
              <button onClick={handleRenameStore}
                className="flex-1 py-3.5 rounded-xl bg-[#1a3d2b] text-white font-mono text-xs tracking-widest hover:bg-[#265c40]">
                SAVE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── LBP Rate modal ── */}
      {showRateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl w-96 p-8">
            <p className="font-mono text-xs tracking-[0.35em] text-center text-[#3a8c6e] mb-1">LBP EXCHANGE RATE</p>
            <p className="text-center text-gray-400 text-sm mb-5">How many LBP per $1?</p>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-mono text-sm">$1 =</span>
              <input
                value={tempRate}
                onChange={e => setTempRate(fmtPriceInput(e.target.value))}
                onKeyDown={e => {
                  if (e.key === 'Enter') saveRate()
                  if (e.key === 'Escape') setShowRateModal(false)
                }}
                autoFocus
                placeholder="89,500"
                type="text"
                inputMode="numeric"
                className="w-full border border-gray-200 rounded-xl pl-14 pr-14 py-4 font-mono text-center text-base focus:outline-none focus:ring-2 focus:ring-[#3a8c6e]/20"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-mono text-sm">LBP</span>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowRateModal(false)}
                className="flex-1 py-3.5 rounded-xl border border-gray-200 font-mono text-xs tracking-widest text-gray-500 hover:bg-gray-50">
                CANCEL
              </button>
              <button
                onClick={saveRate}
                disabled={!tempRate}
                className="flex-1 py-3.5 rounded-xl bg-[#1a3d2b] text-white font-mono text-xs tracking-widest hover:bg-[#265c40] disabled:opacity-40 disabled:cursor-not-allowed">
                SAVE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
