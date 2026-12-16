/**
 * AsadDevLabs · Offline demo backend for the Ajax Cart Drawer + Quick-Add module.
 *
 * Stubs window.fetch for the Shopify Cart Ajax API (/cart/add.js, /cart/change.js,
 * /cart/update.js) and the Section Rendering API (?sections=adl-cart-drawer), and
 * renders the same markup as sections/adl-cart-drawer.liquid. This file is for the
 * demo page only. Do not install it in a theme.
 *
 * @copyright 2026 AsadDevLabs (https://www.asaddevlabs.site/)
 * @license MIT
 */
(() => {
  'use strict';

  const SECTION_ID = 'adl-cart-drawer';
  const FREE_SHIPPING_CENTS = 7500;
  const STORAGE_KEY = 'adl-demo-cart';

  const swatch = (bg, fg, shape) =>
    `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient></defs><rect width="400" height="500" fill="url(#g)"/><g fill="${fg}">${shape}</g></svg>`,
    )}`;

  /** Demo catalog. Generic sample products, prices in cents. */
  const PRODUCTS = {
    1001: {
      title: 'Linen Overshirt',
      variant: 'Sand / M',
      price: 5600,
      compare: 0,
      stock: 10,
      image: swatch(['#efe6d8', '#d9c8ae'], '#b49a76', '<path d="M140 150l60-30 60 30 50 40-25 45-25-15v170H140V220l-25 15-25-45z"/>'),
    },
    1002: {
      title: 'Stoneware Mug',
      variant: '',
      price: 1800,
      compare: 2400,
      stock: 3,
      image: swatch(['#e3e9ea', '#c4d2d4'], '#7f989c', '<rect x="135" y="180" width="130" height="150" rx="18"/><path d="M265 210h25a30 30 0 010 60h-25v-18h22a12 12 0 000-24h-22z"/>'),
    },
    1003: {
      title: 'Canvas Tote',
      variant: '',
      price: 3200,
      compare: 0,
      stock: 10,
      image: swatch(['#f1e3d3', '#e2c4a6'], '#c0835a', '<rect x="120" y="200" width="160" height="170" rx="10"/><path d="M160 200v-30a40 40 0 0180 0v30h-14v-30a26 26 0 00-52 0v30z"/>'),
    },
    1004: {
      title: 'Wool Beanie',
      variant: 'Charcoal',
      price: 2400,
      compare: 0,
      stock: 10,
      image: swatch(['#e4e2e7', '#c9c5d0'], '#6f6a7a', '<path d="M120 300a80 90 0 01160 0z"/><rect x="110" y="295" width="180" height="40" rx="10"/><circle cx="200" cy="200" r="18"/>'),
    },
  };

  const load = () => {
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || { items: [], note: '' };
    } catch {
      return { items: [], note: '' };
    }
  };
  const save = () => sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  const state = load();

  const money = (cents) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const cartJson = () => {
    const items = state.items.map((line) => {
      const p = PRODUCTS[line.id];
      return { key: line.key, id: Number(line.id), quantity: line.quantity, product_title: p.title, final_line_price: p.price * line.quantity };
    });
    return {
      note: state.note,
      items,
      item_count: items.reduce((n, i) => n + i.quantity, 0),
      total_price: items.reduce((n, i) => n + i.final_line_price, 0),
      currency: 'USD',
    };
  };

  const lineHtml = (line) => {
    const p = PRODUCTS[line.id];
    const t = esc(p.title);
    const original = (p.compare || p.price) * line.quantity;
    return `<li class="adl-line" data-adl-line data-key="${line.key}">
      <a href="#" class="adl-line__media" tabindex="-1" aria-hidden="true"><img class="adl-line__img" src="${p.image}" alt="" width="80" height="100"></a>
      <div class="adl-line__info">
        <a href="#" class="adl-line__title">${t}</a>
        ${p.variant ? `<p class="adl-line__meta">${esc(p.variant)}</p>` : ''}
        ${p.compare ? `<p class="adl-line__discount">Winter sale (-${money((p.compare - p.price) * line.quantity)})</p>` : ''}
        <div class="adl-line__controls">
          <div class="adl-qty" role="group" aria-label="Quantity: ${t}">
            <button type="button" class="adl-qty__btn" data-adl-qty-step="-1" aria-label="Decrease quantity: ${t}"><svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 12 12"><path d="M2 6h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
            <input class="adl-qty__input" type="number" inputmode="numeric" value="${line.quantity}" min="0" step="1" aria-label="Quantity: ${t}" data-adl-qty-input>
            <button type="button" class="adl-qty__btn" data-adl-qty-step="1" aria-label="Increase quantity: ${t}"><svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 12 12"><path d="M2 6h8M6 2v8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
          </div>
          <button type="button" class="adl-line__remove" data-adl-remove>Remove<span class="adl-visually-hidden">: ${t}</span></button>
        </div>
      </div>
      <div class="adl-line__price">${original > p.price * line.quantity ? `<s class="adl-line__compare">${money(original)}</s>` : ''}<span>${money(p.price * line.quantity)}</span></div>
    </li>`;
  };

  /** Mirrors the markup of sections/adl-cart-drawer.liquid. */
  const sectionHtml = () => {
    const cart = cartJson();
    const remaining = Math.max(0, FREE_SHIPPING_CENTS - cart.total_price);
    const progress = Math.min(100, Math.floor((cart.total_price * 100) / FREE_SHIPPING_CENTS));
    const shipping = cart.item_count
      ? `<p id="AdlCartDrawerShipping-${SECTION_ID}" class="adl-cart-drawer__shipping-msg${remaining === 0 ? ' is-unlocked' : ''}">${remaining ? `You're ${money(remaining)} away from free shipping.` : "You've unlocked free shipping!"}</p>
         <div class="adl-progress" role="progressbar" aria-labelledby="AdlCartDrawerShipping-${SECTION_ID}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}" style="--adl-progress: ${progress}%;"><span class="adl-progress__fill"></span></div>`
      : '';
    const items = cart.item_count
      ? `<ul class="adl-cart-drawer__items" role="list">${state.items.map(lineHtml).join('')}</ul>`
      : `<div class="adl-cart-drawer__empty"><p>Your cart is empty.</p><a href="#shop" class="adl-button adl-button--outline" data-adl-cart-close>Continue shopping</a></div>`;
    const footer = cart.item_count
      ? `<div class="adl-cart-drawer__subtotal"><span>Subtotal</span><span class="adl-cart-drawer__subtotal-value">${money(cart.total_price)} USD</span></div>
         <p class="adl-cart-drawer__note-text">Taxes, discounts and shipping calculated at checkout.</p>
         <form action="#" method="post" class="adl-cart-drawer__checkout" onsubmit="event.preventDefault();alert('Demo only: this would continue to Shopify checkout.')"><button type="submit" name="checkout" class="adl-button adl-button--block">Check out</button></form>`
      : '';
    return `<div id="shopify-section-${SECTION_ID}" class="shopify-section"><adl-cart-drawer data-section-id="${SECTION_ID}" data-item-count="${cart.item_count}">
      <span class="adl-cart-drawer__count" data-adl-region="count">(${cart.item_count})</span>
      <div class="adl-cart-drawer__shipping" data-adl-region="shipping">${shipping}</div>
      <div class="adl-cart-drawer__body" data-adl-region="items">${items}</div>
      <footer class="adl-cart-drawer__footer" data-adl-region="footer">${footer}</footer>
    </adl-cart-drawer></div>`;
  };

  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const delay = (ms) => new Promise((r) => setTimeout(r, ms));
  const parseBody = (body) => {
    if (body instanceof FormData) return Object.fromEntries(body.entries());
    try {
      return JSON.parse(body || '{}');
    } catch {
      return {};
    }
  };

  const nativeFetch = window.fetch.bind(window);

  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url, window.location.href);
    const isCart = /\/cart\/(add|change|update)\.js$/.test(url.pathname);
    if (!isCart && !url.searchParams.has('sections')) return nativeFetch(input, init);

    await delay(260);
    const body = parseBody(init.body);

    if (url.pathname.endsWith('/cart/add.js')) {
      const product = PRODUCTS[body.id];
      if (!product) return json({ status: 404, message: 'Cart Error', description: 'Product not found' }, 404);
      const qty = Number(body.quantity) || 1;
      const line = state.items.find((l) => l.id === String(body.id));
      if ((line?.quantity || 0) + qty > product.stock) {
        return json({ status: 422, message: 'Cart Error', description: `All ${product.stock} ${product.title} are in your cart.` }, 422);
      }
      if (line) line.quantity += qty;
      else state.items.unshift({ id: String(body.id), key: `${body.id}:demo`, quantity: qty });
      save();
      return json({ id: Number(body.id), quantity: qty, sections: { [SECTION_ID]: sectionHtml() } });
    }

    if (url.pathname.endsWith('/cart/change.js')) {
      const line = state.items.find((l) => l.key === body.id);
      if (line) {
        const cap = PRODUCTS[line.id].stock;
        line.quantity = Math.min(cap, Math.max(0, Number(body.quantity)));
        if (line.quantity === 0) state.items = state.items.filter((l) => l !== line);
      }
      save();
      return json({ ...cartJson(), sections: { [SECTION_ID]: sectionHtml() } });
    }

    if (url.pathname.endsWith('/cart/update.js')) {
      if (typeof body.note === 'string') state.note = body.note;
      save();
      return json(cartJson());
    }

    return json({ [SECTION_ID]: sectionHtml() });
  };

  window.ADL_DEMO = {
    reset() {
      state.items = [];
      state.note = '';
      save();
      document.dispatchEvent(new CustomEvent('adl:cart:refresh'));
    },
  };

  document.addEventListener('DOMContentLoaded', () => document.dispatchEvent(new CustomEvent('adl:cart:refresh')));
})();
