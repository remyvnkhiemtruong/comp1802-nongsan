/* Development-only acceptance checks. Requires Playwright and an installed browser. */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const screenshots=path.join(root,'docs','screenshots');
const artifacts=path.join(root,'artifacts');
function playwright(){
  try{return require('playwright');}catch{}
  for(const dir of (process.env.NODE_REPL_NODE_MODULE_DIRS||'').split(path.delimiter).filter(Boolean)){
    try{return require(path.join(dir,'playwright'));}catch{}
  }
  throw Error('Playwright is not installed. Install it as a development tool, then rerun this script.');
}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.ttf':'font/ttf','.woff2':'font/woff2','.ico':'image/x-icon'};
function createServer(){return http.createServer((req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1:4173');
    const relative=decodeURIComponent(url.pathname).replace(/^\/+/, '')||'index.html';
    const file=path.resolve(root,relative);
    const contained=file.startsWith(root+path.sep);
    if(!contained||relative.split(/[\\/]/).some(p=>p.startsWith('.'))||!mime[path.extname(file)]||!fs.statSync(file).isFile())throw Error('Not found');
    res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);
  }catch{res.writeHead(404,{'Content-Type':'text/plain'});res.end('Not found');}
});}
const widths=[320,360,375,390,414,430,600,768,820,1024,1280,1366,1440,1920,2560];
const report={date:new Date().toISOString(),engine:process.env.BROWSER_ENGINE||'chromium',widths,checks:[],errors:[],screenshots:[]};
let server,browser;
async function run(){
  const api=playwright();
  server=createServer();
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(4173,'127.0.0.1',resolve);});
  const engine=api[report.engine];if(!engine)throw Error('Unsupported BROWSER_ENGINE');
  browser=await engine.launch(report.engine==='chromium'?{headless:true,channel:process.env.BROWSER_CHANNEL||'chrome'}:{headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'vi-VN'});
  // This isolated context cannot alter a user's browser profile or existing storage.
  const page=await context.newPage();
  page.on('pageerror',error=>report.errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')report.errors.push(message.text());});
  page.on('response',response=>{if(response.status()>=400)report.errors.push(response.status()+' '+response.url());});
  fs.mkdirSync(screenshots,{recursive:true});
  const go=file=>page.goto('http://127.0.0.1:4173/'+file,{waitUntil:'networkidle'});
  async function screenshot(name){const file=path.join(screenshots,name+'.png');await page.screenshot({path:file,fullPage:true});report.screenshots.push(path.relative(root,file));}
  async function check(name,fn){await fn();report.checks.push(name);console.log('PASS '+name);}
  async function noOverflow(){
    const result=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,broken:[...document.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src)}));
    assert.ok(result.scroll<=result.width+1,`Horizontal overflow: ${JSON.stringify(result)}`);assert.deepEqual(result.broken,[],'Broken images');
  }
  for(const [file,name] of [['index.html','home'],['products.html','products'],['product.html?id=1','product']]){
    for(const width of widths){await page.setViewportSize({width,height:1000});await go(file);await check(`${name}: ${width}px, no horizontal overflow or broken images`,noOverflow);}
    for(const [suffix,width] of [['desktop',1440],['mobile',390]]){await page.setViewportSize({width,height:900});await go(file);await screenshot(name+'-'+suffix);}
  }
  await page.setViewportSize({width:1440,height:1000});await go('products.html');
  await check('Vietnamese search with and without accents',async()=>{
    await page.locator('#search').fill('cải thìa');await page.waitForTimeout(250);assert.equal(await page.locator('#catalog .item').count(),1);
    await page.locator('#search').fill('cai thia');await page.waitForTimeout(250);assert.equal(await page.locator('#catalog .item').count(),1);
    await page.locator('#search').fill('no-such-product-qa');await page.waitForTimeout(250);assert.equal(await page.locator('#catalog .item').count(),0);
    await page.locator('#clear-filters').click();await page.waitForTimeout(50);assert.equal(await page.locator('#catalog .item').count(),12);
  });
  await check('Invalid product ID shows an empty state',async()=>{await go('product.html?id=999999');assert.ok((await page.locator('h1').innerText()).includes('Không tìm thấy'));});
  await check('Add products and select only part of the cart',async()=>{
    await go('product.html?id=1');await page.locator('#product-add').click();
    await go('product.html?id=2');await page.locator('#product-add').click();
    await go('cart.html');assert.equal(await page.locator('.basket-row').count(),2);await page.locator('[data-pick="2"]').uncheck();
  });
  await screenshot('cart-desktop');await page.setViewportSize({width:390,height:844});await screenshot('cart-mobile');await noOverflow();
  await page.locator('#to-checkout').click();await page.waitForURL('**/login.html?returnTo=checkout.html');await screenshot('login');
  await page.locator('[data-form="login"] [name="email"]').fill('browser-qa');await page.locator('[data-form="login"] [name="password"]').fill('demo');
  await page.locator('[data-form="login"] [type="submit"]').click();await page.waitForURL('**/checkout.html');
  await check('Checkout preserves the selected guest subset after login',async()=>{assert.equal(await page.locator('.checkout-products li').count(),1);});
  const form=page.locator('[data-store-form="place-order"]');
  const wards=JSON.parse(fs.readFileSync(path.join(root,'data','wards.json'),'utf8'));
  const ward=wards.find(w=>w.provinceCode==='01');
  await form.locator('[name="name"]').fill('Người kiểm thử');await form.locator('[name="phone"]').fill('0912345678');
  await form.locator('[name="provinceCode"]').selectOption('01');await form.locator('[name="wardCode"]').selectOption(ward.code);await form.locator('[name="street"]').fill('12 Đường Kiểm Thử');
  await check('Changing province resets the selected ward',async()=>{await form.locator('[name="provinceCode"]').selectOption('96');assert.equal(await form.locator('[name="wardCode"]').inputValue(),'');await form.locator('[name="provinceCode"]').selectOption('01');await form.locator('[name="wardCode"]').selectOption(ward.code);});
  await screenshot('checkout-mobile');await noOverflow();await page.setViewportSize({width:1440,height:1000});await screenshot('checkout-desktop');
  await page.locator('[data-delivery]').click();await screenshot('address-selector');await page.locator('[data-close-delivery]').click();
  await form.locator('[name="confirm"]').check();await form.locator('[type="submit"]').click();await page.waitForURL('**/order-success.html?id=*');
  await check('Order confirmation is visible',async()=>{assert.ok((await page.locator('#order-success').innerText()).includes('Đã lưu đơn hàng'));});await screenshot('order-success');
  await go('account.html');await screenshot('account');assert.equal(await page.locator('.order-item-card').count(),1);
  await go('cart.html');await check('Unpurchased product remains after reload',async()=>{await page.reload();assert.equal(await page.locator('.basket-row').count(),1);assert.ok((await page.locator('.basket-row').innerText()).includes('Cà chua'));});
  for(const [file,name] of [['contact.html','contact'],['suggest.html','suggest']]){await go(file);await screenshot(name);await noOverflow();}
  assert.deepEqual(report.errors,[],'Browser console/resource errors');
  await context.close();
}
run().then(()=>{report.status='passed';}).catch(error=>{report.status='failed';report.failure=error.stack;console.error(error);process.exitCode=1;}).finally(async()=>{
  if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));
  fs.mkdirSync(artifacts,{recursive:true});fs.writeFileSync(path.join(artifacts,'browser-verification.json'),JSON.stringify(report,null,2)+'\n');
});
