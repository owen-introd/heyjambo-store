(function () {
  'use strict';

  function qs(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function qsa(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  function safeParse(raw) {
    try {
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  }

  function money(cents) {
    if (window.FU && typeof window.FU.money === 'function') {
      return window.FU.money(cents);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(cents || 0) / 100);
  }

  function activateMedia(root, mediaId) {
    qsa('[data-media-id]', root).forEach(function (node) {
      node.classList.toggle('is-active', String(node.dataset.mediaId) === String(mediaId));
    });
    qsa('[data-media-thumb]', root).forEach(function (node) {
      node.classList.toggle('is-active', String(node.dataset.mediaThumb) === String(mediaId));
    });
  }

  function syncUi(root, picker, selectedOptions, productData) {
    var variant = productData.variants.find(function (item) {
      return item.options.every(function (value, index) {
        return value === selectedOptions[index];
      });
    });

    var selectedLabel = qs('[data-selected-option]', picker);
    var variantInput = qs('#variant-id', root);
    var addButton = qs('[data-add-to-cart]', root);
    var addLabel = qs('[data-add-to-cart-text]', root);
    var addPrice = qs('[data-add-to-cart-price]', root);
    var regularPrice = qs('[data-regular-price]', root);
    var comparePrice = qs('[data-compare-price]', root);

    qsa('[data-option-value]', picker).forEach(function (button) {
      button.classList.toggle('is-active', selectedOptions[Number(button.dataset.optionIndex)] === button.dataset.optionValue);
    });

    qsa('[data-option-select]', picker).forEach(function (select) {
      select.value = selectedOptions[Number(select.dataset.optionIndex)] || '';
    });

    if (variant) {
      if (variantInput) variantInput.value = variant.id;
      if (selectedLabel) selectedLabel.textContent = variant.options.join(' / ');
      if (regularPrice) regularPrice.textContent = money(variant.price);
      if (addPrice) addPrice.textContent = money(variant.price);

      if (comparePrice) {
        if (variant.compare_at_price && Number(variant.compare_at_price) > Number(variant.price)) {
          comparePrice.textContent = money(variant.compare_at_price);
          comparePrice.classList.remove('is-hidden');
        } else {
          comparePrice.textContent = '';
          comparePrice.classList.add('is-hidden');
        }
      }

      if (addButton) {
        addButton.dataset.variantId = variant.id;
        addButton.dataset.persistentDisabled = variant.available ? 'false' : 'true';
        if (variant.available) {
          addButton.removeAttribute('disabled');
          if (addLabel) addLabel.textContent = 'Add to cart';
        } else {
          addButton.setAttribute('disabled', 'disabled');
          if (addLabel) addLabel.textContent = 'Sold out';
        }
      }

      if (variant.featured_media && variant.featured_media.id) {
        activateMedia(root, variant.featured_media.id);
      } else if (variant.featured_image && variant.featured_image.id) {
        activateMedia(root, variant.featured_image.id);
      }

      var url = new URL(window.location.href);
      url.searchParams.set('variant', variant.id);
      window.history.replaceState({}, '', url.toString());
    } else {
      if (selectedLabel) selectedLabel.textContent = selectedOptions.filter(Boolean).join(' / ');
      if (addPrice) addPrice.textContent = '';
      if (addButton) {
        addButton.dataset.variantId = '';
        addButton.dataset.persistentDisabled = 'true';
        addButton.setAttribute('disabled', 'disabled');
      }
      if (addLabel) addLabel.textContent = 'Unavailable';
    }
  }

  function initVariantPicker(picker) {
    var productData = safeParse(picker.dataset.product);
    if (!productData || !productData.variants || !productData.variants.length) return;

    var root = picker.closest('[data-product-root]') || document;
    var urlVariantId = new URL(window.location.href).searchParams.get('variant');
    var activeVariant = productData.variants.find(function (variant) {
      return String(variant.id) === String(urlVariantId);
    }) || productData.variants.find(function (variant) {
      return variant.available;
    }) || productData.variants[0];

    var selectedOptions = activeVariant.options.slice();

    picker.addEventListener('click', function (event) {
      var button = event.target.closest('[data-option-value]');
      if (!button) return;
      event.preventDefault();
      selectedOptions[Number(button.dataset.optionIndex)] = button.dataset.optionValue;
      syncUi(root, picker, selectedOptions, productData);
    });

    picker.addEventListener('change', function (event) {
      var select = event.target.closest('[data-option-select]');
      if (!select) return;
      selectedOptions[Number(select.dataset.optionIndex)] = select.value;
      syncUi(root, picker, selectedOptions, productData);
    });

    syncUi(root, picker, selectedOptions, productData);
  }

  function initMediaGallery(root) {
    qsa('[data-media-thumb]', root).forEach(function (thumb) {
      thumb.addEventListener('click', function () {
        activateMedia(root, thumb.dataset.mediaThumb);
      });
    });
  }

  function initSizeGuide() {
    var modal = qs('#size-guide-modal');
    if (!modal) return;

    function openModal() {
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('fu-lock-scroll');
    }

    function closeModal() {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('fu-lock-scroll');
    }

    qsa('[data-size-guide]').forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        openModal();
      });
    });

    qsa('[data-size-guide-close]', modal).forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        closeModal();
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeModal();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    qsa('[data-variant-picker]').forEach(initVariantPicker);
    qsa('[data-product-root]').forEach(initMediaGallery);
    initSizeGuide();
  });
}());
