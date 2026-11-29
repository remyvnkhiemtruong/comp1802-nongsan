import '@angular/compiler';
import { NgTemplateOutlet } from '@angular/common';
import { Component, afterNextRender, afterRenderEffect, computed, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { pages } from './pages.generated.js';

const { items, categories, buyingSuggestions } = window.vuonSomCatalog;
const filterKeys = ['q', 'category', 'origin', 'min', 'max', 'sort'];
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
const readFilters = () => {
  const query = new URLSearchParams(location.search);
  return Object.fromEntries(filterKeys.map(key => [key, query.get(key) || (key === 'sort' ? 'default' : '')]));
};
const page = document.body.dataset.page;
const scriptRoot = new URL(import.meta.url);

function loadScript(name) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const url = new URL('js/' + name + '.js', scriptRoot);
    url.search = scriptRoot.search;
    script.src = url.href;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}

class StorefrontPage {
  filters = signal(readFilters());
  filtersOpen = signal(false);
  basket = signal(null);
  checkout = signal(null);
  categories = categories;
  origins = [...new Set(items.map(product => product.origin))];
  sortedOrigins = [...this.origins].sort((a, b) => a.localeCompare(b, 'vi'));
  featured = items.slice(0, 8);
  combos = buyingSuggestions.map(combo => ({
    ...combo,
    products: combo.productIds.map(id => items.find(product => product.id === id))
  }));
  product = items.find(product => product.id === Number(new URLSearchParams(location.search).get('id')));
  related = this.product ? items.filter(product => product.category === this.product.category && product.id !== this.product.id) : [];
  chips = computed(() => filterKeys.filter(key => key !== 'sort' && this.filters()[key]));
  catalog = computed(() => {
    const { q, category, origin, min, max, sort } = this.filters();
    const list = items.filter(product =>
      normalize([product.name, product.origin, product.legacyOrigin, product.category, product.description].join(' ')).includes(normalize(q)) &&
      (!category || product.category === category) && (!origin || product.origin === origin) &&
      (!min || product.price >= Number(min)) && (!max || product.price <= Number(max))
    );
    const orders = {
      asc: (a, b) => a.price - b.price,
      desc: (a, b) => b.price - a.price,
      az: (a, b) => a.name.localeCompare(b.name, 'vi'),
      za: (a, b) => b.name.localeCompare(a.name, 'vi')
    };
    return Object.hasOwn(orders, sort) ? list.sort(orders[sort]) : list;
  });

  constructor() {
    window.addEventListener('popstate', () => this.filters.set(readFilters()));
    window.addEventListener('vuon-som:basket', event => this.basket.set(event.detail));
    window.addEventListener('vuon-som:checkout', event => this.checkout.set(event.detail));
    let boundForm;
    afterRenderEffect(() => {
      const state = this.checkout();
      const form = document.querySelector('#checkout form');
      if (state && form && form !== boundForm) state.bindAddress(form);
      boundForm = form;
    });
    afterNextRender(async () => {
      try {
        await loadScript('main');
        await loadScript('storefront');
      } catch (error) {
        console.error(error);
        const message = document.getElementById('status');
        if (message) message.textContent = 'Không thể tải chức năng mua hàng. Vui lòng tải lại trang.';
      }
    });
  }

  links(key, value) { return 'products.html?' + new URLSearchParams({ [key]: value }); }
  categoryImage(category) { return items.find(product => product.category === category)?.image; }
  itemUrl(id) { return 'product.html?id=' + id; }
  money(value) { return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value); }
  comboPrice(products) { return products.reduce((total, product) => total + product.price, 0); }

  setFilter(key, value) {
    this.updateFilters({ ...this.filters(), [key]: value });
  }

  clearFilters() {
    this.updateFilters(Object.fromEntries(filterKeys.map(key => [key, key === 'sort' ? 'default' : ''])));
  }

  updateFilters(filters) {
    this.filters.set(filters);
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value && !(key === 'sort' && value === 'default')) params.set(key, value);
    }
    const query = params.toString();
    const url = location.pathname + (query ? '?' + query : '') + location.hash;
    if (url !== location.pathname + location.search + location.hash) history.pushState(null, '', url);
  }
}

Component({ selector: 'vuon-som', imports: [NgTemplateOutlet], template: pages[page] ?? pages.index })(StorefrontPage);
bootstrapApplication(StorefrontPage, { providers: [provideZonelessChangeDetection()] }).catch(console.error);
