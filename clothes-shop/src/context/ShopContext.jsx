import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

const ShopContext = createContext();

const ADMIN_EMAIL = 'valiaswear@gmail.com';

export function totalStock(sizes) {
  if (!sizes || Array.isArray(sizes)) return 0;
  return Object.values(sizes).reduce((a, b) => a + Number(b), 0);
}

function loadLocal(key, fallback) {
  try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : fallback; }
  catch { return fallback; }
}

const defaultStoreInfo = {
  locationText: 'Zgharta, Lebanon', mapsUrl: '', whatsappNumber: '96171991366',
  instagram: '', facebook: '', tiktok: '',
};

const mapProduct = (p) => ({
  id: p.id,
  name: p.name,
  category: p.category || '',
  type: p.type || '',
  price: Number(p.price),
  salePrice: p.sale_price ? Number(p.sale_price) : null,
  material: p.material || null,
  description: p.description || '',
  images: p.images || [],
  colors: p.colors || [],
  sizes: p.sizes || {},
  featured: p.featured || false,
  isNew: p.is_new || false,
});

const mapOrder = (o) => ({
  id: o.id,
  customer: o.customer,
  customerId: o.customer_id,
  customerEmail: o.customer_email,
  phone: o.phone,
  paymentMethod: o.payment_method,
  delivery: o.delivery || {},
  items: o.items || [],
  total: Number(o.total),
  status: o.status,
  customerConfirmed: o.customer_confirmed,
  date: o.date,
});

export function ShopProvider({ children }) {
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [storeInfo, setStoreInfo] = useState(defaultStoreInfo);
  const [currentUser, setCurrentUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [cart, setCart] = useState(() => loadLocal('shop_cart', []));
  const [wishlist, setWishlist] = useState(() => loadLocal('shop_wishlist', []));

  useEffect(() => { localStorage.setItem('shop_cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { localStorage.setItem('shop_wishlist', JSON.stringify(wishlist)); }, [wishlist]);

  const loadData = useCallback(async () => {
    try {
      const [
        { data: prods },
        { data: cats },
        { data: settings },
        { data: allOrders },
        { data: profiles },
        { data: { session } },
      ] = await Promise.all([
        supabase.from('products').select('*').order('created_at', { ascending: false }),
        supabase.from('categories').select('*').order('id'),
        supabase.from('store_settings').select('*').eq('id', 1).single(),
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('*'),
        supabase.auth.getSession(),
      ]);

      setProducts((prods || []).map(mapProduct));
      setCategories(cats || []);
      setOrders((allOrders || []).map(mapOrder));
      setUsers(profiles || []);

      if (settings) {
        setStoreInfo({
          locationText: settings.location_text || 'Zgharta, Lebanon',
          mapsUrl: settings.maps_url || '',
          whatsappNumber: settings.whatsapp_number || '96171991366',
          instagram: settings.instagram || '',
          facebook: settings.facebook || '',
          tiktok: settings.tiktok || '',
        });
      }

      if (session?.user) {
        const u = session.user;
        setCurrentUser({ id: u.id, name: u.user_metadata?.name || u.email, email: u.email });
        setIsAdmin(u.email === ADMIN_EMAIL);
      }
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const u = session.user;
        setCurrentUser({ id: u.id, name: u.user_metadata?.name || u.email, email: u.email });
        setIsAdmin(u.email === ADMIN_EMAIL);
      } else {
        setCurrentUser(null);
        setIsAdmin(false);
      }
    });
    return () => subscription.unsubscribe();
  }, [loadData]);

  // ─── Auth ────────────────────────────────────────────────────────────────────
  const signUp = async (name, email, password) => {
    const { error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
    if (error) {
      if (error.message?.toLowerCase().includes('rate limit')) {
        return { error: 'Too many sign-ups right now. Please try again in a few minutes.' };
      }
      return { error: error.message };
    }
    return { success: true };
  };

  const signIn = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: 'Invalid email or password.' };
    return { success: true };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const adminLogin = async (email, password) => {
    if (email.toLowerCase() !== ADMIN_EMAIL) return false;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return false;
    setIsAdmin(true);
    return true;
  };

  const adminLogout = async () => {
    await supabase.auth.signOut();
    setIsAdmin(false);
  };

  const requestPasswordReset = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) return { error: error.message };
    return { success: true };
  };

  const resetPassword = async (newPassword) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { error: error.message };
    return { success: true };
  };

  // ─── Store settings ───────────────────────────────────────────────────────────
  const updateStoreInfo = async (updates) => {
    const map = {
      locationText: 'location_text', mapsUrl: 'maps_url', whatsappNumber: 'whatsapp_number',
      instagram: 'instagram', facebook: 'facebook', tiktok: 'tiktok',
    };
    const dbUpdates = {};
    Object.entries(updates).forEach(([k, v]) => { if (map[k]) dbUpdates[map[k]] = v; });
    await supabase.from('store_settings').update(dbUpdates).eq('id', 1);
    setStoreInfo(prev => ({ ...prev, ...updates }));
  };

  // ─── Categories ───────────────────────────────────────────────────────────────
  const addCategory = async (label) => {
    const name = label.trim().toLowerCase().replace(/\s+/g, '-');
    if (!name || categories.find(c => c.name === name)) return false;
    const { data, error } = await supabase.from('categories').insert({ name, label: label.trim() }).select().single();
    if (error) return false;
    setCategories(prev => [...prev, data]);
    return true;
  };

  const updateCategory = async (id, label) => {
    await supabase.from('categories').update({ label: label.trim() }).eq('id', id);
    setCategories(prev => prev.map(c => c.id === id ? { ...c, label: label.trim() } : c));
  };

  const deleteCategory = async (id) => {
    await supabase.from('categories').delete().eq('id', id);
    setCategories(prev => prev.filter(c => c.id !== id));
  };

  // ─── Products ─────────────────────────────────────────────────────────────────
  const addProduct = async (product) => {
    const { data, error } = await supabase.from('products').insert({
      name: product.name, category: product.category, type: product.type,
      price: product.price, sale_price: product.salePrice || null,
      material: product.material || null, description: product.description,
      images: product.images || [], colors: product.colors || [],
      sizes: product.sizes || {}, featured: product.featured || false, is_new: product.isNew || false,
    }).select().single();
    if (error) { console.error(error); return; }
    setProducts(prev => [mapProduct(data), ...prev]);
  };

  const updateProduct = async (id, updates) => {
    const db = {};
    if (updates.name !== undefined) db.name = updates.name;
    if (updates.category !== undefined) db.category = updates.category;
    if (updates.type !== undefined) db.type = updates.type;
    if (updates.price !== undefined) db.price = updates.price;
    if ('salePrice' in updates) db.sale_price = updates.salePrice;
    if (updates.material !== undefined) db.material = updates.material;
    if (updates.description !== undefined) db.description = updates.description;
    if (updates.images !== undefined) db.images = updates.images;
    if (updates.colors !== undefined) db.colors = updates.colors;
    if (updates.sizes !== undefined) db.sizes = updates.sizes;
    if (updates.featured !== undefined) db.featured = updates.featured;
    if (updates.isNew !== undefined) db.is_new = updates.isNew;
    await supabase.from('products').update(db).eq('id', id);
    setProducts(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  const deleteProduct = async (id) => {
    await supabase.from('products').delete().eq('id', id);
    setProducts(prev => prev.filter(p => p.id !== id));
  };

  // ─── Cart (localStorage) ──────────────────────────────────────────────────────
  const addToCart = (product, size, qty = 1, color = null) => {
    const price = product.salePrice || product.price;
    setCart(prev => {
      const existing = prev.find(i => i.id === product.id && i.size === size && i.color === color);
      if (existing) return prev.map(i => i.id === product.id && i.size === size && i.color === color ? { ...i, qty: i.qty + qty } : i);
      return [...prev, { id: product.id, name: product.name, price, image: product.images?.[0] || '', size, color, qty }];
    });
  };

  const removeFromCart = (id, size) => setCart(prev => prev.filter(i => !(i.id === id && i.size === size)));
  const updateCartQty = (id, size, qty) => {
    if (qty < 1) return removeFromCart(id, size);
    setCart(prev => prev.map(i => i.id === id && i.size === size ? { ...i, qty } : i));
  };
  const clearCart = () => setCart([]);
  const cartTotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  // ─── Orders ───────────────────────────────────────────────────────────────────
  const placeOrder = async ({ name, id: userId, email, phone, paymentMethod, locLat, locLng, locNote }) => {
    const { data, error } = await supabase.from('orders').insert({
      customer_id: userId || null, customer: name, customer_email: email,
      phone, payment_method: paymentMethod,
      delivery: { locLat, locLng, locNote },
      items: [...cart], total: cartTotal, status: 'pending',
      date: new Date().toISOString().split('T')[0],
    }).select().single();
    if (error) { console.error(error); return null; }

    // Deduct stock
    for (const item of cart) {
      const product = products.find(p => p.id === item.id);
      if (!product) continue;
      const newSizes = { ...product.sizes };
      newSizes[item.size] = Math.max(0, (newSizes[item.size] ?? 0) - item.qty);
      let newColors = product.colors?.length ? product.colors.map(c => ({ ...c, sizes: { ...c.sizes } })) : null;
      if (newColors && item.color) {
        const ci = newColors.findIndex(c => c.name === item.color);
        if (ci >= 0) newColors[ci].sizes[item.size] = Math.max(0, (newColors[ci].sizes[item.size] ?? 0) - item.qty);
      }
      const upd = { sizes: newSizes };
      if (newColors) upd.colors = newColors;
      await supabase.from('products').update(upd).eq('id', item.id);
    }

    const { data: updatedProds } = await supabase.from('products').select('*').order('created_at', { ascending: false });
    setProducts((updatedProds || []).map(mapProduct));

    const order = mapOrder(data);
    setOrders(prev => [order, ...prev]);
    clearCart();
    return order;
  };

  const updateOrderStatus = async (id, status) => {
    const order = orders.find(o => o.id === id);
    if (order && !order.status !== 'rejected' && status === 'rejected') {
      for (const item of order.items) {
        const product = products.find(p => p.id === item.id);
        if (!product) continue;
        const newSizes = { ...product.sizes };
        newSizes[item.size] = (newSizes[item.size] ?? 0) + item.qty;
        await supabase.from('products').update({ sizes: newSizes }).eq('id', item.id);
      }
      const { data: updatedProds } = await supabase.from('products').select('*').order('created_at', { ascending: false });
      setProducts((updatedProds || []).map(mapProduct));
    }
    await supabase.from('orders').update({ status }).eq('id', id);
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
  };

  const confirmOrderDelivery = async (id) => {
    await supabase.from('orders').update({ customer_confirmed: true }).eq('id', id);
    setOrders(prev => prev.map(o => o.id === id ? { ...o, customerConfirmed: true } : o));
  };

  // ─── Wishlist (localStorage) ──────────────────────────────────────────────────
  const toggleWishlist = (id) => setWishlist(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const isWishlisted = (id) => wishlist.includes(id);

  return (
    <ShopContext.Provider value={{
      loading,
      storeInfo, updateStoreInfo,
      categories, addCategory, updateCategory, deleteCategory,
      products, addProduct, updateProduct, deleteProduct,
      orders, placeOrder, updateOrderStatus, confirmOrderDelivery,
      cart, addToCart, removeFromCart, updateCartQty, clearCart, cartTotal, cartCount,
      users,
      currentUser, signUp, signIn, signOut,
      isAdmin, adminLogin, adminLogout,
      requestPasswordReset, resetPassword,
      wishlist, toggleWishlist, isWishlisted,
    }}>
      {children}
    </ShopContext.Provider>
  );
}

export const useShop = () => useContext(ShopContext);
