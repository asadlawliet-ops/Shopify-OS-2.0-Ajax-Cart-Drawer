<div align="center">

# Shopify OS 2.0 Ajax Cart Drawer + Quick-Add

**A zero-dependency, drop-in cart drawer and quick-add module for any Shopify Online Store 2.0 theme.**

Built and maintained by **[AsadDevLabs](https://www.asaddevlabs.site/)** · MIT License

![Liquid](https://img.shields.io/badge/Liquid-OS%202.0-95BF47?logo=shopify&logoColor=white)
![Vanilla JS](https://img.shields.io/badge/JS-ES2022%20Web%20Components-F7DF1E?logo=javascript&logoColor=black)
![Dependencies](https://img.shields.io/badge/dependencies-0-141414)
![License](https://img.shields.io/badge/license-MIT-F14F16)

</div>

![Demo of the cart drawer and quick add](preview/demo.gif)

> Want to test it locally without a Shopify store? Open [`demo/index.html`](demo/index.html) in any browser — it runs the real module JS/CSS against a lightweight offline Cart API stub.

---

## What it solves

Cart drawer and quick-add apps typically inject 100–300 KB of third-party JavaScript, render a client-side copy of the cart that can drift from Shopify's real pricing, and add another monthly subscription.

This module replaces them with native theme code:

- **~5 KB gzipped JS (unminified), zero dependencies**: no jQuery, no framework, no app script.
- **Server-rendered truth**: the drawer is Liquid. After each cart change, Shopify re-renders it in the **same request** (bundled Section Rendering API), so discounts, selling plans, line-item properties and inventory limits always match checkout.
- **Progressive enhancement**: without JavaScript, quick add posts to `/cart/add` and the cart icon links to `/cart`.
- **Accessible by default**: native `<dialog>` modal (focus trap, `Esc`, inert background), focus returns to the trigger, labelled controls, `aria-live` status updates, `role="alert"` errors and a labelled progress bar.
- **Theme-editor native**: every label, color and threshold is an OS 2.0 schema setting. The drawer opens automatically when you select its section in the editor.

## Features

| Feature | Details |
| --- | --- |
| Slide-out cart drawer | Native `<dialog>`, animated, respects `prefers-reduced-motion` |
| Line-item controls | Quantity stepper, typed quantity, remove; honors variant quantity rules (min/max/increment) |
| Free shipping progress | Configurable threshold and messages with an `[amount]` token |
| Discounts | Line-level and cart-level discount display |
| Order note | Optional, saved with a debounced `/cart/update.js` call |
| Quick add | Single-variant one-click add, or a compact variant picker for multi-variant products |
| Live count bubble | Any `[data-adl-cart-count]` element updates after every change |
| Event API | `adl:cart:updated`, `adl:cart:added`, `adl:cart:error`, and `adl:cart:refresh` |

## Architecture & Shopify APIs

```mermaid
sequenceDiagram
  participant U as Shopper
  participant Q as adl-quick-add
  participant D as adl-cart-drawer
  participant S as Shopify
  U->>Q: Click "Add to cart"
  Q->>S: POST /cart/add.js (FormData + sections=adl-cart-drawer)
  S-->>Q: Line item JSON + rendered drawer HTML
  Q->>D: renderSections(sections)
  D->>D: Swap live regions, sync count bubbles
  D->>U: showModal() + aria-live "Cart updated"
  U->>D: Change quantity / remove
  D->>S: POST /cart/change.js (line key + sections)
  S-->>D: Cart JSON + rendered drawer HTML
```

- **[Cart Ajax API](https://shopify.dev/docs/api/ajax/reference/cart)**: `/cart/add.js`, `/cart/change.js` (by line item key, not index), `/cart/update.js`.
- **[Bundled Section Rendering](https://shopify.dev/docs/api/ajax/reference/cart#bundled-section-rendering)**: the `sections` parameter returns the freshly rendered `adl-cart-drawer` section with each cart mutation, so there is no second round trip.
- **[Section Rendering API](https://shopify.dev/docs/api/ajax/section-rendering)**: `?sections=adl-cart-drawer` resyncs the drawer after errors and back/forward cache restores.
- **OS 2.0 JSON schemas**: one static section for the drawer and one preset section (the quick-add grid) you can add to any JSON template.
- **Web Components**: `<adl-cart-drawer>` and `<adl-quick-add>` are Custom Elements with private class fields. Cart mutations go through a promise queue, so fast clicks can't race each other.
- **`Shopify.routes.root`**: every endpoint is locale and market aware.

## File structure

```text
shopify-ajax-cart-starter/
├── assets/
│   ├── adl-cart-drawer.css      # All styles, themed with --adl-* custom properties
│   └── adl-cart-drawer.js       # <adl-cart-drawer> + <adl-quick-add> Web Components
├── sections/
│   ├── adl-cart-drawer.liquid   # Static drawer section with schema settings
│   └── adl-quick-add-grid.liquid# Optional showcase grid (collection + quick add)
├── snippets/
│   ├── adl-cart-icon.liquid     # Header trigger with live count bubble
│   ├── adl-cart-line-item.liquid# One cart line: stepper, remove, discounts, properties
│   ├── adl-product-card.liquid  # Minimal product card used by the grid
│   └── adl-quick-add.liquid     # Progressive-enhancement quick-add form
├── demo/
│   ├── index.html               # Local interactive preview (no Shopify store required)
│   └── mock-cart.js             # Offline Cart + Section Rendering API stub for demo/
├── preview/
│   └── demo.gif                 # Recorded interactive walkthrough
├── LICENSE
└── README.md
```

Every file is namespaced `adl-`, so nothing collides with your theme's existing `cart-drawer`, `card-product` or `product-form` files.

## Installation (drop-in)

> Works with Dawn and any Online Store 2.0 theme. Duplicate your live theme first and install on the copy.

### 1. Copy the files

Copy `assets/`, `sections/` and `snippets/` into your theme, either through **Online Store → Themes → … → Edit code** or with Shopify CLI:

```bash
shopify theme pull --store your-store.myshopify.com
# copy the module folders into the pulled theme, then:
shopify theme push --unpublished
```

### 2. Render the drawer once in your layout

In `layout/theme.liquid`, just before `</body>`:

```liquid
{% section 'adl-cart-drawer' %}
```

### 3. Turn off your theme's own cart drawer

- **Dawn and Dawn-based themes:** go to **Theme settings → Cart → Cart type** and choose **Page**. This disables Dawn's drawer and notification popup so they don't compete with this one.
- **Other themes:** set the equivalent cart type setting to "page", or remove the theme's own drawer render.

### 4. Connect the header cart icon

Pick one:

```liquid
{%- comment -%} Option A: replace your cart icon with the bundled one {%- endcomment -%}
{% render 'adl-cart-icon', label: 'Cart' %}
```

```liquid
{%- comment -%} Option B: keep your icon and add two attributes {%- endcomment -%}
<a href="{{ routes.cart_url }}" id="cart-icon-bubble" data-adl-cart-open aria-haspopup="dialog">
  …
  <span data-adl-cart-count {% if cart.item_count == 0 %}hidden{% endif %}>{{ cart.item_count }}</span>
</a>
```

In Dawn, search the header files for `cart-icon-bubble` to find the cart link.

### 5. Add quick add to product cards

Either add the **ADL Quick-add grid** section to any template in the theme editor, or render the snippet inside your theme's existing card (Dawn: `snippets/card-product.liquid`):

```liquid
{% render 'adl-quick-add', product: card_product, id_prefix: section_id %}
```

### 6. Customize

Open the theme editor. The **ADL Cart drawer** section exposes every label, the free shipping threshold, colors, drawer width and corner radius.

## Theming

All visual tokens are CSS custom properties. The section's color settings write the first four; override any of them in your theme CSS:

```css
:root {
  --adl-color-bg: #ffffff;
  --adl-color-text: #141414;
  --adl-color-accent: #141414;          /* buttons, progress bar, count bubble */
  --adl-color-accent-contrast: #ffffff;
  --adl-color-success: #1f7a4d;
  --adl-color-error: #b42318;
  --adl-color-overlay: rgb(0 0 0 / 0.45);
  --adl-radius: 8px;
  --adl-drawer-width: 420px;
  --adl-space: 1.25rem;
  --adl-font-size: 0.9375rem;
  --adl-duration: 280ms;
  --adl-ease: cubic-bezier(0.22, 1, 0.36, 1);
}
```

Fonts come from your theme. The module never sets a `font-family`.

## JavaScript API

```js
// Open the drawer from any custom button
document.querySelector('adl-cart-drawer').open();

// Re-render (and optionally open) after adding to the cart with your own code
document.dispatchEvent(new CustomEvent('adl:cart:refresh', { detail: { open: true } }));

// React to cart changes, e.g. for analytics
document.addEventListener('adl:cart:updated', (e) => console.log(e.detail.itemCount));
document.addEventListener('adl:cart:added', (e) => console.log(e.detail.item));
document.addEventListener('adl:cart:error', (e) => console.warn(e.detail.message));
```

To Ajax-enable an existing product form, wrap it in `<adl-quick-add>`:

```liquid
<adl-quick-add>
  {% form 'product', product %} … {% endform %}
</adl-quick-add>
```

## Notes & limitations

- **Multi-currency:** the free shipping threshold is set in your store currency. Liquid has no conversion rate, so the bar is hidden when a shopper browses in another currency rather than showing a wrong amount.
- **Translations:** labels are section settings, not locale keys, so the module drops in without merging `locales/*.json`. They can be translated with Shopify's **Translate & Adapt** app.
- **Browser support:** evergreen browsers (native `<dialog>`, private class fields, `color-mix()`).

## About AsadDevLabs

**[AsadDevLabs](https://www.asaddevlabs.site/)** builds fast, conversion-focused Shopify themes, custom OS 2.0 sections, app-bloat removal and speed audits, plus Next.js web apps and n8n automations.

Need this tailored to your store, or want a native replacement for a heavy app? [Get in touch](https://www.asaddevlabs.site/).

## License

[MIT](LICENSE) © 2026 AsadDevLabs
