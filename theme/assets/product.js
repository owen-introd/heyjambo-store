/*
 * HeyJambo product page: variant selection, media gallery, add to cart.
 * Repurposed from the FoundersNest product.js (size guide and colourway swatches removed).
 * Without JavaScript the product form still posts to /cart/add.
 */
(function () {
  'use strict';

  function qs(selector, scope) { return (scope || document).querySelector(selector); }
  function qsa(selector, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(selector)); }

  function money(cents) {
    if (window.HJ && typeof window.HJ.money === 'function') return window.HJ.money(cents);
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(cents || 0) / 100);
  }

  function showMedia(root, mediaId) {
    if (!mediaId) return;
    qsa('[data-media-id]', root).forEach(function (node) {
      node.hidden = String(node.dataset.mediaId) !== String(mediaId);
    });
    qsa('[data-media-thumb]', root).forEach(function (node) {
      node.setAttribute('aria-pressed', String(node.dataset.mediaThumb) === String(mediaId) ? 'true' : 'false');
    });
  }

  function initProduct(root) {
    var jsonNode = qs('[data-product-json]', root);
    var product = null;
    try { product = JSON.parse(jsonNode ? jsonNode.textContent : 'null'); } catch (error) { product = null; }

    var form = qs('.product-form', root);
    var input = qs('[data-variant-input]', root);
    var button = qs('[data-add-button]', root);
    var label = qs('[data-add-label]', root);
    var price = qs('[data-price]', root);
    var compare = qs('[data-compare-price]', root);
    var strings = (window.HJ && window.HJ.strings) || {};

    function currentVariant() {
      if (!product) return null;
      var selects = qsa('[data-option-index]', root);
      if (!selects.length) {
        return product.variants.find(function (variant) { return String(variant.id) === String(input && input.value); }) || product.variants[0];
      }
      var chosen = selects.map(function (select) { return select.value; });
      return product.variants.find(function (variant) {
        return variant.options.every(function (value, index) { return value === chosen[index]; });
      }) || null;
    }

    function sync() {
      var variant = currentVariant();
      if (!button) return;

      if (!variant) {
        button.disabled = true;
        button.dataset.unavailable = 'true';
        if (label) label.textContent = strings.unavailable || 'Unavailable';
        return;
      }

      if (input) input.value = variant.id;
      if (price) price.textContent = money(variant.price);
      if (compare) {
        var onSale = variant.compare_at_price && Number(variant.compare_at_price) > Number(variant.price);
        compare.hidden = !onSale;
        compare.textContent = onSale ? money(variant.compare_at_price) : '';
      }

      button.dataset.unavailable = variant.available ? 'false' : 'true';
      button.disabled = !variant.available;
      if (label) label.textContent = variant.available ? (strings.addToCart || 'Add to cart') : (button.dataset.unavailableLabel || 'Coming soon');

      if (variant.featured_media) showMedia(root, variant.featured_media.id);

      if (qsa('[data-option-index]', root).length) {
        var url = new URL(window.location.href);
        url.searchParams.set('variant', variant.id);
        window.history.replaceState({}, '', url.toString());
      }
    }

    qsa('[data-option-index]', root).forEach(function (select) {
      select.addEventListener('change', sync);
    });

    qsa('[data-media-thumb]', root).forEach(function (thumb) {
      thumb.addEventListener('click', function () { showMedia(root, thumb.dataset.mediaThumb); });
    });

    if (form && window.HJ && window.HJ.cart) {
      form.addEventListener('submit', function (event) {
        var variant = currentVariant();
        if (!variant || !variant.available) { event.preventDefault(); return; }
        event.preventDefault();
        var properties = {};
        new FormData(form).forEach(function (value, key) {
          var match = /^properties\[(.+)\]$/.exec(key);
          if (match && String(value).trim() !== '') properties[match[1]] = String(value).trim();
        });
        window.HJ.cart.add(variant.id, 1, properties, button);
      });
    }

    if (button && button.disabled) button.dataset.unavailable = 'true';
  }

  document.addEventListener('DOMContentLoaded', function () {
    qsa('[data-product-root]').forEach(initProduct);
  });
}());
