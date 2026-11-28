/* Build the browser dataset from the reviewed local JSON sources. */
'use strict';
const {readFileSync,writeFileSync}=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const load=name=>JSON.parse(readFileSync(path.join(root,'data',name+'.json'),'utf8'));
const data={provinces:load('provinces'),wards:load('wards'),legacy:load('legacy-addresses'),metadata:load('administrative-metadata')};
const {provinces,wards,legacy,metadata}=data;
assert.equal(provinces.length,metadata.provinceCount,'Province count differs from metadata');
assert.equal(wards.length,metadata.wardCount,'Ward count differs from metadata');
assert.equal(new Set(provinces.map(p=>p.code)).size,provinces.length,'Duplicate province code');
assert.equal(new Set(wards.map(w=>w.code)).size,wards.length,'Duplicate ward code');
assert.match(metadata.checkedAt,/^\d{4}-\d{2}-\d{2}$/,'Missing review date');
const provinceCodes=new Set(provinces.map(p=>p.code));
for(const p of provinces){
  assert.match(p.code,/^\d{2}$/,'Province codes must remain strings of two digits');
  assert.ok(p.name&&['province','city'].includes(p.type),'Invalid province name/type');
  assert.ok(p.effectiveFrom<=metadata.checkedAt,'Future province change cannot be applied');
}
for(const w of wards){
  assert.match(w.code,/^\d{5}$/,'Ward codes must remain strings of five digits');
  assert.ok(provinceCodes.has(w.provinceCode),'Orphan ward '+w.code);
  assert.ok(w.name&&['commune','ward','special'].includes(w.type),'Invalid ward name/type');
  assert.ok(w.effectiveFrom<=metadata.checkedAt,'Future ward change cannot be applied');
  assert.ok(w.source,'Missing ward provenance '+w.code);
}
const transitionKeys=new Set();
for(const old of legacy){
  const key=old.provinceCode+':'+old.oldName;
  assert.ok(!transitionKeys.has(key),'Ambiguous exact legacy mapping '+key);
  transitionKeys.add(key);
  const target=wards.find(w=>w.code===old.wardCode);
  assert.ok(target&&target.provinceCode===old.provinceCode,'Invalid legacy target '+key);
}
const content='/* Generated from data/*.json. See docs/ADMINISTRATIVE_DATA.md. */\nconst ADMIN_DATA = '+JSON.stringify(data)+';\n';
const target=path.join(root,'js','administrative-data.js');
if(process.argv.includes('--check'))assert.ok(readFileSync(target,'utf8').replace(/\r\n/g,'\n')===content,'Generated dataset is stale; run node scripts/build-administrative-data.cjs');
else writeFileSync(target,content,'utf8');
console.log(`${process.argv.includes('--check')?'Verified':'Built'} administrative data: ${provinces.length} provinces, ${wards.length} wards, ${legacy.length} exact legacy mappings`);
