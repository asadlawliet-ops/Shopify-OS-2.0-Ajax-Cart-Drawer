<div align="center">

# Shopify OS 2.0 Ajax Cart Drawer + Quick-Add

**A zero-dependency, drop-in cart drawer and quick-add module for any Shopify Online Store 2.0 theme — shipping with built-in Light Editorial and Dark Obsidian themes.**

Built and maintained by **[AsadDevLabs](https://www.asaddevlabs.site/)** · MIT License

![Liquid](https://img.shields.io/badge/Liquid-OS%202.0-95BF47?logo=shopify&logoColor=white)
![Vanilla JS](https://img.shields.io/badge/JS-ES2022%20Web%20Components-F7DF1E?logo=javascript&logoColor=black)
![Bundle](https://img.shields.io/badge/JS%20size-~5%20KB%20gzipped-141414)
![Themes](https://img.shields.io/badge/Themes-Light%20%26%20Dark-F14F16)
![License](https://img.shields.io/badge/license-MIT-141414)

</div>

<br/>

### Live Interaction Preview — Dark Obsidian Theme

![Dark Obsidian Ajax Cart Drawer and Quick-Add walkthrough](preview/demo-dark.gif)

### Live Interaction Preview — Light Editorial Theme

![Light Editorial Ajax Cart Drawer and Quick-Add walkthrough](preview/demo-light.gif)

> **Try it locally without a Shopify store:** clone the repo and open [`demo/index.html`](demo/index.html) in any browser. It runs the real module JS & CSS with a live Light/Dark theme toggle against a lightweight offline Cart & Section Rendering API stub.

---

## Dual-Theme Visual Gallery

Switch between **Light editorial** and **Dark obsidian** directly from the Shopify Theme Editor (`Theme preset` setting) or customize every token via `--adl-*` CSS custom properties.

| Dark Obsidian — Storefront Grid | Dark Obsidian — Ajax Cart Drawer |
| :---: | :---: |
| ![Dark Obsidian Storefront Grid](preview/dark-storefront.png) | ![Dark Obsidian Ajax Cart Drawer](preview/dark-drawer.png) |

| Light Editorial — Storefront Grid | Light Editorial — Ajax Cart Drawer |
| :---: | :---: |
| ![Light Editorial Storefront Grid](preview/light-storefront.png) | ![Light Editorial Ajax Cart Drawer](preview/light-drawer.png) |

---

## What it solves

Cart drawer and quick-add apps typically inject 100–300 KB of third-party JavaScript, render a client-side copy of the cart that can drift from Shopify's real pricing, and add another monthly subscription.

This module replaces them with native theme code:

- **~5 KB gzipped JS (unminified), zero dependencies**: no jQuery, no framework, no third-party app script.
- **Server-rendered truth**: the drawer is Liquid. After each cart change, Shopify re-renders it in the **same request** (bundled Section Rendering API), so discounts, selling plans, line-item properties and inventory limits always match checkout.
- **Built-in Light & Dark themes**: editorial light and matte obsidian dark palettes included out of the box, driven by clean `--adl-*` tokens.
- **Progressive enhancement**: without JavaScript, quick add posts to `/cart/add` and the cart icon links to `/cart`.
- **Accessible by default**: native `<dialog>` modal (focus trap, `Esc`, inert background), focus returns to the trigger, labelled controls, `aria-live` status updates, `role="alert"` errors and a labelled progress bar.
- **Theme-editor native**: every label, color, preset and threshold is an OS 2.0 schema setting. The drawer opens automatically when you select its section in the editor.

## Features

| Feature | Details |
| --- | --- |
| Dual theme presets | Built-in **Light editorial** and **Dark obsidian** presets via `data-adl-theme` |
| Slide-out cart drawer | Native `<dialog>`, spring-eased motion, respects `prefers-reduced-motion` |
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
│   ├── adl-cart-drawer.css      # Light & Dark styles, themed with --adl-* custom properties
│   └── adl-cart-drawer.js       # <adl-cart-drawer> + <adl-quick-add> Web Components
├── sections/
│   ├── adl-cart-drawer.liquid   # Static drawer section with Light/Dark preset & schema settings
│   └── adl-quick-add-grid.liquid# Optional showcase grid (collection + quick add)
├── snippets/
│   ├── adl-cart-icon.liquid     # Header trigger with live count bubble
│   ├── adl-cart-line-item.liquid# One cart line: stepper, remove, discounts, properties
│   ├── adl-product-card.liquid  # Minimal product card used by the grid
│   └── adl-quick-add.liquid     # Progressive-enhancement quick-add form
├── demo/
│   ├── index.html               # Local interactive preview with Light/Dark switcher
│   ├── mock-cart.js             # Offline Cart + Section Rendering API stub for demo/
│   └── images/                  # Studio product photography (Light & Dark sets)
├── preview/
│   ├── demo-dark.gif            # Recorded Dark Obsidian walkthrough
│   ├── demo-light.gif           # Recorded Light Editorial walkthrough
│   ├── dark-storefront.png      # Dark theme storefront preview
│   ├── dark-drawer.png          # Dark theme cart drawer preview
│   ├── light-storefront.png     # Light theme storefront preview
│   └── light-drawer.png         # Light theme cart drawer preview
├── LICENSE
└── README.md
```

Every module file is namespaced `adl-`, so nothing collides with your theme's existing `cart-drawer`, `card-product` or `product-form` files.

## Installation (drop-in)

> Works with Dawn and any Online Store 2.0 theme. Duplicate your live theme first and install on the copy.

### 1. Copy the files

Copy `assets/`, `sections/` and `snippets/` into your theme, either through **Online Store → Themes → … → Edit code** or with Shopify CLI:

```bash
shopify theme pull --store your-store.myshopify.com
# copy assets/, sections/ and snippets/ into the pulled theme, then:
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

Open the theme editor. The **ADL Cart drawer** section lets you pick **Light editorial** or **Dark obsidian**, plus every label, free shipping threshold, custom colors, drawer width and corner radius.

## Theming

All visual tokens are CSS custom properties. Set `data-adl-theme="dark"` on any parent container (or choose **Dark obsidian** in the Theme Editor) to switch palettes, or override any token in your theme CSS:

```css
:root {
  --adl-color-bg: #ffffff;
  --adl-color-text: #141414;
  --adl-color-accent: #141414;          /* buttons, progress bar, count bubble */
  --adl-color-accent-contrast: #ffffff;
  --adl-color-shipping-bg: #f6f3ee;
  --adl-color-success: #15803d;
  --adl-color-error: #dc2626;
  --adl-color-overlay: rgb(10 10 12 / 0.36);
  --adl-radius: 10px;
  --adl-drawer-width: 440px;
  --adl-space: 1.5rem;
  --adl-font-size: 0.9375rem;
  --adl-duration: 360ms;
  --adl-ease: cubic-bezier(0.16, 1, 0.3, 1);
}
```

Fonts come from your theme. The module never forces a `font-family`.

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
