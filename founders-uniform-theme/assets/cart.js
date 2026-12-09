(function () {
  'use strict';

  var FREE = 7500;
  var state = { cart: null };

  function qs(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function qsa(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function money(cents) {
    var amount = Number(cents || 0) / 100;
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  }

  function lockBody(locked) {
    document.body.classList.toggle('fu-lock-scroll', !!locked);
  }

  function toast(message, type) {
    var layer = qs('.fu-toast-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'fu-toast-layer';
      document.body.appendChild(layer);
    }

    var node = document.createElement('div');
    node.className = 'fu-toast fu-toast--' + (type || 'info');
    node.textContent = message;
    layer.appendChild(node);

    requestAnimationFrame(function () {
      node.classList.add('is-visible');
    });

    setTimeout(function () {
      node.classList.remove('is-visible');
      setTimeout(function () {
        if (node.parentNode) node.parentNode.removeChild(node);
      }, 220);
    }, 2600);
  }

  function getDrawer() {
    return qs('#cart-drawer');
  }

  function openDrawer() {
    var drawer = getDrawer();
    if (!drawer) return;
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    lockBody(true);
  }

  function closeDrawer() {
    var drawer = getDrawer();
    if (!drawer) return;
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    lockBody(false);
  }

  function toggleMobileMenu(forceOpen) {
    var nav = qs('[data-mobile-nav]');
    var toggle = qs('[data-mobile-menu-toggle]');
    if (!nav || !toggle) return;

    var nextOpen = typeof forceOpen === 'boolean' ? forceOpen : nav.hasAttribute('hidden');
    if (nextOpen) {
      nav.removeAttribute('hidden');
      nav.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
    } else {
      nav.setAttribute('hidden', 'hidden');
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  }

  function setButtonLoading(button, loading) {
    if (!button) return;
    button.classList.toggle('is-loading', !!loading);
    if (loading) {
      button.setAttribute('disabled', 'disabled');
    } else if (button.dataset.persistentDisabled !== 'true') {
      button.removeAttribute('disabled');
    }
  }

  function fetchJson(url, options) {
    return fetch(url, options).then(function (response) {
      if (!response.ok) {
        return response.json()
          .catch(function () { return {}; })
          .then(function (payload) {
            var message = payload.description || payload.message || 'Request failed';
            throw new Error(message);
          });
      }
      return response.json();
    });
  }

  function cartItemImage(item) {
    if (item.featured_image && item.featured_image.url) return item.featured_image.url;
    if (item.image) return item.image;
    return '';
  }

  function renderCartItems(cart) {
    var container = qs('#cart-items-list');
    if (!container) return;

    if (!cart || !cart.items || !cart.items.length) {
      container.innerHTML =
        '<div class="cart-drawer__empty">' +
          '<p>Your cart is empty. Go build something first. 🚀</p>' +
          '<a class="btn btn--outline btn--full" href="/collections/all">Shop the drop</a>' +
        '</div>';
      return;
    }

    container.innerHTML = cart.items.map(function (item, index) {
      var image = cartItemImage(item);
      var variant = item.variant_title && item.variant_title !== 'Default Title'
        ? '<p class="cart-line__variant">' + escapeHtml(item.variant_title) + '</p>'
        : '';

      return (
        '<article class="cart-line" data-line="' + (index + 1) + '">' +
          '<a class="cart-line__image" href="' + escapeHtml(item.url || '/cart') + '">' +
            (image
              ? '<img src="' + escapeHtml(image) + '" alt="' + escapeHtml(item.product_title || item.title) + '" loading="lazy">'
              : '<span class="cart-line__image-placeholder">FU</span>') +
          '</a>' +
          '<div class="cart-line__details">' +
            '<a class="cart-line__title" href="' + escapeHtml(item.url || '/cart') + '">' + escapeHtml(item.product_title || item.title) + '</a>' +
            variant +
            '<div class="qty-selector">' +
              '<button type="button" data-qty-decrease data-line="' + (index + 1) + '" aria-label="Decrease quantity">−</button>' +
              '<input type="number" data-qty-input data-line="' + (index + 1) + '" min="0" value="' + Number(item.quantity || 0) + '">' +
              '<button type="button" data-qty-increase data-line="' + (index + 1) + '" aria-label="Increase quantity">+</button>' +
            '</div>' +
          '</div>' +
          '<p class="cart-line__price">' + money(item.final_line_price || 0) + '</p>' +
        '</article>'
      );
    }).join('');
  }

  function renderMainCart(cart) {
    var container = qs('#main-cart-items-list');
    if (!container) return;

    if (!cart || !cart.items || !cart.items.length) {
      window.location.reload();
      return;
    }

    container.innerHTML = cart.items.map(function (item, index) {
      var image = cartItemImage(item);
      var variant = item.variant_title && item.variant_title !== 'Default Title'
        ? '<p class="cart-line__variant">' + escapeHtml(item.variant_title) + '</p>'
        : '';

      return (
        '<article class="cart-line cart-line--page" data-line="' + (index + 1) + '">' +
          '<a class="cart-line__image" href="' + escapeHtml(item.url || '/cart') + '">' +
            (image
              ? '<img src="' + escapeHtml(image) + '" alt="' + escapeHtml(item.product_title || item.title) + '" loading="lazy">'
              : '<span class="cart-line__image-placeholder">FU</span>') +
          '</a>' +
          '<div class="cart-line__details">' +
            '<a class="cart-line__title" href="' + escapeHtml(item.url || '/cart') + '">' + escapeHtml(item.product_title || item.title) + '</a>' +
            variant +
            '<div class="qty-selector">' +
              '<button type="button" data-qty-decrease data-line="' + (index + 1) + '">−</button>' +
              '<input type="number" data-qty-input data-line="' + (index + 1) + '" min="0" value="' + Number(item.quantity || 0) + '">' +
              '<button type="button" data-qty-increase data-line="' + (index + 1) + '">+</button>' +
            '</div>' +
          '</div>' +
          '<p class="cart-line__price">' + money(item.final_line_price || 0) + '</p>' +
        '</article>'
      );
    }).join('');

    qsa('[data-main-cart-subtotal]').forEach(function (node) {
      node.textContent = money(cart.total_price || 0);
    });
  }

  function updateShippingBar(total) {
    var progress = Math.min(100, Math.max(0, Math.round((Number(total || 0) / FREE) * 100)));
    var remaining = Math.max(0, FREE - Number(total || 0));
    var message = remaining === 0
      ? 'Free shipping unlocked.'
      : (money(remaining) + ' away from free shipping.');

    qsa('.shipping-progress__fill').forEach(function (fill) {
      fill.style.width = progress + '%';
    });
    qsa('.shipping-progress__text').forEach(function (text) {
      text.textContent = message;
    });
  }

  function updateCounts(cart) {
    qsa('[data-cart-count]').forEach(function (node) {
      node.textContent = String(cart && cart.item_count ? cart.item_count : 0);
    });
  }

  function updateSubtotals(cart) {
    var subtotal = money(cart && cart.total_price ? cart.total_price : 0);
    var node = qs('#cart-subtotal');
    if (node) node.textContent = subtotal;
    qsa('[data-main-cart-subtotal]').forEach(function (summary) {
      summary.textContent = subtotal;
    });
  }

  function updateCartUi(cart) {
    renderCartItems(cart);
    renderMainCart(cart);
    updateCounts(cart);
    updateSubtotals(cart);
    updateShippingBar(cart ? cart.total_price : 0);
  }

  function fetchCart() {
    return fetchJson('/cart.js').then(function (cart) {
      state.cart = cart;
      updateCartUi(cart);
      return cart;
    }).catch(function (error) {
      toast(error.message || 'Unable to load cart', 'error');
      throw error;
    });
  }

  function addToCart(variantId, qty, button) {
    var safeQty = Number(qty || 1);
    if (!variantId) {
      toast('Select a variant first', 'error');
      return Promise.resolve();
    }

    setButtonLoading(button, true);

    return fetchJson('/cart/add.js', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        id: Number(variantId),
        quantity: safeQty
      })
    })
      .then(function () {
        return fetchCart();
      })
      .then(function () {
        openDrawer();
        toast('Added to cart', 'success');
      })
      .catch(function (error) {
        toast(error.message || 'Could not add item', 'error');
      })
      .finally(function () {
        setButtonLoading(button, false);
      });
  }

  function changeQty(line, qty) {
    var safeLine = Number(line);
    var safeQty = Math.max(0, Number(qty));
    if (!safeLine || Number.isNaN(safeQty)) return Promise.resolve();

    return fetchJson('/cart/change.js', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        line: safeLine,
        quantity: safeQty
      })
    })
      .then(function () {
        return fetchCart();
      })
      .catch(function (error) {
        toast(error.message || 'Could not update quantity', 'error');
      });
  }

  document.addEventListener('click', function (event) {
    var toggle = event.target.closest('[data-cart-toggle]');
    if (toggle) {
      event.preventDefault();
      openDrawer();
      return;
    }

    var close = event.target.closest('[data-cart-close]');
    if (close) {
      event.preventDefault();
      closeDrawer();
      return;
    }

    var addButton = event.target.closest('[data-add-to-cart]');
    if (addButton) {
      event.preventDefault();
      if (addButton.hasAttribute('disabled')) return;
      addToCart(addButton.dataset.variantId || qs('#variant-id') && qs('#variant-id').value, 1, addButton);
      return;
    }

    var decrease = event.target.closest('[data-qty-decrease]');
    if (decrease) {
      event.preventDefault();
      var inputDown = qs('[data-qty-input][data-line="' + decrease.dataset.line + '"]');
      var nextDown = Math.max(0, Number(inputDown && inputDown.value || 0) - 1);
      changeQty(decrease.dataset.line, nextDown);
      return;
    }

    var increase = event.target.closest('[data-qty-increase]');
    if (increase) {
      event.preventDefault();
      var inputUp = qs('[data-qty-input][data-line="' + increase.dataset.line + '"]');
      var nextUp = Number(inputUp && inputUp.value || 0) + 1;
      changeQty(increase.dataset.line, nextUp);
      return;
    }

    var mobileToggle = event.target.closest('[data-mobile-menu-toggle]');
    if (mobileToggle) {
      event.preventDefault();
      toggleMobileMenu();
      return;
    }
  });

  document.addEventListener('change', function (event) {
    var qtyInput = event.target.closest('[data-qty-input]');
    if (!qtyInput) return;
    changeQty(qtyInput.dataset.line, qtyInput.value);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      closeDrawer();
      toggleMobileMenu(false);
    }
  });

  document.addEventListener('DOMContentLoaded', function () {
    fetchCart().catch(function () {});

    qsa('[data-mobile-nav] a').forEach(function (link) {
      link.addEventListener('click', function () {
        toggleMobileMenu(false);
      });
    });
  });

  window.FU = {
    addToCart: addToCart,
    openCart: openDrawer,
    money: money
  };
}());
