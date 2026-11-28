/* Static integration checks; no packages required. */
const {readFileSync,readdirSync,existsSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
let checks=0;
for(const file of readdirSync('.').filter(f=>f.endsWith('.html'))){
  const html=readFileSync(file,'utf8');
  assert.ok(/<html lang="vi">/.test(html),file+' language');
  const activeCount=(html.match(/aria-current="page"/g)||[]).length;
  assert.equal(activeCount,['index.html','products.html','combos.html','about.html','contact.html','feedback.html','suggest.html'].includes(file)?1:0,file+' active menu');
  assert.equal(html.includes('id="combo-list"'),file==='combos.html',file+' standalone combo listing');
  assert.ok(!html.includes('products.html#combos'),file+' links use the standalone combo page');
  assert.ok(!/data-form="manage"|data-delete-product|manage-orders-list/.test(html),file+' public management removed');
  assert.equal(html.includes('id="basket"'),file==='cart.html',file+' cart lives on its own page');
  assert.ok(!html.includes('products.html#basket'),file+' cart links use the dedicated page');
  for(const m of html.matchAll(/(?:src|href)="([^"]+)"/g)){
    const url=m[1].replace(/&amp;/g,'&');
    if(/^(https?:|mailto:|tel:|#)/.test(url))continue;
    assert.ok(!url.startsWith('/'),file+' relative project URL '+url);
    assert.ok(existsSync(path.resolve(url.split(/[?#]/)[0])),file+' missing '+url);
  }
  if(file!=='manage.html'){
    assert.ok(html.indexOf('js/data.js')<html.indexOf('js/state.js')&&html.indexOf('js/state.js')<html.indexOf('js/main.js'),file+' script order');
    assert.ok(html.indexOf('js/administrative-data.js')<html.indexOf('js/address.js')&&html.indexOf('js/address.js')<html.indexOf('js/main.js')&&html.indexOf('js/main.js')<html.indexOf('js/storefront.js'),file+' address/storefront script order');
    assert.ok(html.includes('data-account-link'),file+' stable account selector');
  }
  checks++;
}
const c=vm.createContext({});vm.runInContext(readFileSync('js/data.js','utf8')+';globalThis.config=CONFIG;',c);
assert.equal(c.config.items.length,12);assert.equal(c.config.buyingSuggestions.length,6);
for(const p of c.config.items)assert.ok(existsSync(p.image),p.name+' missing image');
for(const combo of c.config.buyingSuggestions)for(const id of combo.productIds)assert.ok(c.config.items.some(p=>p.id===id));
const main=readFileSync('js/main.js','utf8');
assert.ok(!/save\('items'|save\('cart'|localStorage\.clear\(|renderManageProducts|data\.deleteProduct|FileReader/.test(main));
assert.ok(!/nav a\[aria-current=page\]\{text-decoration:underline/.test(readFileSync('css/style.css','utf8')));
console.log(`PASS ${checks} HTML pages: links, active menu, script order and no public management`);
console.log('PASS 12 product image paths and 6 combo references');
console.log('PASS old shared cart/catalog writes and duplicate underline removed');
