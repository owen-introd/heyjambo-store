# HeyJambo Shopify theme

Online Store 2.0 theme for heyjambo.com, built from the FoundersNest "Founders Uniform" theme (`founders-uniform-theme/` and `shop/founders-uniform-theme/founders-uniform-theme/`).

## What was reused from FoundersNest

- The dark layout, header, footer, cart drawer and product page structure.
- `assets/cart.js` and `assets/product.js` (drawer, quantity changes, add to cart, variant selection, media gallery). The cart now re-renders through Shopify's Section Rendering API instead of building HTML in JavaScript, so all visible text is translatable.
- The password (coming soon) layout.

## What was dropped

- Apparel features: size guide, colourway swatches, "Drop 001", Printful perks.
- The founder wall, UGC wall, ticker and upcoming drops sections.
- Legacy customer account templates: the store uses Shopify's new customer accounts.
- Hard-coded claims: the "Best Seller" badge on the first product, the fixed $75 free-shipping bar, and the "LAUNCH20" code.

## Brand and content rules built in

- Colours, fonts and radii are theme settings, set to the JAMBO tokens (black, red `#ED0925`, green `#009B36`, white; Montserrat and Inter). Buttons use the accessible red `#D40820`.
- `assets/jambo-wordmark-white.svg` and `assets/jambo-symbol.svg` are byte-identical copies of the approved logo files (SHA-256 checked against `brand/approved-logos.json` in `owen-introd/heyjambo`).
- No stock, date, review or free-shipping claims. The free-shipping bar is off until an offer is set up in Shopify.
- A product that can't be bought shows "Coming soon", never "Sold out".
- Product images carry a "concept renders" note until real product photos replace them.
- Products tagged `personalized` (the Custom Card) show name, business and title fields, saved as line item properties.

## Checks

- Shopify theme check (`@shopify/theme-check-node`, recommended config): 0 errors, 0 warnings.
- Rendered in the store as the unpublished theme "HeyJambo (from FoundersNest)". Home, collection, contact, cart, 404 and coming-soon pages were checked at desktop and mobile widths. The product page can't be previewed until the products are active.

## Deploying

Zip the folder contents (`assets config layout locales sections snippets templates`) and upload it under Online Store > Themes, or use `shopify theme push --unpublished` from this folder. Publishing the theme is a founder decision.
