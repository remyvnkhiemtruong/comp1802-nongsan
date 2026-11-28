/* State and recovery for the static demo. No server-side authorization. */
'use strict';
const Store = (() => {
  const prefix = 'comp1802:' + CONFIG.slug + ':';
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(36)).join('');
  function read(name, fallback) {
    try { return JSON.parse(localStorage.getItem(prefix + name)) ?? fallback; } catch { return fallback; }
  }
  function write(name, value) {
    localStorage.setItem(prefix + name, JSON.stringify(value));
  }
  function array(name) { const v = read(name, []); return Array.isArray(v) ? v : []; }
  function users() { return array('users').filter(u => u && typeof u.email === 'string' && typeof u.id === 'string'); }
  function user() {
    const s = read('session', null);
    return s && users().find(u => u.id === s.id && u.email === s.email) || null;
  }
  const cartName = u => u ? 'cart:user:' + u.id : 'cart:guest';
  function normalize(input) {
    const map = new Map();
    if (!Array.isArray(input)) return [];
    for (const x of input) {
      if (!x || !Number.isInteger(x.id) || !CONFIG.items.some(p => p.id === x.id && Number.isFinite(p.price) && p.price > 0) || !Number.isInteger(x.qty) || x.qty <= 0 || !Number.isFinite(x.qty)) continue;
      map.set(x.id, Math.min(50, (map.get(x.id) || 0) + x.qty));
    }
    return Array.from(map, ([id, qty]) => ({id, qty}));
  }
  function recoverMerge() {
    const tx = read('merge-pending', null);
    if (!tx) return;
    write(tx.target, normalize(tx.merged));
    write('cart:guest', []);
    write('merge-pending', null);
  }
  function recoverOrder(u) {
    if (!u) return;
    const orders = array('orders');
    const pending = orders.filter(o => o && o.userId === u.id && o.cartCleared === false);
    if (!pending.length) return;
    // All mutations run recovery first, so no new items can be erased here.
    write(cartName(u), Array.isArray(pending[0].cartAfter) ? normalize(pending[0].cartAfter) : []);
    pending.forEach(o => { o.cartCleared = true; });
    write('orders', orders);
  }
  function migrate() {
    const old = array('users');
    let changed = false;
    old.forEach(u => {
      if (!u || typeof u.email !== 'string') return;
      if (!u.id) { u.id = uuid(); changed = true; }
      const email = u.email.trim().toLowerCase();
      if (email !== u.email) { u.email = email; changed = true; }
    });
    if (changed) write('users', old);
    const s = read('session', null);
    if (s && !s.id) {
      const u = old.find(u => u && u.email === String(s.email).trim().toLowerCase());
      write('session', u ? {id:u.id, email:u.email, name:u.name} : null);
    } else if (s && !user()) write('session', null);
    if (!read('migration-v5', false)) {
      const legacy = read('cart', null);
      if (legacy !== null) write('cart:legacy', legacy);
      // Unowned old cart is archived, never assigned to the active account.
      if (legacy !== null && !user() && read('cart:guest', null) === null) write('cart:guest', normalize(legacy));
      write('migration-v5', true);
    }
    recoverMerge();
    recoverOrder(user());
  }
  function cart(u = user()) { recoverMerge(); recoverOrder(u); return normalize(read(cartName(u), [])); }
  function setCart(value, u = user()) { recoverMerge(); recoverOrder(u); const next = normalize(value); write(cartName(u), next); return next; }
  function login(u) {
    recoverMerge();
    recoverOrder(u);
    const guest = normalize(read('cart:guest', []));
    if (guest.length) {
      const merged = normalize([...normalize(read(cartName(u), [])), ...guest]);
      const selected = read('selection:cart:guest', null);
      if (Array.isArray(selected)) write('selection:' + cartName(u), selected.filter(id => guest.some(x => x.id === id)));
      write('merge-pending', {target:cartName(u), merged});
      recoverMerge();
    }
    write('session', {id:u.id, name:u.name, email:u.email});
  }
  function logout() { recoverOrder(user()); write('session', null); }
  function loginDemo(identifier) {
    const email = String(identifier || '').trim().toLowerCase();
    if (!email || email.length > 254) throw Error('Vui lòng nhập tên tài khoản hoặc email (tối đa 254 ký tự).');
    const all = users();
    let u = all.find(x => x.email === email);
    if (!u) {
      u = {id:uuid(), name:(email.split('@')[0] || email).slice(0,100), email, demo:true, createdAt:new Date().toISOString()};
      write('users', [...all, u]);
    }
    login(u);
    return u;
  }
  function totals(value) {
    const subtotal = normalize(value).reduce((s,x) => s + CONFIG.items.find(p=>p.id===x.id).price*x.qty, 0);
    const shipping = subtotal && subtotal < 200000 ? 25000 : 0;
    return {subtotal, shipping, total:subtotal+shipping};
  }
  async function digest(password, salt, version) {
    if (!window.isSecureContext || !crypto.subtle) throw Error('Hãy mở website bằng HTTPS hoặc localhost để sử dụng tài khoản.');
    const bytes = new TextEncoder();
    let result;
    if (version === 'pbkdf2-v1') {
      const k = await crypto.subtle.importKey('raw', bytes.encode(password), 'PBKDF2', false, ['deriveBits']);
      result = await crypto.subtle.deriveBits({name:'PBKDF2', salt:bytes.encode(salt), iterations:210000, hash:'SHA-256'}, k, 256);
    } else result = await crypto.subtle.digest('SHA-256', bytes.encode(salt + password));
    return Array.from(new Uint8Array(result), n=>n.toString(16).padStart(2,'0')).join('');
  }
  async function setPassword(u, password) {
    u.salt = uuid(); u.passwordVersion = 'pbkdf2-v1';
    u.hash = await digest(password, u.salt, u.passwordVersion);
  }
  function returnTo(value) {
    if (typeof value !== 'string' || !/^(products|product|checkout|account|suggest|index|cart)\.html(?:[?#][^\\]*)?$/.test(value)) return 'account.html';
    return value;
  }
  return {prefix, uuid, read, write, array, users, user, cartName, normalize, migrate, cart, setCart, login, loginDemo, logout, totals, digest, setPassword, returnTo};
})();
