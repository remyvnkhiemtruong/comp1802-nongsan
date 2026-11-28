/* Storefront pages share the existing local account and basket state. */
'use strict';
const selectedItems = current => {
  const selection = Store.read('selection:' + Store.cartName(Store.user()), null);
  return selection === null ? current : current.filter(x=>Array.isArray(selection) && selection.includes(x.id));
};
const selectionKey = () => 'selection:' + Store.cartName(Store.user());
function summaryMarkup(value) {
  const t=Store.totals(value);
  return `<div class="order-summary"><h2>Tóm tắt đơn hàng</h2><dl><div><dt>Tiền hàng</dt><dd>${money(t.subtotal)}</dd></div><div><dt>Phí giao hàng</dt><dd>${t.shipping?money(t.shipping):'0 ₫'}</dd></div><div class="summary-total"><dt>Tổng cộng</dt><dd>${money(t.total)}</dd></div></dl><p class="muted">Phí giao hàng 25.000 ₫. Miễn phí từ 200.000 ₫.</p></div>`;
}
function renderBasket() {
  const el=$('#basket');if(!el)return;
  const chosen=selectedItems(cart), ids=new Set(chosen.map(x=>x.id));
  if(!cart.length){el.innerHTML='<div class="empty"><h2>Giỏ hàng đang trống</h2><p>Chọn vài món cho bữa cơm sắp tới.</p><a class="button" href="products.html">Đi chợ ngay</a></div>';return;}
  const rows=[...el.querySelectorAll('.basket-row')];
  if(rows.length===cart.length && rows.every((row,i)=>Number(row.querySelector('[data-pick]').dataset.pick)===cart[i].id)){
    rows.forEach((row,i)=>{
      const x=cart[i],p=items.find(p=>p.id===x.id);
      row.querySelector('[data-pick]').checked=ids.has(x.id);
      row.querySelector('output').textContent=x.qty;
      row.querySelector('[data-delta="-1"]').disabled=x.qty===1;
      row.querySelector('[data-delta="1"]').disabled=x.qty===50;
      row.querySelector('.basket-price strong').textContent=money(p.price*x.qty);
    });
    const all=el.querySelector('[data-pick-all]');all.checked=chosen.length===cart.length;all.indeterminate=chosen.length>0&&chosen.length<cart.length;
    el.querySelector('[data-remove-selected]').disabled=!chosen.length;
    el.querySelector('.order-summary').outerHTML=summaryMarkup(chosen);
    el.querySelector('aside>p').textContent=chosen.length+' sản phẩm được chọn';
    $('#to-checkout').disabled=!chosen.length;
    return;
  }
  const focused=document.activeElement?.getAttribute('data-qty')||document.activeElement?.getAttribute('data-pick');
  el.innerHTML=`<div class="cart-layout"><section class="cart-lines" aria-label="Sản phẩm trong giỏ"><div class="basket-head"><label class="check-label"><input type="checkbox" data-pick-all ${chosen.length===cart.length?'checked':''}> Chọn tất cả (${cart.length})</label><button type="button" class="secondary" data-remove-selected ${!chosen.length?'disabled':''}>Xóa đã chọn</button></div>${cart.map(x=>{const p=items.find(p=>p.id===x.id);return `<article class="basket-row"><input type="checkbox" data-pick="${x.id}" aria-label="Chọn ${esc(p.name)}" ${ids.has(x.id)?'checked':''}><a href="product.html?id=${p.id}"><img src="${esc(p.image)}" alt="${esc(p.name)}" width="80" height="80"></a><div class="basket-info"><h2><a href="product.html?id=${p.id}">${esc(p.name)}</a></h2><p>${esc(p.unit)} · ${money(p.price)}</p><div class="basket-qty-ctrl"><button type="button" data-qty="${p.id}" data-delta="-1" aria-label="Giảm ${esc(p.name)}" ${x.qty===1?'disabled':''}>−</button><output aria-label="Số lượng">${x.qty}</output><button type="button" data-qty="${p.id}" data-delta="1" aria-label="Tăng ${esc(p.name)}" ${x.qty===50?'disabled':''}>+</button></div></div><div class="basket-price"><strong>${money(p.price*x.qty)}</strong><button type="button" class="secondary" data-remove="${p.id}">Xóa</button></div></article>`;}).join('')}</section><aside>${summaryMarkup(chosen)}<p>${chosen.length} sản phẩm được chọn</p><button type="button" id="to-checkout" ${!chosen.length?'disabled':''}>Tiến hành đặt hàng</button></aside></div>`;
  el.querySelector('[data-pick-all]').indeterminate=chosen.length>0&&chosen.length<cart.length;
  if(focused)el.querySelector(`[data-qty="${CSS.escape(focused)}"]:not([disabled]),[data-pick="${CSS.escape(focused)}"]`)?.focus({preventScroll:true});
  $('#to-checkout')?.addEventListener('click',()=>{try{Store.write(selectionKey(),selectedItems(Store.cart()).map(x=>x.id));location.assign(Store.user()?'checkout.html':'login.html?returnTo=checkout.html');}catch{say('Không thể lưu lựa chọn. Vui lòng kiểm tra quyền lưu trữ.');}});
}
document.addEventListener('change',e=>{
  const b=e.target;
  if(!b.matches('[data-pick],[data-pick-all]'))return;
  try{
    let ids=selectedItems(Store.cart()).map(x=>x.id);
    if(b.hasAttribute('data-pick-all')) ids=b.checked?Store.cart().map(x=>x.id):[];
    else ids=b.checked?[...new Set([...ids,Number(b.dataset.pick)])]:ids.filter(id=>id!==Number(b.dataset.pick));
    Store.write(selectionKey(),ids);renderBasket();
  }catch{say('Không thể lưu lựa chọn.');}
});
document.addEventListener('click',e=>{
  if(e.target.closest('[data-remove-selected]')){
    const ids=new Set(selectedItems(Store.cart()).map(x=>x.id));
    changeCart(current=>current.filter(x=>!ids.has(x.id)),'Đã xóa sản phẩm đã chọn.');
  }
});
function renderProductPage(){
  const el=$('#product-detail');if(!el)return;
  const p=items.find(p=>p.id===Number(new URLSearchParams(location.search).get('id')));
  if(!p){el.innerHTML='<h1>Không tìm thấy sản phẩm</h1><p>Sản phẩm này không có trong gian hàng.</p><a class="button" href="products.html">Xem sản phẩm</a>';return;}
  document.title=p.name+' · Vườn Sớm';
  el.innerHTML=`<nav class="breadcrumb" aria-label="Đường dẫn"><a href="index.html">Trang chủ</a><a href="products.html">Sản phẩm</a><span>${esc(p.name)}</span></nav><div class="product-detail-layout"><img class="product-photo" src="${esc(p.image)}" alt="${esc(p.name)}" width="640" height="640" fetchpriority="high"><section><p class="eyebrow">${esc(p.category)}</p><h1>${esc(p.name)}</h1><p class="detail-price">${money(p.price)} <small>/ ${esc(p.unit)}</small></p><dl class="product-specs"><div><dt>Quy cách</dt><dd>${esc(p.unit)}</dd></div><div><dt>Xuất xứ</dt><dd>${esc(p.origin)}</dd></div></dl><p>${esc(p.description)}</p><label class="quantity-label">Số lượng<input type="number" id="product-qty" min="1" max="50" step="1" value="1" inputmode="numeric"></label><div class="actions"><button type="button" id="product-add">Thêm vào giỏ</button><button type="button" id="buy-now" class="secondary">Mua ngay</button></div><h2>Gợi ý sử dụng</h2><p>${esc(p.detail)}</p><h2>Bảo quản</h2><p>${esc(p.storage)}</p></section></div><div class="sectionhead"><h2>Cùng danh mục</h2></div><div id="related-products" class="grid"></div>`;
  cards(items.filter(x=>x.category===p.category&&x.id!==p.id),'#related-products');
  function buy(now){const qty=Number($('#product-qty').value);if(!Number.isInteger(qty)||qty<1||qty>50){say('Chọn số lượng nguyên từ 1 đến 50.');$('#product-qty').focus();return;}
    if(changeCart(current=>[...current,{id:p.id,qty}],'Đã thêm sản phẩm vào giỏ.') && now){try{Store.write(selectionKey(),[p.id]);location.assign(Store.user()?'checkout.html':'login.html?returnTo=checkout.html');}catch{say('Không thể lưu lựa chọn.');}}}
  $('#product-add').addEventListener('click',()=>buy(false));$('#buy-now').addEventListener('click',()=>buy(true));
}
function addressBookKey(){return 'addresses:user:'+Store.user()?.id;}
function checkoutItems(){return selectedItems(Store.cart());}
function refreshCheckoutAfterStorage(){
  const host=$('#checkout');if(!host)return;
  const form=host.querySelector('form');
  if(!form){renderCheckout();return;}
  if(form.dataset.owner!==Store.user()?.id){renderCheckout();say('Tài khoản đã thay đổi. Vui lòng kiểm tra lại thông tin đặt hàng.');return;}
  const chosen=checkoutItems();
  if(!Store.user()||!chosen.length){renderCheckout();return;}
  // Update only totals while the recipient is typing in another part of the form.
  host.querySelector('aside').innerHTML=summaryMarkup(chosen)+`<ul class="checkout-products">${chosen.map(x=>{const p=items.find(p=>p.id===x.id);return `<li>${esc(p.name)} × ${x.qty}<strong>${money(p.price*x.qty)}</strong></li>`;}).join('')}</ul>`;
}
function renderCheckout(){
  const el=$('#checkout');if(!el)return;
  const user=Store.user();
  if(!user){el.innerHTML='<p>Đăng nhập để lưu đơn hàng và xem lại lịch sử.</p><a class="button" href="login.html?returnTo=checkout.html">Đăng nhập</a>';return;}
  const current=checkoutItems();
  if(!current.length){el.innerHTML='<div class="empty"><h2>Chưa có sản phẩm để đặt</h2><a class="button" href="cart.html">Quay lại giỏ hàng</a></div>';return;}
  const saved=Store.array(addressBookKey()).find(Address.valid)||Store.read('delivery',{});
  el.innerHTML=`<nav class="breadcrumb" aria-label="Các bước đặt hàng"><a href="cart.html">Giỏ hàng</a><span>Thông tin giao hàng</span><span>Xác nhận</span></nav><div class="checkout-layout"><form data-store-form="place-order"><h2>Người nhận</h2><div class="form-grid"><label>Họ và tên *<input name="name" maxlength="100" required autocomplete="name" value="${esc(user.name)}"></label><label>Số điện thoại *<input name="phone" type="tel" maxlength="20" required autocomplete="tel"></label></div>${Address.fields()}<label>Khung giờ nhận hàng<select name="timeslot"><option>Buổi sáng (08:00 - 11:30)</option><option>Buổi chiều (14:00 - 17:30)</option></select></label><label>Phương thức thanh toán<select name="payment"><option value="COD">Thanh toán khi nhận hàng</option><option value="QR-demo">QR mô phỏng</option></select></label><p id="payment-note">Đơn hàng trải nghiệm, không phát sinh thanh toán thật. Không chuyển tiền.</p><label>Ghi chú<input name="note" maxlength="1000"></label><label class="check-label"><input name="saveAddress" type="checkbox"> Lưu địa chỉ cho lần sau</label><label class="check-label"><input name="confirm" type="checkbox" required> Tôi đã kiểm tra sản phẩm, địa chỉ và tổng tiền.</label><button type="submit">Xác nhận đặt hàng</button></form><aside>${summaryMarkup(current)}<ul class="checkout-products">${current.map(x=>{const p=items.find(p=>p.id===x.id);return `<li>${esc(p.name)} × ${x.qty}<strong>${money(p.price*x.qty)}</strong></li>`;}).join('')}</ul></aside></div>`;
  Address.bind(el.querySelector('form'),Address.valid(saved)?saved:{});
  el.querySelector('form').dataset.owner=user.id;
}
function showSavedOrder(){
  const el=$('#order-success');if(!el)return;
  const id=new URLSearchParams(location.search).get('id'), user=Store.user();
  const order=user?Store.array('orders').find(o=>o?.id===id&&o.userId===user.id):null;
  if(!order){el.innerHTML='<p>Không tìm thấy đơn hàng trong tài khoản hiện tại.</p><a class="button" href="account.html">Tài khoản của tôi</a>';return;}
  el.innerHTML=`<section class="order-success-card"><h2>Đã lưu đơn hàng #${esc(order.code)}</h2><p>${esc(order.name)} · ${esc(order.phone)}</p><p>${esc(order.address)}</p><p>${esc(order.timeslot)} · ${esc(order.payment)}</p><ul>${(Array.isArray(order.itemsDetail)?order.itemsDetail:[]).filter(Boolean).map(x=>`<li>${esc(x.name)} × ${esc(x.qty)} — ${money(x.price*x.qty)}</li>`).join('')}</ul>${summaryMarkup(order.cart)}<p>Không phát sinh thanh toán thật.</p><div class="actions"><a class="button" href="products.html">Tiếp tục mua sắm</a><a class="button secondary" href="account.html">Lịch sử đơn hàng</a></div></section>`;
  // Totals are read from the historical snapshot, never from current prices.
  const dl=el.querySelector('dl');if(dl)dl.innerHTML=`<div><dt>Tiền hàng</dt><dd>${money(order.subtotal)}</dd></div><div><dt>Phí giao hàng</dt><dd>${money(order.shipping)}</dd></div><div class="summary-total"><dt>Tổng cộng</dt><dd>${money(order.total)}</dd></div>`;
}
function renderProfileForms(){
  const host=$('#account'),u=Store.user();if(!host||!u||!location.pathname.endsWith('account.html'))return;
  host.querySelector('.profile-editor')?.remove();
  const section=document.createElement('section');section.className='profile-editor';
  const addresses=Store.array(addressBookKey()).map(a=>a ?? {needsConfirmation:true,legacy:null});
  section.innerHTML=`<h2>Hồ sơ cá nhân</h2><form data-store-form="profile"><label>Họ và tên<input name="name" required maxlength="100" value="${esc(u.name)}"></label><button type="submit">Lưu hồ sơ</button></form><h2>Sổ địa chỉ</h2><div class="saved-addresses">${addresses.length?addresses.map((a,i)=>`<article><p>${esc(Address.format(a)||'Địa chỉ cũ cần xác nhận lại')}</p>${a.needsConfirmation?`<p>${esc(typeof a.legacy==='string'?a.legacy:JSON.stringify(a.legacy||a))}</p>`:''}<button type="button" class="secondary" data-address-remove="${i}">Xóa địa chỉ</button></article>`).join(''):'<p>Chưa có địa chỉ nào.</p>'}</div><form data-store-form="save-address">${Address.fields()}<button type="submit">Thêm địa chỉ</button></form>`;
  host.append(section);Address.bind(section.querySelector('[data-store-form="save-address"]'));
  section.addEventListener('click',e=>{const b=e.target.closest('[data-address-remove]');if(!b)return;try{Store.write(addressBookKey(),Store.array(addressBookKey()).filter((_,i)=>i!==Number(b.dataset.addressRemove)));renderAccount();renderProfileForms();}catch{say('Không thể lưu thay đổi.');}});
}
document.addEventListener('submit',e=>{
  const form=e.target,type=form.dataset.storeForm;if(!type)return;e.preventDefault();
  if(form.dataset.busy==='true')return;
  if(!form.reportValidity())return;
  form.dataset.busy='true';const button=form.querySelector('[type="submit"]');if(button)button.disabled=true;
  const data=Object.fromEntries(new FormData(form));
  try{
    if(type==='place-order'){
      const u=Store.user();if(!u)throw Error('Vui lòng đăng nhập lại.');
      if(form.dataset.owner && form.dataset.owner!==u.id)throw Error('Tài khoản đã thay đổi. Vui lòng tải lại thông tin đặt hàng.');
      const pending=Store.array('orders').find(o=>o?.userId===u.id&&o.cartCleared===false);
      if(pending){Store.cart(u);location.assign('order-success.html?id='+encodeURIComponent(pending.id));return;}
      const address={provinceCode:data.provinceCode,wardCode:data.wardCode,street:String(data.street||'').trim()};
      if(!Address.valid(address))throw Error('Vui lòng chọn đúng tỉnh và xã/phường, rồi điền địa chỉ cụ thể.');
      if(!validPhone(String(data.phone||'').trim()))throw Error('Số điện thoại không hợp lệ.');
      const name=String(data.name||'').trim();if(!name||name.length>100)throw Error('Vui lòng nhập họ tên.');
      if(!['COD','QR-demo'].includes(data.payment)||!['Buổi sáng (08:00 - 11:30)','Buổi chiều (14:00 - 17:30)'].includes(data.timeslot))throw Error('Phương thức hoặc khung giờ không hợp lệ.');
      const current=Store.cart(u),chosen=selectedItems(current);if(!chosen.length)throw Error('Chưa có sản phẩm được chọn.');
      const ids=new Set(chosen.map(x=>x.id));
      const order={id:Store.uuid(),code:'VS-'+Store.uuid().replace(/-/g,'').slice(0,12).toUpperCase(),userId:u.id,userEmail:u.email,name,phone:data.phone.trim(),address:Address.format(address),addressDetail:address,timeslot:data.timeslot,payment:data.payment==='COD'?'COD':'QR mô phỏng',note:String(data.note||'').trim().slice(0,1000),cart:chosen,cartAfter:current.filter(x=>!ids.has(x.id)),itemsDetail:chosen.map(x=>{const p=items.find(p=>p.id===x.id);return {id:p.id,name:p.name,qty:x.qty,price:p.price};}),...Store.totals(chosen),status:'created',date:new Date().toISOString(),cartCleared:false};
      Store.write('orders',[order,...Store.array('orders')]);
      try{Store.cart(u);}catch{say('Đơn đã lưu. Hãy tải lại để khôi phục giỏ; không cần đặt lại.');return;}
      if(data.saveAddress){try{Store.write(addressBookKey(),[...Store.array(addressBookKey()),address]);}catch{/* The saved order remains successful if the optional address cannot be saved. */}}
      location.assign('order-success.html?id='+encodeURIComponent(order.id));
    }else if(type==='delivery'||type==='save-address'){
      const value={provinceCode:data.provinceCode,wardCode:data.wardCode,street:String(data.street||'').trim()};
      if(!Address.valid(value))throw Error('Địa chỉ chưa hợp lệ.');
      if(type==='delivery'){Store.write('delivery',value);$('#delivery-dialog').close();updateDelivery();}
      else {if(!Store.user())throw Error('Vui lòng đăng nhập lại.');Store.write(addressBookKey(),[...Store.array(addressBookKey()),value]);renderAccount();renderProfileForms();}
      say('Đã lưu địa chỉ.');
    }else if(type==='profile'){
      const user=Store.user(),name=String(data.name||'').trim();if(!user||!name||name.length>100)throw Error('Họ tên không hợp lệ.');
      Store.write('users',Store.users().map(u=>u.id===user.id?{...u,name}:u));Store.write('session',{id:user.id,name,email:user.email});renderAccount();renderProfileForms();say('Đã lưu hồ sơ.');
    }
  }catch(err){say(err.name==='QuotaExceededError'||err.name==='SecurityError'?'Không thể lưu dữ liệu. Kiểm tra dung lượng và quyền lưu trữ.':err.message);}
  finally{form.dataset.busy='false';if(button)button.disabled=false;}
});
function updateDelivery(){const value=Store.read('delivery',null);$$('[data-delivery]').forEach(b=>b.textContent=Address.valid(value)?Address.ward(value.wardCode).name+', '+Address.province(value.provinceCode).name:'Chọn nơi giao hàng');}
function setupDelivery(){
  const dialog=document.createElement('dialog');dialog.id='delivery-dialog';dialog.setAttribute('aria-labelledby','delivery-title');
  dialog.innerHTML=`<div class="dialog-heading"><h2 id="delivery-title">Nơi giao hàng</h2><button type="button" data-close-delivery aria-label="Đóng">×</button></div><form data-store-form="delivery">${Address.fields()}<button type="submit">Lưu địa chỉ giao hàng</button><p class="message" role="status" id="delivery-status"></p></form>`;
  document.body.append(dialog);let opener;
  $$('[data-delivery]').forEach(b=>b.addEventListener('click',()=>{opener=b;Address.bind(dialog.querySelector('form'),Store.read('delivery',{}));dialog.showModal();}));
  dialog.querySelector('[data-close-delivery]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>opener?.focus());
  updateDelivery();
}
try{Address.migrate();}catch{say('Không thể chuyển đổi địa chỉ. Thông tin cũ được giữ trong bản sao lưu.');}
setupDelivery();renderBasket();renderProductPage();renderCheckout();showSavedOrder();renderProfileForms();
if($('#home-categories')){
  const links=CONFIG.categories.map(c=>`<a href="products.html?${new URLSearchParams({category:c})}">${esc(c)}</a>`).join('');$('#home-categories').innerHTML=links;
  $('#quick-categories').innerHTML=CONFIG.categories.map(c=>{const p=items.find(p=>p.category===c);return `<a href="products.html?${new URLSearchParams({category:c})}"><img src="${esc(p.image)}" alt="" width="72" height="72"><span>${esc(c)}</span></a>`;}).join('');
  $('#home-regions').innerHTML=[...new Set(items.map(p=>p.origin))].map(origin=>`<a href="products.html?${new URLSearchParams({origin})}">${esc(origin)}</a>`).join('');
}
$('#filter-toggle')?.addEventListener('click',()=>{const b=$('#filter-toggle'),open=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(open));$('#catalog-filters').classList.toggle('is-open',open);});
window.addEventListener('storage',e=>{if(e.key&&!e.key.startsWith(Store.prefix))return;updateDelivery();refreshCheckoutAfterStorage();showSavedOrder();if(!$('.profile-editor')||e.key===Store.prefix+addressBookKey())renderProfileForms();});
// The account renderer can be triggered by an account switch in another tab.
window.addEventListener('pageshow',e=>{if(e.persisted)refreshCheckoutAfterStorage();showSavedOrder();if(!$('.profile-editor'))renderProfileForms();});
const currentPath=location.pathname.split('/').pop()||'index.html';
$$('.bottom-nav a').forEach(a=>{if(a.getAttribute('href')===currentPath)a.setAttribute('aria-current','page');});
