/* VUON SOM - Website Nông Sản Sạch Địa Phương */
'use strict';

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Keep previously shared basket links working after moving checkout to its own page.
function redirectLegacyBasket() {
  if (location.hash === '#basket' && /\/(products|account)\.html$/.test(location.pathname)) location.replace('cart.html');
}
redirectLegacyBasket();
window.addEventListener('hashchange', redirectLegacyBasket);
function say(s) {
  const st = $('#status');
  if (st) {
    st.textContent = s;
    st.style.display = 'block';
    setTimeout(() => { if (st.textContent === s) st.style.display = ''; }, 6000);
  }
  const d = $('#detail[open] #dialog-status');
  if (d) d.textContent = s;
  const delivery = $('#delivery-dialog[open] #delivery-status');
  if (delivery) delivery.textContent = s;
}

const money = n => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n);

const items = CONFIG.items;
let cart = [];
try { Store.migrate(); cart = Store.cart(); } catch { say('Không thể chuyển đổi hoặc đọc bộ nhớ. Dữ liệu cũ được giữ lại; hãy cho phép lưu trữ và tải lại trang.'); }
const suggestions = CONFIG.buyingSuggestions || [];
const normalizeSearch = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
const matchesSearch = (p, q) => normalizeSearch([p.name, p.origin, p.legacyOrigin, p.category, p.description].join(' ')).includes(normalizeSearch(q));
const suggestionLink = q => 'suggest.html?' + new URLSearchParams({q});
document.addEventListener('error', e => { if (e.target.tagName === 'IMG' && !e.target.dataset.fallback) { e.target.dataset.fallback = 'true'; e.target.src = 'images/placeholder.svg'; } }, true);
// Cập nhật số lượng giỏ hàng trên thanh header
function updateCartBadge() {
  const totalQty = cart.reduce((sum, item) => sum + (item.qty || 0), 0);
  $$('.cart-count-badge').forEach(el => {
    el.textContent = totalQty;
    el.style.display = totalQty > 0 ? 'inline-flex' : 'none';
  });
  $$('.badge-count').forEach(el => { el.textContent = totalQty; });
}

// Tạo thẻ hiển thị danh sách sản phẩm nông sản
function cards(list, target) {
  const el = $(target);
  if (!el) return;
  if (!list.length) {
    el.innerHTML = `<div class="empty"><p>Chưa có nông sản phù hợp với tìm kiếm của bạn.</p><a class="button" href="${esc(suggestionLink($('#search')?.value || ''))}">Đề xuất nông sản này</a></div>`;
    return;
  }
  el.innerHTML = list.map(p => `<article class="item" data-id="${p.id}"><a class="item-thumb" href="product.html?id=${p.id}"><img src="${esc(p.image)}" alt="${esc(p.name)}" width="320" height="320" loading="lazy"></a><div class="item-body"><small class="item-meta">${esc(p.unit)}</small><h3 class="item-title"><a href="product.html?id=${p.id}">${esc(p.name)}</a></h3><p class="item-origin">${esc(p.origin)}</p><div class="item-foot"><span class="price">${money(p.price)}</span><button type="button" class="btn-add" data-add="${p.id}" aria-label="Thêm ${esc(p.name)} vào giỏ">+ Thêm</button></div></div></article>`).join('');
}

// Tạo thẻ hiển thị các "GỢI Ý NÊN MUA MÓN GÌ" (Shopping Combos / Recommendations)
function renderBuyingSuggestions(list, target) {
  const el = $(target);
  if (!el) return;
  el.innerHTML = list.map(sugg => {
    const prods = (sugg.productIds || []).map(id=>items.find(p=>p.id===id)).filter(Boolean);
    return `<article class="sugg-card"><div class="combo-images">${prods.map(p=>`<a href="product.html?id=${p.id}"><img src="${esc(p.image)}" alt="${esc(p.name)}" width="240" height="180" loading="lazy"></a>`).join('')}</div><div class="sugg-card-body"><h3>${esc(sugg.title)}</h3><p>${prods.map(p=>esc(p.name)+' · '+esc(p.unit)).join('<br>')}</p><div class="item-foot"><strong class="price">${money(prods.reduce((sum,p)=>sum+p.price,0))}</strong><button type="button" data-buy-combo="${sugg.productIds.join(',')}">Thêm combo</button></div></div></article>`;
  }).join('');
}

// Hiển thị sản phẩm và gợi ý mua hàng ở trang chủ
cards(items.slice(0, 8), '#featured');
renderBuyingSuggestions(suggestions, '#combo-list');

function redirectLegacyCombos() {
  if (location.pathname.endsWith('/products.html') && location.hash === '#combos') {
    location.replace('combos.html');
  }
}
redirectLegacyCombos();
window.addEventListener('hashchange', redirectLegacyCombos);

// Danh mục sản phẩm (Catalogue) & Lọc / Tìm kiếm
function catalog(updateURL = true) {
  if (!$('#catalog')) return;
  const q=$('#search').value, category=$('#filter').value, origin=$('#origin-filter').value, sort=$('#sort').value;
  const min=$('#min-price').value, max=$('#max-price').value;
  let list=items.filter(p=>matchesSearch(p,q) && (!category || p.category===category) && (!origin || p.origin===origin) && (min==='' || p.price>=Number(min)) && (max==='' || p.price<=Number(max)));
  if (sort==='asc') list.sort((a,b)=>a.price-b.price);
  if (sort==='desc') list.sort((a,b)=>b.price-a.price);
  if (sort==='az' || sort==='za') list.sort((a,b)=>a.name.localeCompare(b.name,'vi')*(sort==='za'?-1:1));
  cards(list,'#catalog');
  $('#result-count').textContent=`${list.length} sản phẩm`;
  $('#active-filters').innerHTML=[['q',q],['category',category],['origin',origin],['min',min],['max',max]].filter(([,v])=>v).map(([k,v])=>`<button class="secondary filter-chip" type="button" data-clear-filter="${k}">${esc(v)} ×</button>`).join('');
  if(updateURL){const params=new URLSearchParams(); for(const [k,v] of Object.entries({q,category,origin,sort:sort==='default'?'':sort,min,max}))if(v)params.set(k,v);const query=params.toString();history.pushState(null,'',location.pathname+(query?'?'+query:'')+location.hash);}
}
function restoreFilters(){
  const params=new URLSearchParams(location.search);
  for(const [key,id] of Object.entries({q:'search',category:'filter',origin:'origin-filter',sort:'sort',min:'min-price',max:'max-price'}))$('#'+id).value=params.get(key)||(key==='sort'?'default':'');
  catalog(false);
}
if($('#catalog')){
  $('#filter').innerHTML='<option value="">Tất cả danh mục</option>'+CONFIG.categories.map(c=>`<option>${esc(c)}</option>`).join('');
  $('#origin-filter').innerHTML='<option value="">Tất cả xuất xứ</option>'+[...new Set(items.map(p=>p.origin))].sort((a,b)=>a.localeCompare(b,'vi')).map(o=>`<option>${esc(o)}</option>`).join('');
  restoreFilters();
  let debounce;
  for(const id of ['search','filter','origin-filter','sort','min-price','max-price'])$('#'+id).addEventListener('input',()=>{clearTimeout(debounce);debounce=setTimeout(()=>catalog(),id==='search'?180:0);});
  $('#clear-filters').addEventListener('click',()=>{history.pushState(null,'',location.pathname);restoreFilters();});
  $('#active-filters').addEventListener('click',e=>{const key=e.target.closest('[data-clear-filter]')?.dataset.clearFilter; if(!key)return;const ids={q:'search',category:'filter',origin:'origin-filter',min:'min-price',max:'max-price'};$('#'+ids[key]).value='';catalog();});
  window.addEventListener('popstate',restoreFilters);
}

// ==========================================
// TÍNH NĂNG: GỢI Ý HÔM NAY MUA MÓN GÌ KHI ẤN SEARCH
// ==========================================
function initSearchSuggestions() {
  const searchForms = $$('.header-search, .toolbar');

  searchForms.forEach(container => {
    const input = container.querySelector('input[type="search"]');
    if (!input) return;

    // Tạo hộp dropdown gợi ý mua hàng nếu chưa có
    let dropdown = container.querySelector('.search-suggestions-dropdown');
    if (!dropdown) {
      dropdown = document.createElement('div');
      dropdown.className = 'search-suggestions-dropdown';
      dropdown.style.display = 'none';
      container.style.position = 'relative';
      container.appendChild(dropdown);
    }

    const renderDropdownContent = (keyword = '') => {
      const q = keyword.trim().toLowerCase();

      // Các món nông sản gợi ý mua nhiều nhất hôm nay
      const recommendedItems = q
        ? items.filter(p => matchesSearch(p, q))
        : [
            items.find(p => p.id === 1), // Cải thìa Đà Lạt
            items.find(p => p.id === 2), // Cà chua bi Đơn Dương
            items.find(p => p.id === 3), // Cam sành Cái Bè
            items.find(p => p.id === 4), // Gạo lứt Điện Biên
            items.find(p => p.id === 6), // Khoai mật Langbiang
            items.find(p => p.id === 7), // Bưởi da xanh Bến Tre
            items.find(p => p.id === 5)  // Mật ong Gia Lai
          ].filter(Boolean);

      dropdown.innerHTML = `
        <div class="sugg-header">
          <span><strong>Gợi ý tìm kiếm</strong></span>
          <small class="sugg-hint">${q ? `Kết quả cho "${esc(keyword)}"` : 'Một vài món trong gian hàng'}</small>
        </div>
        <div class="sugg-items-list">
          ${recommendedItems.length ? recommendedItems.map(p => `
            <div class="sugg-item-row" data-search-item="${p.id}">
              <img src="${esc(p.image)}" alt="${esc(p.name)}" class="sugg-item-thumb">
              <div class="sugg-item-info">
                <a href="products.html?item=${p.id}" data-open="${p.id}"><strong>${esc(p.name)}</strong></a>
                <small>${esc(p.origin || '')} · <span class="sugg-price">${money(p.price)} / ${esc(p.unit)}</span></small>
              </div>
              <button type="button" class="btn-sugg-buy" data-add="${p.id}" title="Thêm vào giỏ">+ Mua ngay</button>
            </div>
          `).join('') : `<p class="sugg-empty">Không tìm thấy nông sản phù hợp.</p><a href="${esc(suggestionLink(keyword))}">Đề xuất nông sản này</a>`}
        </div>

        <div class="sugg-header" style="margin-top: 14px;">
          <span><strong>Chọn nhanh theo nhu cầu:</strong></span>
        </div>
        <div class="sugg-tags-cloud">
          ${[
            { label: 'Rau nấu canh', query: 'cải thìa' },
            { label: 'Rau trộn salad', query: 'cà chua' },
            { label: 'Cam vắt nước', query: 'cam sành' },
            { label: 'Gạo lứt ăn kiêng', query: 'gạo lứt' },
            { label: 'Khoai bắp ăn sáng', query: 'khoai' },
            { label: 'Mật ong rừng', query: 'mật ong' },
            { label: 'Nấm khô nấu canh', query: 'nấm hương' },
            { label: 'Bưởi tráng miệng', query: 'bưởi' }
          ].map(tag => `
            <button type="button" class="sugg-tag-btn" data-search-tag="${esc(tag.query)}">${esc(tag.label)}</button>
          `).join('')}
        </div>
      `;
    };

    container.addEventListener('keydown', e => { if (e.key === 'Escape') { dropdown.style.display = 'none'; input.focus(); } });
    container.addEventListener('focusout', () => setTimeout(() => { if (!container.contains(document.activeElement)) dropdown.style.display = 'none'; }, 0));
    // Khi người dùng bấm vào ô search
    input.addEventListener('focus', () => {
      renderDropdownContent(input.value);
      dropdown.style.display = 'block';
    });

    // Khi người dùng gõ tìm kiếm
    input.addEventListener('input', () => {
      renderDropdownContent(input.value);
      dropdown.style.display = 'block';
    });

    // Bắt sự kiện chọn từ khóa hoặc mua hàng trong dropdown
    dropdown.addEventListener('click', e => {
      // Bấm vào tag nhu cầu
      const tagBtn = e.target.closest('[data-search-tag]');
      if (tagBtn) {
        input.value = tagBtn.dataset.searchTag;
        dropdown.style.display = 'none';
        if (location.pathname.endsWith('products.html')) {
          if ($('#search')) $('#search').value = tagBtn.dataset.searchTag;
          catalog();
        } else {
          location.href = 'products.html?q=' + encodeURIComponent(tagBtn.dataset.searchTag);
        }
        return;
      }

      // Bấm vào hàng sản phẩm để xem chi tiết
      const rowItem = e.target.closest('[data-search-item]');
      if (rowItem && !e.target.closest('[data-add], [data-open]')) {
        openItem(rowItem.dataset.searchItem);
        dropdown.style.display = 'none';
      }
    });
  });

  // Đóng dropdown khi click ra ngoài
  document.addEventListener('click', e => {
    if (!e.target.closest('.header-search') && !e.target.closest('.toolbar')) {
      $$('.search-suggestions-dropdown').forEach(d => d.style.display = 'none');
    }
  });
}
initSearchSuggestions();

function changeCart(transform, message) {
  try { cart = Store.setCart(transform(Store.cart())); updateCartBadge(); basket(); if (message) say(message); return true; }
  catch { say('Không thể lưu giỏ hàng. Dữ liệu đã lưu vẫn được giữ lại.'); return false; }
}
function add(id, qty = 1) {
  id = Number(id);
  if (!items.some(p=>p.id===id) || !Number.isInteger(qty) || qty<1 || qty>50) { say('Số lượng phải là số nguyên từ 1 đến 50.'); return; }
  changeCart(current => [...current, {id,qty}], 'Đã lưu sản phẩm vào giỏ (tối đa 50 mỗi loại).');
}
function addCombo(ids) {
  changeCart(current => [...current, ...[...new Set(ids.split(',').map(Number))].map(id=>({id,qty:1}))], 'Đã lưu combo vào giỏ đi chợ.');
}
// Giao diện giỏ hàng và Đặt hàng
function basket() { if (typeof renderBasket === 'function') renderBasket(); }

basket();
updateCartBadge();

// Mở hộp thoại Chi tiết Nông sản (Dialog Modal)
function openItem(id) { location.href='product.html?id='+encodeURIComponent(id); }

// Bắt sự kiện click toàn trang
document.addEventListener('click', e => {
  const b = e.target.closest('button') || e.target.closest('a');
  if (!b) return;

  // Mở chi tiết nông sản
  if (b.dataset.open) {
    e.preventDefault();
    openItem(b.dataset.open);
  }

  // Thêm nhanh 1 sản phẩm vào giỏ
  if (b.dataset.add) {
    add(b.dataset.add, 1);
  }

  // Mua trọn bộ combo gợi ý
  if (b.dataset.buyCombo) {
    addCombo(b.dataset.buyCombo);
  }

  // Thêm từ modal chi tiết
  if (b.dataset.addModal) {
    const qty = Number($('#modal-qty')?.value);
    add(b.dataset.addModal, qty);
    $('#detail')?.close();
  }

  if (b.dataset.qty) changeCart(current => current.map(x=>x.id===Number(b.dataset.qty) ? {...x, qty:Math.max(1,Math.min(50,x.qty+Number(b.dataset.delta)))} : x));
  if (b.dataset.remove) changeCart(current => current.filter(x=>x.id!==Number(b.dataset.remove)), 'Đã xóa mặt hàng khỏi giỏ.');
});

// Đóng modal chi tiết
$('#close-detail')?.addEventListener('click', () => $('#detail')?.close());

// Tự động mở chi tiết nếu có query param ?item=ID
if (new URLSearchParams(location.search).has('item')) {
  const itemId = Number(new URLSearchParams(location.search).get('item'));
  if (itemId) openItem(itemId);
}

// Hiển thị danh sách đánh giá tại trang Feedback
function renderFeedbacks() {
  const container = $('#feedback-list');
  if (!container) return;

  const allFeedbacks = Store.array('feedback').filter(f=>f && typeof f.message==='string');
  if(!allFeedbacks.length){container.innerHTML='<h2>Góp ý đã lưu</h2><p>Chưa có góp ý nào. Bạn có thể chia sẻ ý kiến bằng biểu mẫu phía trên.</p>';return;}
  container.innerHTML = `
    <h2>Đánh giá & Góp ý</h2>
    <div class="reviews-grid">
      ${allFeedbacks.map(f => `
        <div class="review-card">
          <div class="review-stars">${'★'.repeat(Math.max(1, Math.min(5, Math.trunc(Number(f.rating)) || 5)))}${'☆'.repeat(5 - (Math.max(1, Math.min(5, Math.trunc(Number(f.rating)) || 5))))}</div>
          <p class="review-msg">"${esc(f.message)}"</p>
          <div class="review-meta">
            <strong>${esc(f.name)}</strong>
            <small class="muted">${new Date(f.date).toLocaleDateString('vi-VN')}</small>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}
renderFeedbacks();

// Account UI and order history follow the current local account.
function renderAccount() {
  const u = Store.user();
  $$('[data-account-link]').forEach(a => { a.href = u ? 'account.html' : 'login.html'; a.textContent = u ? `Chào, ${u.name}` : 'Tài khoản'; });
  const path = location.pathname.split('/').pop();
  if (['account.html','change-password.html'].includes(path) && !u) {
    $('#main').hidden = true;
    location.replace('login.html?returnTo=' + encodeURIComponent(path === 'account.html' ? path : 'account.html'));
    return;
  }
  if (['login.html','register.html'].includes(path) && u) {
    $('#main').hidden = true;
    location.replace(Store.returnTo(new URLSearchParams(location.search).get('returnTo')));
    return;
  }
  if (path === 'change-password.html' && u?.demo) {
    $('#main').hidden = true;
    location.replace('account.html');
    return;
  }
  const el = $('#account');
  if (el) el.innerHTML = u ? `<div class="user-profile-badge"><p>Họ tên: <strong>${esc(u.name)}</strong></p><p>${u.demo ? 'Tài khoản' : 'Email'}: ${esc(u.email)}</p><div class="actions">${u.demo ? '' : '<a class="button secondary" href="change-password.html">Đổi mật khẩu</a>'}<button type="button" id="logout">Đăng xuất</button></div></div>` : '';
  $('#logout')?.addEventListener('click', () => {
    try { Store.logout(); cart = Store.cart(); updateCartBadge(); basket(); renderAccount(); renderOrderHistory(); }
    catch { say('Không thể đăng xuất vì bộ nhớ đang bị chặn.'); }
  });
  renderOrderHistory();
}
  function renderOrderSuccess(order) {
    const el = $('#cart-section');
    if (!el) return;
    el.innerHTML = `<div class="order-success-card">
      <div class="success-icon" aria-hidden="true">✓</div>
      <h2 id="order-success-title" tabindex="-1">Đặt đơn hàng nông sản thành công!</h2>
      <p class="order-code">Mã đơn hàng của bạn: <strong>#${esc(order.code)}</strong></p>
      <div class="order-summary-box">
        <p><strong>Người nhận:</strong> ${esc(order.name)} - ${esc(order.phone)}</p>
        <p><strong>Địa chỉ nhận:</strong> ${esc(order.address)}</p>
        <p><strong>Khung giờ giao:</strong> ${esc(order.timeslot)}</p>
        <p><strong>Phương thức:</strong> ${esc(order.payment)}</p>
        <p class="order-success-total"><strong>Tổng thanh toán:</strong> <span>${money(order.total)}</span></p>
      </div>
      <p class="order-thanks">Cảm ơn bạn đã ủng hộ nông sản địa phương!</p>
      <div class="order-success-actions">
        <a class="button" href="products.html">Tiếp tục đi chợ</a>
        <a class="button outline" href="account.html">Xem lịch sử đơn hàng</a>
      </div>
    </div>`;
    $('#order-success-title')?.focus({preventScroll:true});
    el.scrollIntoView({block:'start'});
  }

  function renderOrderHistory() {
  const el = $('#order-history');
  if (!el) return;
  const u = Store.user();
  const orders = u ? Store.array('orders').filter(o => o && o.userId === u.id) : [];
  el.innerHTML = '<h2>Lịch sử đơn hàng</h2>' + (orders.length ? orders.map(o=>`<article class="order-item-card"><div class="order-head"><strong>Đơn #${esc(o.code)}</strong><time>${esc(new Date(o.date).toLocaleString('vi-VN'))}</time></div><p>Trạng thái: Đã đặt hàng</p><p>${esc(o.name)} · ${esc(o.phone)}<br>${esc(o.address)}</p><ul>${(Array.isArray(o.itemsDetail) ? o.itemsDetail : []).filter(Boolean).map(x=>`<li>${esc(x.name)}: ${esc(x.qty)} × ${money(x.price)} = ${money(x.qty*x.price)}</li>`).join('')}</ul><p>Tiền sản phẩm: ${money(o.subtotal)} · Phí vận chuyển: ${money(o.shipping)}</p><p><strong>Tổng: ${money(o.total)}</strong></p><p>${esc(o.timeslot)} · ${esc(o.payment)}</p></article>`).join('') : '<p>Bạn chưa có đơn hàng nào.</p>');
}
renderAccount();

// Preserve the checkout destination when switching between login and registration.
if (/\/(login|register)\.html$/.test(location.pathname)) {
  const destination = new URLSearchParams(location.search).get('returnTo');
  if (destination && Store.returnTo(destination) === destination) {
    $$('#main a[href="login.html"], #main a[href="register.html"]').forEach(a => {
      a.href = a.getAttribute('href') + '?' + new URLSearchParams({returnTo:destination});
    });
  }
}

const validEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length<=254;
const validPhone = s => /^(?:0\d{9,10}|\+84\d{9,10})$/.test(s);
const suggestionForm = $('[data-form="suggestion"]');
if (suggestionForm) {
  suggestionForm.elements.category.innerHTML = '<option value="">Chọn danh mục</option>' + [...CONFIG.categories,'Khác'].map(c=>`<option>${esc(c)}</option>`).join('');
  suggestionForm.elements.productName.value = (new URLSearchParams(location.search).get('q') || '').slice(0,120);
  const u = Store.user();
  if (u) { suggestionForm.elements.name.value = u.name; if (validEmail(u.email)) suggestionForm.elements.email.value = u.email; }
}
function textField(data, field, max, required = false) {
  const value = String(data[field] || '').trim();
  if ((required && !value) || value.length>max) throw Error('Vui lòng điền đầy đủ thông tin và đúng giới hạn độ dài.');
  return value;
}
function syncUI(event) {
  try { cart = Store.cart(); } catch { cart = []; say('Không thể khôi phục bộ nhớ; vui lòng cho phép lưu trữ và tải lại.'); }
  updateCartBadge(); basket();
  const name=event?.key?.slice(Store.prefix.length);
  if(event?.type!=='storage'||!event.key||name==='users'||name==='session')renderAccount();
  else if(name==='orders')renderOrderHistory();
}
window.addEventListener('storage', e => { if (!e.key || e.key.startsWith(Store.prefix)) syncUI(e); });
window.addEventListener('pageshow', syncUI);

document.addEventListener('submit', async e => {
  const f = e.target;
  const type = f.dataset.form;
  if (!type) return;
  e.preventDefault();
  if (f.dataset.busy === 'true') return;
  f.dataset.busy = 'true';
  const buttons = [...f.querySelectorAll('[type="submit"]')];
  buttons.forEach(b=>b.disabled=true);
  const data = Object.fromEntries(new FormData(f));
  const ownerBefore = Store.user()?.id;
  try {
    if (!f.checkValidity()) { f.reportValidity(); return; }
    if (type === 'login') {
      const identifier = textField(data, 'email', 254, true);
      if (!data.password || data.password.length > 256) throw Error('Vui lòng nhập mật khẩu (tối đa 256 ký tự).');
      Store.loginDemo(identifier);
      location.assign(Store.returnTo(new URLSearchParams(location.search).get('returnTo')));
    } else if (['register','password'].includes(type)) {
      if (!window.isSecureContext || !crypto.subtle) throw Error('Hãy mở website bằng HTTPS hoặc localhost để sử dụng tài khoản.');
      const users = Store.users();
      const email = String(data.email || '').trim().toLowerCase();
      let u;
      if (type==='register') {
        const name = textField(data,'name',100,true);
        if (!validEmail(email)) throw Error('Email không hợp lệ.');
        if (users.some(x=>x.email===email)) throw Error('Email đã đăng ký. Vui lòng đăng nhập.');
        if (data.password.length<8 || data.password.length>256) throw Error('Mật khẩu cần từ 8 đến 256 ký tự.');
        if (data.password!==data.confirm) throw Error('Mật khẩu xác nhận không khớp.');
        u = {id:Store.uuid(),name,email,createdAt:new Date().toISOString()};
        await Store.setPassword(u,data.password);
        if (Store.user()?.id!==ownerBefore) throw Error('Phiên đăng nhập đã thay đổi. Vui lòng thử lại.');
        // Re-read after hashing to preserve concurrent changes in other tabs.
        const latest = Store.users();
        if (latest.some(x=>x.email===email)) throw Error('Email đã đăng ký.');
        Store.write('users',[...latest,u]);
      } else {
        u = Store.user();
        if (!u || u.demo || u.hash!==await Store.digest(data.old,u.salt,u.passwordVersion)) throw Error('Mật khẩu hiện tại không chính xác.');
        if (Store.user()?.id!==ownerBefore) throw Error('Phiên đăng nhập đã thay đổi. Vui lòng thử lại.');
        if (data.password.length<8 || data.password.length>256) throw Error('Mật khẩu cần từ 8 đến 256 ký tự.');
        if (data.password!==data.confirm) throw Error('Mật khẩu xác nhận không khớp.');
        await Store.setPassword(u,data.password);
        const latest = Store.users();
        const index = latest.findIndex(x=>x.id===u.id);
        if (index<0 || Store.user()?.id!==ownerBefore) throw Error('Tài khoản hoặc phiên đã thay đổi.');
        latest[index]=u; Store.write('users',latest);
      }
      if (type==='password') { f.reset(); say('Đã lưu mật khẩu mới.'); }
      else {
        Store.login(u);
        location.assign(Store.returnTo(new URLSearchParams(location.search).get('returnTo')));
      }
    } else if (type==='suggestion') {
      const value = {id:Store.uuid(),userId:Store.user()?.id || null,status:'pending',createdAt:new Date().toISOString()};
      for (const [field,max,required] of [['productName',120,true],['category',80,true],['origin',160],['unit',40],['message',2000],['name',100,true],['email',254],['phone',20]]) value[field]=textField(data,field,max,required);
      if (![...CONFIG.categories,'Khác'].includes(value.category)) throw Error('Vui lòng chọn danh mục hợp lệ.');
      if ((!value.email && !value.phone) || (value.email && !validEmail(value.email)) || (value.phone && !validPhone(value.phone))) throw Error('Vui lòng cung cấp email hoặc số điện thoại hợp lệ.');
      for (const field of ['quantity','desiredPrice']) {
        value[field]=String(data[field]).trim()==='' ? null : Number(data[field]);
        if (value[field]!==null && (!Number.isFinite(value[field]) || value[field]<0 || value[field]>(field==='quantity'?1000000:1000000000))) throw Error('Số lượng hoặc mức giá không hợp lệ.');
      }
      Store.write('suggestions',[...Store.array('suggestions'),value]);
      f.reset(); say('Đã lưu đề xuất của bạn.');
    } else if (['contact','feedback'].includes(type)) {
      const name = textField(data,'name',100,true);
      const message = textField(data,'message',2000,true);
      if (message.length<10) throw Error('Nội dung cần ít nhất 10 ký tự.');
      const value = {name,message,date:new Date().toISOString()};
      if (type==='contact') {
        value.email=textField(data,'email',254,true); value.phone=textField(data,'phone',20);
        if (!validEmail(value.email) || (value.phone && !validPhone(value.phone))) throw Error('Email hoặc điện thoại không hợp lệ.');
      } else {
        value.rating=Number(data.rating);
        if (!Number.isInteger(value.rating) || value.rating<1 || value.rating>5) throw Error('Mức đánh giá không hợp lệ.');
      }
      Store.write(type,[value,...Store.array(type)]);
      f.reset(); renderFeedbacks(); say('Đã lưu thông tin của bạn.');
    }
  } catch (err) {
    say(err.name==='QuotaExceededError' || err.name==='SecurityError' ? 'Không thể lưu dữ liệu: bộ nhớ đầy hoặc bị chặn. Thông tin đã nhập được giữ lại.' : err.message || 'Không thể xử lý yêu cầu.');
  } finally {
    f.dataset.busy='false'; buttons.forEach(b=>b.disabled=false);
  }
});
