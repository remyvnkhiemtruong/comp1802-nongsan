/* Two-level administrative addresses. Historical order snapshots are immutable. */
'use strict';
const Address = (() => {
  const normalize = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
  const province = code => ADMIN_DATA.provinces.find(p => p.code === code);
  const ward = code => ADMIN_DATA.wards.find(w => w.code === code);
  function valid(value) {
    return !!value && !!province(value.provinceCode) && ward(value.wardCode)?.provinceCode === value.provinceCode && typeof value.street === 'string' && value.street.trim().length > 0 && value.street.length <= 300;
  }
  function format(value) {
    if (!valid(value)) return '';
    return [value.street.trim(), ward(value.wardCode).name, province(value.provinceCode).name].join(', ');
  }
  function convert(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {legacy:value, needsConfirmation:true};
    if (valid(value)) return {...value, needsConfirmation:false};
    const candidates = ADMIN_DATA.legacy.filter(x => x.provinceCode === value.provinceCode && normalize(x.oldName) === normalize(value.wardName));
    if (candidates.length === 1 && valid({...value, wardCode:candidates[0].wardCode})) return {...value, wardCode:candidates[0].wardCode, needsConfirmation:false};
    return {...value, needsConfirmation:true};
  }
  function migrate() {
    const key = 'address-migration-v1';
    if (Store.read(key, false)) return;
    const keys = [];
    for (let i=0;i<localStorage.length;i++) {
      const full = localStorage.key(i);
      if (full?.startsWith(Store.prefix) && /^(addresses(?::.*)?|delivery|users)$/.test(full.slice(Store.prefix.length))) keys.push(full.slice(Store.prefix.length));
    }
    const backup = {};
    keys.forEach(k => { backup[k] = localStorage.getItem(Store.prefix+k); });
    // Never replace the first backup on a retry after a partial write.
    if (Store.read('address-backup-v1', null) === null) Store.write('address-backup-v1', backup);
    for (const k of keys) {
      const value = Store.read(k, null);
      if (k === 'users' && Array.isArray(value)) Store.write(k,value.map(u => u && u.address ? {...u, address:convert(u.address)} : u));
      else if (k.startsWith('addresses') && Array.isArray(value)) Store.write(k,value.map(convert));
      else if (k === 'delivery' && value !== null) Store.write(k,convert(value));
    }
    Store.write(key, true);
  }
  function restoreBackup() {
    const backup=Store.read('address-backup-v1',null);
    if(!backup||typeof backup!=='object'||Array.isArray(backup))throw Error('Không có bản sao lưu địa chỉ hợp lệ.');
    for(const [key,raw] of Object.entries(backup)){
      if(/^(addresses(?::.*)?|delivery|users)$/.test(key)&&typeof raw==='string') localStorage.setItem(Store.prefix+key,raw);
    }
    // Restoring is explicit; do not immediately migrate the restored records again.
    Store.write('address-migration-v1',true);
  }
  function fields(value = {}) {
    return `<div class="address-fields"><label>Tìm tỉnh/thành phố<input type="search" data-province-search autocomplete="off" placeholder="Nhập tên có dấu hoặc không dấu"></label><label>Tỉnh/Thành phố *<select name="provinceCode" required><option value="">Chọn tỉnh/thành phố</option></select></label><label>Tìm xã/phường/đặc khu<input type="search" data-ward-search autocomplete="off" placeholder="Nhập tên địa phương"></label><label>Xã/Phường/Đặc khu *<select name="wardCode" required disabled><option value="">Chọn địa phương</option></select></label><label class="full">Số nhà, đường, ấp/thôn/tổ dân phố *<input name="street" required maxlength="300" autocomplete="street-address"></label></div>`;
  }
  function bind(form, value = {}) {
    form.addressController?.abort();
    const controller = new AbortController();
    form.addressController = controller;
    const listenerOptions = {signal:controller.signal};
    const p = form.elements.provinceCode, w = form.elements.wardCode;
    if (!p || !w) return;
    const ps = form.querySelector('[data-province-search]'), ws = form.querySelector('[data-ward-search]');
    function options(select, list, selected, first) {
      select.replaceChildren(new Option(first, ''));
      for (const item of list) select.add(new Option(item.name,item.code,false,item.code===selected));
    }
    function wards(selected = '') {
      options(w,ADMIN_DATA.wards.filter(x=>x.provinceCode===p.value && normalize(x.name).includes(normalize(ws.value))),selected,'Chọn địa phương');
      w.disabled = !p.value;
    }
    function provinces() {
      const selected = p.value || value.provinceCode;
      options(p,ADMIN_DATA.provinces.filter(x=>normalize(x.name).includes(normalize(ps.value))),selected,'Chọn tỉnh/thành phố');
      wards(w.value);
    }
    provinces(); wards(value.wardCode);
    form.elements.street.value = typeof value.street === 'string' ? value.street : '';
    p.addEventListener('change',()=>{ ws.value=''; wards(); },listenerOptions);
    ps.addEventListener('input',provinces,listenerOptions);
    ws.addEventListener('input',()=>wards(w.value),listenerOptions);
  }
  return {normalize, province, ward, valid, format, convert, migrate, restoreBackup, fields, bind};
})();
