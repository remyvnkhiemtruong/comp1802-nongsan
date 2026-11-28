/* Administrative data and migration tests; no browser or packages required. */
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const prefix='comp1802:organic:';
const plain=value=>JSON.parse(JSON.stringify(value));
function fixture(seed={}){
  const data=new Map(Object.entries(seed).map(([k,v])=>[prefix+k,JSON.stringify(v)]));
  let fail=()=>false;
  const storage={get length(){return data.size;},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(fail(k,v))throw Error('Storage blocked');data.set(k,v);}};
  const context=vm.createContext({crypto:webcrypto,TextEncoder,window:{isSecureContext:true},localStorage:storage});
  vm.runInContext(['js/data.js','js/state.js','js/administrative-data.js','js/address.js'].map(p=>readFileSync(p,'utf8')).join('\n')+'\nglobalThis.S=Store;globalThis.A=Address;globalThis.D=ADMIN_DATA;',context);
  return {s:context.S,a:context.A,d:context.D,data,fail:fn=>{fail=fn;}};
}
let count=0;
function test(name,run){run();count++;console.log('PASS '+name);}
test('34 province and 3321 ward codes are unique strings and have valid parents',()=>{
  const {d}=fixture();assert.equal(d.provinces.length,34);assert.equal(d.wards.length,3321);
  const provinces=new Set(d.provinces.map(p=>p.code)),wards=new Set(d.wards.map(w=>w.code));
  assert.equal(provinces.size,34);assert.equal(wards.size,3321);
  d.provinces.forEach(p=>assert.match(p.code,/^\d{2}$/));
  d.wards.forEach(w=>{assert.match(w.code,/^\d{5}$/);assert.ok(provinces.has(w.provinceCode));assert.ok(w.source);assert.ok(w.effectiveFrom);});
  assert.equal(d.metadata.provinceCount,34);assert.equal(d.metadata.wardCount,3321);
});
test('JSON source files and browser bundle contain the same dataset',()=>{
  const {d}=fixture();
  for(const [key,file] of [['provinces','provinces'],['wards','wards'],['legacy','legacy-addresses'],['metadata','administrative-metadata']])assert.deepEqual(plain(d[key]),JSON.parse(readFileSync('data/'+file+'.json','utf8')));
});
test('22 exact 2026 transitions retain official codes and parent provinces',()=>{
  const {d,a}=fixture();assert.equal(d.legacy.length,22);
  assert.equal(d.legacy.filter(v=>v.provinceCode==='75').length,10);
  assert.equal(d.legacy.filter(v=>v.provinceCode==='24').length,12);
  for(const v of d.legacy){const w=a.ward(v.wardCode);assert.equal(w.provinceCode,v.provinceCode);assert.ok(w.name.startsWith('Phường '));assert.equal(w.source,v.source);}
  for(const code of ['22','24','75'])assert.equal(a.province(code).type,'city');
});
test('address validation rejects mismatched parents and preserves leading zeros',()=>{
  const {a,d}=fixture();const w=d.wards.find(w=>w.code.startsWith('0'));
  const address={provinceCode:w.provinceCode,wardCode:w.code,street:' 12 Đường A '};
  assert.ok(a.valid(address));assert.ok(a.format(address).startsWith('12 Đường A, '));
  assert.equal(a.valid({...address,provinceCode:'96'}),false);
  assert.equal(a.valid({...address,wardCode:Number(w.code)}),false);
  assert.equal(a.valid({...address,street:'   '}),false);
  assert.equal(a.valid({...address,street:'x'.repeat(301)}),false);
  assert.equal(a.valid(null),false);
});
test('accent-insensitive search supports Vietnamese đ',()=>{const {a}=fixture();assert.equal(a.normalize(' ĐẮK LẮK '),'dak lak');assert.equal(a.normalize('Thành phố Hồ Chí Minh'),'thanh pho ho chi minh');});
test('exact address conversion and unresolved legacy address keep original content',()=>{
  const {a,d}=fixture();const v=d.legacy[0];
  const old={provinceCode:v.provinceCode,wardName:v.oldName,street:'12 Đường A',custom:'keep'};
  const next=a.convert(old);assert.equal(next.wardCode,v.wardCode);assert.equal(next.needsConfirmation,false);assert.equal(next.custom,'keep');
  const ambiguous=a.convert({provinceCode:'79',wardName:'Phường 4',street:'280 An Dương Vương'});
  assert.equal(ambiguous.needsConfirmation,true);assert.equal(ambiguous.wardName,'Phường 4');assert.equal(ambiguous.wardCode,undefined);
  assert.deepEqual(plain(a.convert('Địa chỉ cũ chưa rõ')),{legacy:'Địa chỉ cũ chưa rõ',needsConfirmation:true});
});
test('migration backs up once, preserves order snapshots, and is idempotent',()=>{
  const seed={delivery:'địa chỉ cũ',users:[{id:'a',email:'a',address:'old profile'}],'addresses:user:a':['old address'],orders:[{id:'o',address:'Old transaction address'}]};
  const f=fixture(seed);const rawUsers=f.data.get(prefix+'users'),rawOrders=f.data.get(prefix+'orders');
  f.a.migrate();const backup=f.s.read('address-backup-v1',null);
  assert.equal(backup.users,rawUsers);assert.equal(f.data.get(prefix+'orders'),rawOrders);
  assert.equal(f.s.read('delivery',null).needsConfirmation,true);
  assert.equal(f.s.users()[0].address.needsConfirmation,true);
  const after=[...f.data];f.a.migrate();assert.deepEqual([...f.data],after);
});
test('failed conversion write retains first backup and recovers without erasing data',()=>{
  const f=fixture({delivery:'old delivery',users:[{id:'a',email:'a',address:'old profile'}]});
  f.fail(k=>k===prefix+'delivery');assert.throws(()=>f.a.migrate());
  const backup=f.s.read('address-backup-v1',null);assert.equal(backup.delivery,JSON.stringify('old delivery'));
  assert.equal(f.s.read('address-migration-v1',false),false);
  f.fail(()=>false);f.a.migrate();assert.deepEqual(plain(f.s.read('address-backup-v1',null)),plain(backup));
  assert.equal(f.s.read('address-migration-v1',false),true);
});
test('invalid stored JSON is retained in the raw backup without a destructive clear',()=>{
  const f=fixture();f.data.set(prefix+'delivery','{broken');f.a.migrate();
  assert.equal(f.s.read('address-backup-v1',null).delivery,'{broken');assert.equal(f.data.get(prefix+'delivery'),'{broken');
});
test('explicit restore recovers raw address records without rewriting orders',()=>{
  const f=fixture({delivery:'old address',users:[{id:'a',email:'a',address:'old profile'}],orders:[{id:'o',address:'historical'}]});
  const originalDelivery=f.data.get(prefix+'delivery'), originalUsers=f.data.get(prefix+'users'), originalOrders=f.data.get(prefix+'orders');
  f.a.migrate();f.s.write('delivery',{street:'new'});f.a.restoreBackup();
  assert.equal(f.data.get(prefix+'delivery'),originalDelivery);assert.equal(f.data.get(prefix+'users'),originalUsers);assert.equal(f.data.get(prefix+'orders'),originalOrders);
  const after=[...f.data];f.a.migrate();assert.deepEqual([...f.data],after);
  assert.throws(()=>fixture().a.restoreBackup());
});
console.log(`${count} administrative and migration checks passed`);
