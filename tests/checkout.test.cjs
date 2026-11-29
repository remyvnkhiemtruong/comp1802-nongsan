/* Execute the actual checkout submit handler against in-memory storage. */
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const plain=v=>JSON.parse(JSON.stringify(v));
function fixture(){
  const data=new Map(),messages=[],navigations=[];let listener,fail=()=>false;
  const context=vm.createContext({crypto:webcrypto,TextEncoder,window:{isSecureContext:true},localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(fail(k,v))throw Error('Storage blocked');data.set(k,v);}},document:{addEventListener:(type,fn)=>{assert.equal(type,'submit');listener=fn;}},FormData:class{constructor(form){return Object.entries(form.values);}},location:{assign:url=>navigations.push(url)},say:msg=>messages.push(msg),validPhone:s=>/^(?:0\d{9,10}|\+84\d{9,10})$/.test(s)});
  vm.runInContext(['js/data.js','js/state.js','js/administrative-data.js','js/address.js'].map(p=>readFileSync(p,'utf8')).join('\n')+'\nglobalThis.S=Store;globalThis.D=ADMIN_DATA;const items=CONFIG.items;',context);
  const source=readFileSync('js/storefront.js','utf8');
  vm.runInContext(source.slice(source.indexOf('const selectedItems ='),source.indexOf('function summaryMarkup'))+source.slice(source.indexOf("document.addEventListener('submit'"),source.indexOf('function updateDelivery')),context);
  const s=context.S,user={id:'qa-user',email:'qa',name:'QA'};s.write('users',[user]);s.login(user);
  const ward=context.D.wards[0];
  const form={dataset:{storeForm:'place-order'},button:{disabled:false},reportValidity:()=>true,querySelector(){return this.button;},values:{name:'<script>alert(1)</script>',phone:'0912345678',street:'12 A & B',provinceCode:ward.provinceCode,wardCode:ward.code,timeslot:'Buổi sáng (08:00 - 11:30)',payment:'COD',note:'<img onerror=alert(1)>'}};
  const submit=()=>listener({target:form,preventDefault(){}});
  return {s,form,submit,messages,navigations,context,fail:fn=>{fail=fn;}};
}
let count=0;function test(name,run){run();count++;console.log('PASS '+name);}
test('checkout creates only selected items, exact totals and keeps unselected cart',()=>{
  const f=fixture();f.s.setCart([{id:1,qty:2},{id:2,qty:1}]);f.s.write('selection:cart:user:qa-user',[1]);f.submit();
  const order=f.s.array('orders')[0];assert.ok(order);assert.equal(order.userId,'qa-user');assert.equal(order.subtotal,50000);assert.equal(order.shipping,25000);assert.equal(order.total,75000);
  assert.deepEqual(plain(order.cart),[{id:1,qty:2}]);assert.deepEqual(plain(f.s.cart()),[{id:2,qty:1}]);assert.equal(order.itemsDetail[0].price,25000);assert.equal(order.cartCleared,true);
  assert.equal(order.name,'<script>alert(1)</script>');assert.ok(order.address.includes('12 A & B'));assert.equal(order.note,'<img onerror=alert(1)>');
  assert.equal(f.navigations.length,1);assert.ok(f.navigations[0].startsWith('order-success.html?id='));
  f.submit();assert.equal(f.s.array('orders').length,1,'repeated submit must not create another order');
  vm.runInContext('CONFIG.items[0].price=999999',f.context);assert.equal(f.s.array('orders')[0].itemsDetail[0].price,25000,'historical price snapshot is preserved');
});
test('invalid province/ward pair rejects checkout without modifying cart',()=>{
  const f=fixture();f.s.setCart([{id:1,qty:1}]);f.form.values.provinceCode='96';f.submit();
  assert.equal(f.s.array('orders').length,0);assert.deepEqual(plain(f.s.cart()),[{id:1,qty:1}]);assert.equal(f.navigations.length,0);assert.ok(f.messages.length);
});
test('order write failure preserves the original basket and reports failure',()=>{
  const f=fixture();f.s.setCart([{id:1,qty:1},{id:2,qty:1}]);f.s.write('selection:cart:user:qa-user',[1]);f.fail(k=>k.endsWith(':orders'));f.submit();
  f.fail(()=>false);assert.equal(f.s.array('orders').length,0);assert.equal(f.s.cart().length,2);assert.equal(f.navigations.length,0);assert.ok(f.messages.length);
});
test('interrupted cart clearing retries the saved order without creating a duplicate',()=>{
  const f=fixture();f.s.setCart([{id:1,qty:1},{id:2,qty:1}]);f.s.write('selection:cart:user:qa-user',[1]);f.fail(k=>k.endsWith(':cart:user:qa-user'));f.submit();
  assert.equal(f.s.array('orders').length,1);assert.equal(f.s.array('orders')[0].cartCleared,false);assert.equal(f.navigations.length,0);
  f.fail(()=>false);f.submit();assert.equal(f.s.array('orders').length,1);assert.equal(f.s.array('orders')[0].cartCleared,true);assert.deepEqual(plain(f.s.cart()),[{id:2,qty:1}]);assert.equal(f.navigations.length,1);
});
test('busy submit is ignored before any state mutation',()=>{const f=fixture();f.s.setCart([{id:1,qty:1}]);f.form.dataset.busy='true';f.submit();assert.equal(f.s.array('orders').length,0);assert.equal(f.s.cart().length,1);assert.equal(f.navigations.length,0);});
test('success page escapes saved customer content and uses historical totals',()=>{
  const f=fixture();f.s.setCart([{id:1,qty:2}]);f.submit();const order=f.s.array('orders')[0];
  const dl={innerHTML:''},el={innerHTML:'',querySelector:()=>dl};
  f.context.$=()=>el;f.context.money=n=>n+' VND';f.context.URLSearchParams=URLSearchParams;
  f.context.location.search='?id='+order.id;
  f.context.esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const source=readFileSync('js/storefront.js','utf8');
  vm.runInContext(source.slice(source.indexOf('function summaryMarkup'),source.indexOf('function renderBasket'))+source.slice(source.indexOf('function showSavedOrder'),source.indexOf('function renderProfileForms')),f.context);
  vm.runInContext('CONFIG.items[0].price=999999;showSavedOrder()',f.context);
  assert.match(el.innerHTML, /<h1>Đặt hàng thành công<\/h1>/);
  assert.ok(el.innerHTML.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));assert.ok(!el.innerHTML.includes('<script>'));assert.ok(el.innerHTML.includes('12 A &amp; B'));
  assert.ok(dl.innerHTML.includes('50000 VND'));assert.ok(dl.innerHTML.includes('75000 VND'));assert.ok(!dl.innerHTML.includes('999999'));
});
console.log(`${count} checkout handler checks passed`);
