/*
 * HeyJambo cart: drawer, quantity changes, add to cart, mobile menu.
 * Repurposed from the FoundersNest "Founders Uniform" cart.js. Markup now comes from
 * Liquid through the Section Rendering API instead of HTML strings built in JavaScript,
 * so every visible string is translatable and editable in the theme.
 */
(function () {
  'use strict';

  var HJ = window.HJ || (window.HJ = {});
  var routes = HJ.routes || { cart: '/cart', cartAdd: '/cart/add', cartChange: '/cart/change' };
  var strings = HJ.strings || {};
  var lastFocus = null;

  function qs(selector, scope) { return (scope || document).querySelector(selector); }
  function qsa(selector, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(selector)); }

  function money(cents) {
    return new Intl.NumberFormat(document.documentElement.lang || 'en-US', {
      style: 'currency',
      currency: HJ.currency || 'USD'
    }).format(Number(cents || 0) / 100);
  }

  function announce(message, type) {
    var toast = qs('[data-toast]');
    if (!toast || !message) return;
    toast.textContent = message;
    toast.className = 'hj-toast is-visible' + (type === 'error' ? ' hj-toast--error' : '');
    clearTimeout(announce.timer);
    announce.timer = setTimeout(function () { toast.className = 'hj-toast'; }, 3200);
  }

  /* ---------- drawer ---------- */

  function drawer() { return qs('[data-cart-drawer]'); }

  function focusable(scope) {
    return qsa('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', scope)
      .filter(function (node) { return node.offsetWidth > 0 || node.offsetHeight > 0; });
  }

  function openDrawer() {
    var node = drawer();
    if (!node || document.body.classList.contains('template-cart')) return false;
    lastFocus = document.activeElement;
    node.hidden = false;
    requestAnimationFrame(function () { node.classList.add('is-open'); });
    document.body.classList.add('hj-lock-scroll');
    var panel = qs('.cart-drawer__panel', node);
    if (panel) panel.focus();
    return true;
  }

  function closeDrawer() {
    var node = drawer();
    if (!node || node.hidden) return;
    node.classList.remove('is-open');
    document.body.classList.remove('hj-lock-scroll');
    setTimeout(function () { node.hidden = true; }, 250);
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  function trapFocus(event) {
    var node = drawer();
    if (!node || node.hidden || event.key !== 'Tab') return;
    var items = focusable(qs('.cart-drawer__panel', node));
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }

  /* ---------- section rendering ---------- */

  function sectionIds() {
    var ids = [];
    if (drawer()) ids.push('cart-drawer');
    var main = qs('[data-main-cart]');
    if (main && main.dataset.sectionId) ids.push(main.dataset.sectionId);
    return ids;
  }

  function applySections(sections) {
    if (!sections) return;
    Object.keys(sections).forEach(function (id) {
      var html = sections[id];
      if (!html) return;
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var selector = id === 'cart-drawer' ? '[data-cart-drawer-content]' : '[data-main-cart]';
      var fresh = qs(selector, doc);
      var current = qs(selector);
      if (fresh && current) current.innerHTML = fresh.innerHTML;
    });
  }

  function updateCount(count) {
    qsa('[data-cart-count]').forEach(function (node) { node.textContent = String(count); });
  }

  function post(url, body) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body)
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        if (!response.ok) throw new Error(data.description || data.message || strings.error);
        return data;
      });
    });
  }

  function refreshCount() {
    return fetch(routes.cart + '.js', { headers: { Accept: 'application/json' } })
      .then(function (response) { return response.json(); })
      .then(function (cart) { updateCount(cart.item_count); return cart; });
  }

  function setLoading(button, loading) {
    if (!button) return;
    button.classList.toggle('is-loading', !!loading);
    button.setAttribute('aria-busy', loading ? 'true' : 'false');
    if (loading) button.disabled = true;
    else if (button.dataset.unavailable !== 'true') button.disabled = false;
  }

  function addToCart(variantId, quantity, properties, button) {
    if (!variantId) return Promise.resolve();
    var item = { id: Number(variantId), quantity: Number(quantity || 1) };
    if (properties && Object.keys(properties).length) item.properties = properties;
    setLoading(button, true);
    return post(routes.cartAdd + '.js', { items: [item], sections: sectionIds().join(','), sections_url: window.location.pathname })
      .then(function (data) {
        applySections(data.sections);
        return refreshCount();
      })
      .then(function () {
        announce(strings.added);
        openDrawer();
      })
      .catch(function (error) { announce(error.message || strings.error, 'error'); })
      .then(function () { setLoading(button, false); });
  }

  function changeLine(line, quantity) {
    var safeLine = Number(line);
    var safeQty = Math.max(0, Math.floor(Number(quantity)));
    if (!safeLine || isNaN(safeQty)) return Promise.resolve();
    return post(routes.cartChange + '.js', { line: safeLine, quantity: safeQty, sections: sectionIds().join(','), sections_url: window.location.pathname })
      .then(function (cart) {
        applySections(cart.sections);
        updateCount(cart.item_count);
        var panel = qs('[data-cart-drawer]:not([hidden]) .cart-drawer__panel');
        if (panel) panel.focus();
      })
      .catch(function (error) { announce(error.message || strings.error, 'error'); });
  }

  /* ---------- mobile menu ---------- */

  function toggleMenu(forceOpen) {
    var nav = qs('[data-mobile-nav]');
    var toggle = qs('[data-mobile-menu-toggle]');
    if (!nav || !toggle) return;
    var open = typeof forceOpen === 'boolean' ? forceOpen : nav.hidden;
    nav.hidden = !open;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('hj-menu-open', open);
  }

  /* ---------- events ---------- */

  document.addEventListener('click', function (event) {
    var target = event.target;

    if (target.closest('[data-cart-toggle]')) {
      if (openDrawer()) event.preventDefault();
      return;
    }
    if (target.closest('[data-cart-close]')) {
      event.preventDefault();
      closeDrawer();
      return;
    }
    var step = target.closest('[data-qty-change]');
    if (step) {
      event.preventDefault();
      var input = step.parentNode.querySelector('[data-qty-input]');
      var next = Number(input ? input.value : 0) + Number(step.dataset.qtyChange);
      changeLine(step.dataset.line, Math.max(0, next));
      return;
    }
    var remove = target.closest('[data-qty-remove]');
    if (remove) {
      event.preventDefault();
      changeLine(remove.dataset.line, 0);
      return;
    }
    if (target.closest('[data-mobile-menu-toggle]')) {
      event.preventDefault();
      toggleMenu();
    }
  });

  document.addEventListener('change', function (event) {
    var input = event.target.closest('[data-qty-input]');
    if (input) changeLine(input.dataset.line, input.value);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      closeDrawer();
      toggleMenu(false);
    }
    trapFocus(event);
  });

  HJ.cart = { add: addToCart, open: openDrawer, close: closeDrawer };
  HJ.money = money;
  HJ.announce = announce;
}());
