/**
 * AsadDevLabs · Ajax Cart Drawer + Quick-Add for Shopify Online Store 2.0
 *
 * Zero-dependency Web Components:
 *   <adl-cart-drawer>  Native <dialog> drawer, re-rendered with the bundled Section Rendering API.
 *   <adl-quick-add>    Upgrades a native /cart/add form to an Ajax add that opens the drawer.
 *
 * Public events (dispatched on document):
 *   adl:cart:updated  detail: { itemCount }
 *   adl:cart:added    detail: { item }
 *   adl:cart:error    detail: { message }
 * Listened events:
 *   adl:cart:refresh  detail: { open?: boolean }  Re-render the drawer (e.g. after a custom add).
 *
 * @copyright 2026 AsadDevLabs (https://www.asaddevlabs.site/)
 * @license MIT
 */
(() => {
  'use strict';

  if (customElements.get('adl-cart-drawer') && customElements.get('adl-quick-add')) return;

  const ROOT = (() => {
    const root = window.Shopify?.routes?.root || '/';
    return root.endsWith('/') ? root : `${root}/`;
  })();

  const ENDPOINTS = Object.freeze({
    add: `${ROOT}cart/add.js`,
    change: `${ROOT}cart/change.js`,
    update: `${ROOT}cart/update.js`,
  });

  const EVENTS = Object.freeze({
    updated: 'adl:cart:updated',
    added: 'adl:cart:added',
    error: 'adl:cart:error',
    refresh: 'adl:cart:refresh',
  });

  const LINE_DEBOUNCE_MS = 350;
  const NOTE_DEBOUNCE_MS = 500;
  const ERROR_TIMEOUT_MS = 6000;

  /** Error thrown when a Cart Ajax API request fails. */
  class CartRequestError extends Error {
    /**
     * @param {string} message - Human-readable message (Shopify's `description` when available).
     * @param {number} status - HTTP status code.
     */
    constructor(message, status) {
      super(message);
      this.name = 'CartRequestError';
      this.status = status;
    }
  }

  /**
   * @param {Function} fn
   * @param {number} wait
   * @returns {Function}
   */
  const debounce = (fn, wait) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  };

  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const emit = (name, detail = {}) => document.dispatchEvent(new CustomEvent(name, { detail }));

  /**
   * POST to a Cart Ajax API endpoint and return the parsed JSON body.
   * @param {string} url
   * @param {Record<string, unknown> | FormData} body
   * @returns {Promise<Record<string, any>>}
   * @throws {CartRequestError}
   */
  async function cartRequest(url, body) {
    const isFormData = body instanceof FormData;
    const headers = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
    if (!isFormData) headers['Content-Type'] = 'application/json';

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: isFormData ? body : JSON.stringify(body),
    });

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      throw new CartRequestError(data?.description || data?.message || response.statusText, response.status);
    }
    return data ?? {};
  }

  /**
   * Sync every cart count bubble and trigger label on the page.
   * @param {number} count
   */
  function updateCountBubbles(count) {
    document.querySelectorAll('[data-adl-cart-count]').forEach((bubble) => {
      bubble.textContent = String(count);
      bubble.hidden = count === 0;
    });
    document.querySelectorAll('[data-adl-cart-open][data-adl-cart-label]').forEach((trigger) => {
      trigger.setAttribute('aria-label', `${trigger.dataset.adlCartLabel} (${count})`);
    });
  }

  /**
   * Slide-out cart drawer built on the native <dialog> element.
   * Focus trapping, Escape handling and inert background come from showModal().
   */
  class AdlCartDrawer extends HTMLElement {
    #dialog = null;
    #lastTrigger = null;
    #closeTimer = 0;
    #errorTimer = 0;
    #queue = Promise.resolve();
    #lineTimers = new Map();

    connectedCallback() {
      this.#dialog = this.querySelector('dialog');
      if (!this.#dialog) return;

      this.#dialog.addEventListener('cancel', this.#onCancel);
      this.#dialog.addEventListener('click', this.#onDialogClick);
      this.#dialog.addEventListener('change', this.#onDialogChange);
      this.#dialog.addEventListener('input', this.#onDialogInput);
      document.addEventListener('click', this.#onDocumentClick);
      document.addEventListener(EVENTS.refresh, this.#onRefreshRequest);
      document.addEventListener('shopify:section:select', this.#onEditorSelect);
      document.addEventListener('shopify:section:deselect', this.#onEditorDeselect);
      window.addEventListener('pageshow', this.#onPageShow);
    }

    disconnectedCallback() {
      this.#dialog?.removeEventListener('cancel', this.#onCancel);
      this.#dialog?.removeEventListener('click', this.#onDialogClick);
      this.#dialog?.removeEventListener('change', this.#onDialogChange);
      this.#dialog?.removeEventListener('input', this.#onDialogInput);
      document.removeEventListener('click', this.#onDocumentClick);
      document.removeEventListener(EVENTS.refresh, this.#onRefreshRequest);
      document.removeEventListener('shopify:section:select', this.#onEditorSelect);
      document.removeEventListener('shopify:section:deselect', this.#onEditorDeselect);
      window.removeEventListener('pageshow', this.#onPageShow);
      document.documentElement.classList.remove('adl-scroll-lock');
      clearTimeout(this.#closeTimer);
      clearTimeout(this.#errorTimer);
      this.#lineTimers.forEach((timer) => clearTimeout(timer));
      this.#lineTimers.clear();
    }

    /** Section ID used for bundled section rendering. */
    get sectionId() {
      return this.dataset.sectionId;
    }

    get isOpen() {
      return Boolean(this.#dialog?.open) && this.#dialog.classList.contains('is-open');
    }

    /**
     * Open the drawer.
     * @param {HTMLElement} [trigger] - Element to return focus to on close.
     */
    open(trigger) {
      if (!this.#dialog) return;
      clearTimeout(this.#closeTimer);
      if (trigger instanceof HTMLElement) this.#lastTrigger = trigger;
      else if (!this.#dialog.open) this.#lastTrigger = document.activeElement;

      if (!this.#dialog.open) this.#dialog.showModal();
      document.documentElement.classList.add('adl-scroll-lock');
      requestAnimationFrame(() => this.#dialog.classList.add('is-open'));
      this.#setTriggersExpanded(true);
    }

    /** Close the drawer and restore focus to the element that opened it. */
    close() {
      if (!this.#dialog?.open) return;
      this.#dialog.classList.remove('is-open');
      clearTimeout(this.#closeTimer);
      this.#closeTimer = setTimeout(() => {
        this.#dialog.close();
        document.documentElement.classList.remove('adl-scroll-lock');
        this.#setTriggersExpanded(false);
        if (this.#lastTrigger?.isConnected) this.#lastTrigger.focus({ preventScroll: true });
        this.#lastTrigger = null;
      }, prefersReducedMotion() ? 0 : this.#transitionMs());
    }

    /**
     * Replace the drawer's live regions with freshly rendered section HTML.
     * @param {Record<string, string> | undefined} sections - `sections` object from a Cart API response.
     * @returns {boolean} Whether the drawer was updated.
     */
    renderSections(sections) {
      const html = sections?.[this.sectionId];
      if (typeof html !== 'string') return false;

      const fresh = new DOMParser().parseFromString(html, 'text/html').querySelector('adl-cart-drawer');
      if (!fresh) return false;

      fresh.querySelectorAll('[data-adl-region]').forEach((region) => {
        const current = this.querySelector(`[data-adl-region="${region.dataset.adlRegion}"]`);
        if (current) current.replaceWith(region);
      });

      const count = Number(fresh.dataset.itemCount) || 0;
      this.dataset.itemCount = String(count);
      updateCountBubbles(count);
      emit(EVENTS.updated, { itemCount: count });
      return true;
    }

    /**
     * Fetch the drawer section on its own through the Section Rendering API.
     * @returns {Promise<boolean>}
     */
    async refresh() {
      try {
        const url = `${window.location.pathname}?sections=${encodeURIComponent(this.sectionId)}`;
        const response = await fetch(url, { headers: { Accept: 'application/json' } });
        if (!response.ok) throw new CartRequestError(response.statusText, response.status);
        return this.renderSections(await response.json());
      } catch (error) {
        console.error('[adl-cart-drawer] refresh failed', error);
        return false;
      }
    }

    /**
     * Change a line's quantity (0 removes it). Requests are serialized to keep the cart consistent.
     * @param {string} key - Line item key.
     * @param {number} quantity
     * @returns {Promise<void>}
     */
    updateLine(key, quantity) {
      return this.#enqueue(async () => {
        const line = this.#findLine(key);
        const lines = [...this.querySelectorAll('[data-adl-line]')];
        const index = lines.indexOf(line);
        const hadFocus = Boolean(line?.contains(document.activeElement));

        line?.classList.add('is-busy');
        line?.setAttribute('aria-busy', 'true');

        try {
          const cart = await cartRequest(ENDPOINTS.change, {
            id: key,
            quantity,
            sections: this.sectionId,
            sections_url: window.location.pathname,
          });
          if (!this.renderSections(cart.sections)) await this.refresh();

          const updated = cart.items?.find((item) => item.key === key);
          if (updated && updated.quantity < quantity) {
            this.#showError(this.#template(this.dataset.msgMaxQuantity, { quantity: updated.quantity }));
          } else {
            this.#announce(quantity === 0 ? this.dataset.msgRemoved : this.dataset.msgUpdated);
          }
          if (hadFocus) this.#restoreFocus(key, index);
        } catch (error) {
          this.#showError(error instanceof CartRequestError && error.message ? error.message : this.dataset.msgError);
          console.error('[adl-cart-drawer] line update failed', error);
          await this.refresh();
        } finally {
          const current = this.#findLine(key);
          current?.classList.remove('is-busy');
          current?.removeAttribute('aria-busy');
        }
      });
    }

    #onCancel = (event) => {
      event.preventDefault();
      this.close();
    };

    #onDialogClick = (event) => {
      if (event.target === this.#dialog) {
        this.close();
        return;
      }

      const control = event.target.closest('[data-adl-cart-close], [data-adl-qty-step], [data-adl-remove]');
      if (!control) return;

      if (control.hasAttribute('data-adl-cart-close')) {
        event.preventDefault();
        this.close();
        return;
      }

      const line = control.closest('[data-adl-line]');
      if (!line) return;

      if (control.hasAttribute('data-adl-remove')) {
        this.#cancelScheduled(line.dataset.key);
        this.updateLine(line.dataset.key, 0);
        return;
      }

      const input = line.querySelector('[data-adl-qty-input]');
      if (!input) return;
      const step = Number(input.step) || 1;
      const max = input.max ? Number(input.max) : Infinity;
      const next = Math.min(max, Math.max(0, (Number(input.value) || 0) + Number(control.dataset.adlQtyStep) * step));
      input.value = String(next);
      this.#scheduleLineUpdate(line);
    };

    #onDialogChange = (event) => {
      const input = event.target.closest('[data-adl-qty-input]');
      if (!input) return;
      const line = input.closest('[data-adl-line]');
      if (line) this.#scheduleLineUpdate(line, 0);
    };

    #onDialogInput = (event) => {
      if (event.target.matches('[data-adl-cart-note]')) this.#saveNote(event.target.value);
    };

    #onDocumentClick = (event) => {
      const trigger = event.target.closest?.('[data-adl-cart-open]');
      if (!trigger || event.defaultPrevented) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      this.open(trigger);
    };

    #onRefreshRequest = async (event) => {
      await this.refresh();
      if (event.detail?.open) this.open();
    };

    #onEditorSelect = (event) => {
      if (event.detail?.sectionId === this.sectionId) this.open();
    };

    #onEditorDeselect = (event) => {
      if (event.detail?.sectionId === this.sectionId) this.close();
    };

    #onPageShow = (event) => {
      if (event.persisted) this.refresh();
    };

    #saveNote = debounce(async (note) => {
      try {
        await cartRequest(ENDPOINTS.update, { note });
      } catch (error) {
        this.#showError(this.dataset.msgError);
        console.error('[adl-cart-drawer] note update failed', error);
      }
    }, NOTE_DEBOUNCE_MS);

    /**
     * @param {HTMLElement} line
     * @param {number} [delay]
     */
    #scheduleLineUpdate(line, delay = LINE_DEBOUNCE_MS) {
      const { key } = line.dataset;
      this.#cancelScheduled(key);
      this.#lineTimers.set(
        key,
        setTimeout(() => {
          this.#lineTimers.delete(key);
          const input = this.#findLine(key)?.querySelector('[data-adl-qty-input]');
          const quantity = Math.max(0, Math.floor(Number(input?.value)));
          if (Number.isFinite(quantity)) this.updateLine(key, quantity);
        }, delay),
      );
    }

    #cancelScheduled(key) {
      clearTimeout(this.#lineTimers.get(key));
      this.#lineTimers.delete(key);
    }

    /**
     * @param {() => Promise<void>} task
     * @returns {Promise<void>}
     */
    #enqueue(task) {
      const run = this.#queue.then(task);
      this.#queue = run.catch(() => {});
      return run;
    }

    #findLine(key) {
      return this.querySelector(`[data-adl-line][data-key="${CSS.escape(key)}"]`);
    }

    #restoreFocus(key, index) {
      const target =
        this.#findLine(key)?.querySelector('[data-adl-qty-input]') ||
        this.querySelectorAll('[data-adl-line]')[Math.max(0, index - 1)]?.querySelector('[data-adl-qty-input]') ||
        this.querySelector('[data-adl-cart-close]');
      target?.focus({ preventScroll: true });
    }

    #announce(message) {
      const status = this.querySelector('[data-adl-cart-status]');
      if (!status || !message) return;
      status.textContent = '';
      setTimeout(() => {
        status.textContent = message;
      }, 100);
    }

    #showError(message) {
      const el = this.querySelector('[data-adl-cart-error]');
      const text = message || this.dataset.msgError;
      emit(EVENTS.error, { message: text });
      if (!el) return;
      el.textContent = text;
      el.hidden = false;
      clearTimeout(this.#errorTimer);
      this.#errorTimer = setTimeout(() => {
        el.hidden = true;
        el.textContent = '';
      }, ERROR_TIMEOUT_MS);
    }

    #template(text = '', values = {}) {
      return Object.entries(values).reduce((out, [name, value]) => out.replaceAll(`[${name}]`, String(value)), text);
    }

    #setTriggersExpanded(expanded) {
      document.querySelectorAll('[data-adl-cart-open]').forEach((trigger) => {
        trigger.setAttribute('aria-expanded', String(expanded));
      });
    }

    #transitionMs() {
      const value = getComputedStyle(this).getPropertyValue('--adl-duration').trim();
      const ms = value.endsWith('ms') ? parseFloat(value) : parseFloat(value) * 1000;
      return Number.isFinite(ms) ? ms : 280;
    }
  }

  /**
   * Wraps any <form action="/cart/add"> and turns it into an Ajax add-to-cart.
   * Falls back to the native form POST when the cart drawer is not on the page.
   */
  class AdlQuickAdd extends HTMLElement {
    #form = null;
    #button = null;
    #error = null;

    connectedCallback() {
      this.#form = this.querySelector('form');
      this.#button = this.#form?.querySelector('[type="submit"]') ?? null;
      this.#error = this.querySelector('[data-adl-quick-add-error]');
      this.#form?.addEventListener('submit', this.#onSubmit);
    }

    disconnectedCallback() {
      this.#form?.removeEventListener('submit', this.#onSubmit);
    }

    #onSubmit = async (event) => {
      const drawer = document.querySelector('adl-cart-drawer');
      if (!drawer?.sectionId) return;

      event.preventDefault();
      if (this.#button?.getAttribute('aria-busy') === 'true' || this.#button?.disabled) return;

      this.#setLoading(true);
      this.#clearError();

      const formData = new FormData(this.#form);
      formData.append('sections', drawer.sectionId);
      formData.append('sections_url', window.location.pathname);

      try {
        const item = await cartRequest(ENDPOINTS.add, formData);
        if (!drawer.renderSections(item.sections)) await drawer.refresh();
        drawer.open(this.#button ?? undefined);
        emit(EVENTS.added, { item });
      } catch (error) {
        const message = error instanceof CartRequestError && error.message ? error.message : drawer.dataset.msgError;
        this.#showError(message);
        emit(EVENTS.error, { message });
        console.error('[adl-quick-add] add to cart failed', error);
      } finally {
        this.#setLoading(false);
      }
    };

    #setLoading(loading) {
      if (!this.#button) return;
      this.#button.classList.toggle('is-loading', loading);
      this.#button.setAttribute('aria-busy', String(loading));
    }

    #showError(message) {
      if (!this.#error) return;
      this.#error.textContent = message;
      this.#error.hidden = false;
    }

    #clearError() {
      if (!this.#error) return;
      this.#error.textContent = '';
      this.#error.hidden = true;
    }
  }

  if (!customElements.get('adl-cart-drawer')) customElements.define('adl-cart-drawer', AdlCartDrawer);
  if (!customElements.get('adl-quick-add')) customElements.define('adl-quick-add', AdlQuickAdd);
})();
