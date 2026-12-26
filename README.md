<div align="center">

<img src="demo/assets/logo.png" alt="AsadDevLabs Logo" width="60" height="60" />

# Shopify OS 2.0 Ajax Cart Drawer + Quick-Add

**A zero-dependency, drop-in cart drawer and quick-add module for any Shopify Online Store 2.0 theme — styled with Google Material Design 3 tonal tokens and AsadDevLabs' Swiss-Bauhaus Obsidian & Sandstone (Dark) + Warm Alabaster (Light) themes.**

Built and maintained by **[AsadDevLabs](https://www.asaddevlabs.site/)** · MIT License

![Liquid](https://img.shields.io/badge/Liquid-OS%202.0-0E0E0E?logo=shopify&logoColor=95BF47)
![Vanilla JS](https://img.shields.io/badge/JS-ES2022%20Web%20Components-7E4D2D)
![Design System](https://img.shields.io/badge/Design-Google_Material_3-DE9763)
![Bundle](https://img.shields.io/badge/JS%20size-~5%20KB%20gzipped-141413)
![License](https://img.shields.io/badge/license-MIT-141413)

**[Live Interactive Demo →](https://asadlawliet-ops.github.io/AsadDevLabs-Shopify-OS-2.0/)** · **[AsadDevLabs](https://www.asaddevlabs.site/)**

</div>

<br/>

### Live Interaction Preview — Dark Obsidian & Sandstone (Material 3)

![Dark Obsidian and Sandstone Ajax Cart Drawer walkthrough](preview/demo-dark.gif)

### Live Interaction Preview — Warm Alabaster Light (Material 3)

![Warm Alabaster Light Ajax Cart Drawer walkthrough](preview/demo-light.gif)

> **Try it live or locally without a Shopify store:** open the **[Live Interactive Demo](https://asadlawliet-ops.github.io/AsadDevLabs-Shopify-OS-2.0/)** or clone the repo and open [`demo/index.html`](demo/index.html) in any browser. It runs the real module JS & CSS with an M3 Single-Select Segmented Light/Dark switcher and live Bundled Section Rendering API trace against a lightweight offline Cart API stub.

---

## Dual-Theme Visual Gallery

Switch between **Dark obsidian & sandstone** (`#0E0E0E` / `#DE9763`) and **Light warm alabaster** (`#F7F3EA` / `#7E4D2D`) directly from the Shopify Theme Editor (`Theme preset` setting) or customize every token via `--md-sys-color-*` and `--adl-*` CSS custom properties.

| Dark Obsidian & Sandstone — Storefront Grid | Dark Obsidian & Sandstone — M3 Cart Sheet |
| :---: | :---: |
| ![Dark Obsidian Storefront Grid](preview/dark-storefront.png) | ![Dark Obsidian Ajax Cart Drawer](preview/dark-drawer.png) |

| Warm Alabaster Light — Storefront Grid | Warm Alabaster Light — M3 Cart Sheet |
| :---: | :---: |
| ![Warm Alabaster Storefront Grid](preview/light-storefront.png) | ![Warm Alabaster Ajax Cart Drawer](preview/light-drawer.png) |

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
│   ├── index.html               # Material 3 + Swiss-Bauhaus demo with live API trace
│   ├── mock-cart.js             # Offline Cart + Section Rendering API stub for demo/
│   ├── assets/logo.png          # AsadDevLabs monogram mark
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
/* Dark Obsidian & Sandstone (Material Design 3 Tonal Tokens) */
[data-adl-theme='dark'] {
  --md-sys-color-background: #0e0e0e;
  --md-sys-color-surface: #141413;
  --md-sys-color-primary: #de9763;
  --md-sys-color-on-primary: #1a0f07;
  --md-sys-color-primary-container: #7e4d2d;
  --adl-color-bg: var(--md-sys-color-surface);
  --adl-color-text: #fffbf0;
  --adl-color-accent: var(--md-sys-color-primary);
  --adl-color-accent-contrast: var(--md-sys-color-on-primary);
  --adl-color-success: #86d49b;
  --adl-radius: 16px;
  --adl-drawer-width: 440px;
  --adl-duration: 340ms;
  --adl-ease: cubic-bezier(0.2, 0, 0, 1);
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
