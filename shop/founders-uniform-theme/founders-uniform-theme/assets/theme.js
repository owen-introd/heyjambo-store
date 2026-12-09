/* ═══════════════════════════════════════════════
   FOUNDERS UNIFORM® — THEME JS
   ═══════════════════════════════════════════════ */

window.FU = (function () {

  /* ── CART STATE ── */
  let cart = { items: [], total: 0 };

  /* ── TOAST ── */
  function showToast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2400);
  }

  /* ── CART DRAWER ── */
  function openCart() {
    const drawer = document.getElementById('cart-drawer');
    if (drawer) { drawer.classList.add('open'); document.body.style.overflow = 'hidden'; }
    renderCart();
  }

  function closeCart() {
    const drawer = document.getElementById('cart-drawer');
    if (drawer) { drawer.classList.remove('open'); document.body.style.overflow = ''; }
  }

  function renderCart() {
    const body = document.getElementById('cart-drawer-body');
    const footer = document.getElementById('cart-drawer-footer');
    if (!body || !footer) return;

    if (!cart.items.length) {
      body.innerHTML = `<div class="cart-empty">
        <div class="cart-empty__icon">🚀</div>
        <div class="cart-empty__text">Your cart is empty.<br>Go build something first.</div>
        <button class="btn btn--primary" onclick="FU.closeCart()">Continue Shopping</button>
      </div>`;
      footer.innerHTML = '';
      return;
    }

    body.innerHTML = cart.items.map((item, i) => `
      <div class="cart-item">
        <div class="cart-item__img" style="background:var(--cream);display:flex;align-items:center;justify-content:center;font-size:28px">${item.emoji || '👕'}</div>
        <div class="cart-item__info">
          <div class="cart-item__title">${item.title}</div>
          <div class="cart-item__variant">${item.variant || ''}</div>
          <div class="cart-item__qty-row">
            <button class="qty-btn" onclick="FU.updateQty(${i}, -1)">−</button>
            <span class="qty-display">${item.qty}</span>
            <button class="qty-btn" onclick="FU.updateQty(${i}, 1)">+</button>
            <button class="cart-item__remove" onclick="FU.removeItem(${i})">Remove</button>
          </div>
        </div>
        <div class="cart-item__price">$${(item.price * item.qty)}</div>
      </div>
    `).join('');

    const subtotal = cart.items.reduce((sum, i) => sum + i.price * i.qty, 0);
    footer.innerHTML = `
      <div class="cart-subtotal">
        <span class="cart-subtotal__label">Subtotal</span>
        <span class="cart-subtotal__amount">$${subtotal}</span>
      </div>
      <button class="cart-drawer__checkout" onclick="FU.checkout()">Checkout →</button>
      <button class="cart-drawer__continue" onclick="FU.closeCart()">Continue Shopping</button>
      <p style="font-family:var(--fc);font-size:9px;color:var(--muted);text-align:center;margin-top:12px;letter-spacing:.08em">🔒 Secure checkout · Printful fulfillment · Ships 3–5 days</p>
    `;
  }

  function addToCart(item) {
    const existing = cart.items.find(i => i.title === item.title && i.variant === item.variant);
    if (existing) { existing.qty++; }
    else { cart.items.push({ ...item, qty: 1 }); }
    updateCartCount();
    renderCart();
    showToast(`✓ ${item.title} added — $${item.price}`);
    openCart();
  }

  function updateQty(idx, delta) {
    cart.items[idx].qty += delta;
    if (cart.items[idx].qty <= 0) cart.items.splice(idx, 1);
    updateCartCount();
    renderCart();
  }

  function removeItem(idx) {
    cart.items.splice(idx, 1);
    updateCartCount();
    renderCart();
  }

  function updateCartCount() {
    const total = cart.items.reduce((sum, i) => sum + i.qty, 0);
    document.querySelectorAll('.cart-count').forEach(el => el.textContent = total);
  }

  function checkout() {
    window.location.href = '/checkout';
  }

  /* ── MOBILE NAV ── */
  function openMobileNav() {
    const nav = document.getElementById('mobile-nav');
    if (nav) { nav.classList.add('open'); document.body.style.overflow = 'hidden'; }
  }

  function closeMobileNav() {
    const nav = document.getElementById('mobile-nav');
    if (nav) { nav.classList.remove('open'); document.body.style.overflow = ''; }
  }

  /* ── ANNOUNCEMENT BAR DISMISS ── */
  function dismissAnn() {
    const bar = document.querySelector('.ann-bar');
    if (bar) { bar.style.display = 'none'; document.documentElement.style.setProperty('--ann-h', '0px'); }
  }

  /* ── SCROLL REVEAL ── */
  function initReveal() {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
  }

  /* ── ACCORDIONS ── */
  function initAccordions() {
    document.querySelectorAll('.accordion-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const content = btn.nextElementSibling;
        const isOpen = btn.classList.contains('open');
        // Close all
        document.querySelectorAll('.accordion-btn').forEach(b => {
          b.classList.remove('open');
          b.nextElementSibling.classList.remove('open');
        });
        if (!isOpen) { btn.classList.add('open'); content.classList.add('open'); }
      });
    });
  }

  /* ── PRODUCT PAGE THUMBNAILS ── */
  function selectThumb(thumb, imgUrl) {
    document.querySelectorAll('.product-media__thumb').forEach(t => t.classList.remove('active'));
    thumb.classList.add('active');
    const main = document.querySelector('.product-media__main');
    if (main) main.src = imgUrl;
  }

  /* ── OPTION SELECTORS ── */
  function selectOption(btn, group) {
    document.querySelectorAll(`[data-option-group="${group}"]`).forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    updateProductPrice();
  }

  function updateProductPrice() {
    // Shopify handles this via variant selection — hook in here if needed
  }

  /* ── SIZE GUIDE MODAL ── */
  function openSizeGuide() {
    showToast('Size Guide — coming soon');
  }

  /* ── WAITLIST ── */
  function submitWaitlist(e) {
    e.preventDefault();
    const btn = e.target.querySelector('.waitlist__submit');
    if (!btn) return;
    btn.textContent = "You're In! 🎉";
    btn.style.background = '#22c55e';
    setTimeout(() => {
      btn.textContent = "I'm In 🚀";
      btn.style.background = '';
      e.target.reset();
    }, 3000);
  }

  /* ── INIT ── */
  function init() {
    initReveal();
    initAccordions();

    // Waitlist forms
    document.querySelectorAll('.waitlist__form').forEach(f => {
      f.addEventListener('submit', submitWaitlist);
    });

    // Keyboard: close drawer on Escape
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { closeCart(); closeMobileNav(); }
    });

    // Colorway switcher on product page
    document.querySelectorAll('[data-option-group]').forEach(btn => {
      btn.addEventListener('click', () => selectOption(btn, btn.dataset.optionGroup));
    });
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    openCart, closeCart, addToCart, updateQty, removeItem, checkout,
    openMobileNav, closeMobileNav, dismissAnn, selectThumb, selectOption,
    openSizeGuide, showToast
  };

})();
