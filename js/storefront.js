/* Storefront pages share the existing local account and basket state. */
'use strict';
const selectedItems = current => {
  const selection = Store.read('selection:' + Store.cartName(Store.user()), null);
  return selection === null ? current : current.filter(x=>Array.isArray(selection) && selection.includes(x.id));
};
const selectionKey = () => 'selection:' + Store.cartName(Store.user());
function summaryMarkup(value) {
  const t=Store.totals(value);
  return `<div class="order-summary"><h2>Tóm tắt đơn hàng</h2><dl><div><dt>Tiền hàng</dt><dd>${money(t.subtotal)}</dd></div><div><dt>Phí giao hàng</dt><dd>${t.shipping?money(t.shipping):'0 ₫'}</dd></div><div class="summary-total"><dt>Tổng cộng</dt><dd>${money(t.total)}</dd></div></dl><p class="muted">Phí giao hàng 25.000 ₫. Miễn phí cho đơn trên 250.000 ₫.</p></div>`;
}
function renderBasket() {
  if (!$('#basket')) return;
  const chosen = selectedItems(cart);
  const selected = new Set(chosen.map(row => row.id));
  const rows = cart.map(row => ({
    ...row,
    product: items.find(product => product.id === row.id),
    selected: selected.has(row.id)
  }));
  window.dispatchEvent(new CustomEvent('vuon-som:basket', {
    detail: { rows, count: chosen.length, totals: Store.totals(chosen) }
  }));
}
document.addEventListener('click', event => {
  if (!event.target.closest('#to-checkout')) return;
  try {
    const chosen = selectedItems(Store.cart());
    if (!chosen.length) return;
    Store.write(selectionKey(), chosen.map(row => row.id));
    location.assign(Store.user() ? 'checkout.html' : 'login.html?returnTo=checkout.html');
  } catch {
    say('Không thể lưu lựa chọn. Vui lòng kiểm tra quyền lưu trữ.');
  }
});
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
  const p=items.find(product=>product.id===Number(new URLSearchParams(location.search).get('id')));
  if(!p||!$('#product-add'))return;
  document.title=p.name+' · Vườn Sớm';
  function buy(now){const qty=Number($('#product-qty').value);if(!Number.isInteger(qty)||qty<1||qty>50){say('Chọn số lượng nguyên từ 1 đến 50.');$('#product-qty').focus();return;}
    if(changeCart(current=>[...current,{id:p.id,qty}],'Đã thêm sản phẩm vào giỏ.') && now){try{Store.write(selectionKey(),[p.id]);location.assign(Store.user()?'checkout.html':'login.html?returnTo=checkout.html');}catch{say('Không thể lưu lựa chọn.');}}}
  $('#product-add').addEventListener('click',()=>buy(false));$('#buy-now').addEventListener('click',()=>buy(true));
}
function addressBookKey(){return 'addresses:user:'+Store.user()?.id;}
function checkoutItems(){return selectedItems(Store.cart());}
function refreshCheckoutAfterStorage() {
  const owner = $('#checkout form')?.dataset.owner;
  renderCheckout();
  if (owner && owner !== Store.user()?.id) {
    say('Tài khoản đã thay đổi. Vui lòng kiểm tra lại thông tin đặt hàng.');
  }
}
function renderCheckout() {
  if (!$('#checkout')) return;
  const user = Store.user();
  const current = user ? checkoutItems() : [];
  const saved = user ? Store.array(addressBookKey()).find(Address.valid) || Store.read('delivery', {}) : {};
  window.dispatchEvent(new CustomEvent('vuon-som:checkout', {
    detail: {
      user,
      rows: current.map(row => ({ ...row, product: items.find(product => product.id === row.id) })),
      totals: Store.totals(current),
      bindAddress: form => Address.bind(form, Address.valid(saved) ? saved : {})
    }
  }));
}
function showSavedOrder(){
  const el=$('#order-success');if(!el)return;
  const id=new URLSearchParams(location.search).get('id'), user=Store.user();
  const order=user?Store.array('orders').find(o=>o?.id===id&&o.userId===user.id):null;
  document.title = order ? 'Đặt hàng thành công · Vườn Sớm' : 'Kết quả đặt hàng · Vườn Sớm';
  if(!order){el.innerHTML='<h1>Không tìm thấy đơn hàng</h1><p>Không tìm thấy đơn hàng trong tài khoản hiện tại.</p><a class="button" href="account.html">Tài khoản của tôi</a>';return;}
  el.innerHTML=`<h1>Đặt hàng thành công</h1><section class="order-success-card"><p><strong>Mã đơn hàng #${esc(order.code)}</strong></p><p>${esc(order.name)} · ${esc(order.phone)}</p><p>${esc(order.address)}</p><p>${esc(order.timeslot)} · ${order.payment==='COD'?'Thanh toán khi nhận hàng':order.payment?.startsWith('QR')?'QR':esc(order.payment)}</p><ul>${(Array.isArray(order.itemsDetail)?order.itemsDetail:[]).filter(Boolean).map(x=>`<li>${esc(x.name)} × ${esc(x.qty)} — ${money(x.price*x.qty)}</li>`).join('')}</ul>${summaryMarkup(order.cart)}<div class="actions"><a class="button" href="products.html">Tiếp tục mua sắm</a><a class="button secondary" href="account.html">Lịch sử đơn hàng</a></div></section>`;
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
      if(data.payment!=='COD'||!['Buổi sáng (08:00 - 11:30)','Buổi chiều (14:00 - 17:30)'].includes(data.timeslot))throw Error('Phương thức hoặc khung giờ không hợp lệ.');
      const current=Store.cart(u),chosen=selectedItems(current);if(!chosen.length)throw Error('Chưa có sản phẩm được chọn.');
      const ids=new Set(chosen.map(x=>x.id));
      const order={id:Store.uuid(),code:'VS-'+Store.uuid().replace(/-/g,'').slice(0,12).toUpperCase(),userId:u.id,userEmail:u.email,name,phone:data.phone.trim(),address:Address.format(address),addressDetail:address,timeslot:data.timeslot,payment:'COD',note:String(data.note||'').trim().slice(0,1000),cart:chosen,cartAfter:current.filter(x=>!ids.has(x.id)),itemsDetail:chosen.map(x=>{const p=items.find(p=>p.id===x.id);return {id:p.id,name:p.name,qty:x.qty,price:p.price};}),...Store.totals(chosen),status:'created',date:new Date().toISOString(),cartCleared:false};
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
window.addEventListener('storage',e=>{if(e.key&&!e.key.startsWith(Store.prefix))return;updateDelivery();refreshCheckoutAfterStorage();showSavedOrder();if(!$('.profile-editor')||e.key===Store.prefix+addressBookKey())renderProfileForms();});
// The account renderer can be triggered by an account switch in another tab.
window.addEventListener('pageshow',e=>{if(e.persisted)refreshCheckoutAfterStorage();showSavedOrder();if(!$('.profile-editor'))renderProfileForms();});
const currentPath=location.pathname.split('/').pop()||'index.html';
$$('.bottom-nav a').forEach(a=>{if(a.getAttribute('href')===currentPath)a.setAttribute('aria-current','page');});
