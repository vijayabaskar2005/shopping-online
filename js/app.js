import { auth, db } from './firebase-config.js';
import { requireAuth, ADMIN_EMAIL } from './auth.js';
import { processPayment, getPaymentMethods } from './payment.js';
import {
  collection, getDocs, query, where, orderBy, limit,
  startAfter, addDoc, serverTimestamp, doc, updateDoc, increment
} from "https://www.gstatic.com/firebasejs/10.4.0/firebase-firestore.js";
import { signOut } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-auth.js";

// ─── State ────────────────────────────────────────────────────────────────────
let cart = JSON.parse(localStorage.getItem('sh_cart')) || {};
let wishlist = JSON.parse(localStorage.getItem('sh_wishlist')) || {};
let allProducts = [];
let lastDoc = null;
let currentFilter = 'all';
let currentSearch = '';
let currentUser = null;
let currentSort = 'newest';
const PAGE_SIZE = 8;

// ─── Toast ────────────────────────────────────────────────────────────────────
function toast(msg, type = 'success') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast toast-' + type + ' toast-show';
  setTimeout(() => el.classList.remove('toast-show'), 2800);
}

// ─── Boot ─────────────────────────────────────────────────────────────────────
requireAuth(async (user) => {
  currentUser = user;
  document.getElementById('user-name').textContent = user.displayName || user.email.split('@')[0];
  buildPaymentOptions();
  await loadProducts(true);
  renderCart();
  bindEvents();
  loadHistory();
});

// ─── Product Loading ──────────────────────────────────────────────────────────
async function loadProducts(reset = false) {
  if (reset) { lastDoc = null; allProducts = []; }

  const loadBtn = document.getElementById('btn-load-more');
  loadBtn.textContent = 'Loading…';

  let q = query(
    collection(db, "inventory"),
    where("status", "==", "active"),
    orderBy("createdAt", "desc"),
    limit(PAGE_SIZE)
  );
  if (lastDoc) q = query(
    collection(db, "inventory"),
    where("status", "==", "active"),
    orderBy("createdAt", "desc"),
    startAfter(lastDoc),
    limit(PAGE_SIZE)
  );

  const snap = await getDocs(q);
  loadBtn.textContent = 'Load More';

  if (snap.empty && reset) {
    document.getElementById('product-grid').innerHTML =
      '<p class="empty-state">No products available yet. Check back soon!</p>';
    loadBtn.style.display = 'none';
    return;
  }
  if (!snap.empty) lastDoc = snap.docs[snap.docs.length - 1];

  snap.forEach(d => allProducts.push({ id: d.id, ...d.data() }));
  applyFilterAndSearch();

  loadBtn.style.display = snap.docs.length < PAGE_SIZE ? 'none' : 'inline-block';
}

function applyFilterAndSearch() {
  let products = [...allProducts];

  if (currentSearch) {
    const q = currentSearch.toLowerCase();
    products = products.filter(p =>
      p.title?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q)
    );
  }

  if (currentFilter !== 'all') {
    products = products.filter(p => p.category === currentFilter);
  }

  // Sort
  if (currentSort === 'price-asc') products.sort((a, b) => a.price - b.price);
  else if (currentSort === 'price-desc') products.sort((a, b) => b.price - a.price);
  else if (currentSort === 'name') products.sort((a, b) => a.title?.localeCompare(b.title));

  updateResultCount(products.length);
  renderProducts(products);
}

function updateResultCount(count) {
  const el = document.getElementById('result-count');
  if (el) el.textContent = count + ' product' + (count !== 1 ? 's' : '');
}

function renderProducts(products) {
  const grid = document.getElementById('product-grid');
  if (!products.length) {
    grid.innerHTML = '<p class="empty-state">No products found. Try a different search or filter.</p>';
    return;
  }
  grid.innerHTML = products.map(p => {
    const inCart = cart[p.id] ? cart[p.id].qty : 0;
    const inWish = !!wishlist[p.id];
    return `
      <div class="product-card" data-id="${p.id}">
        <div class="product-img-wrap">
          <img src="${p.imageUrl || 'https://placehold.co/300x300/f5f0eb/b08968?text=Perfume'}"
               alt="${p.title}" loading="lazy"
               onerror="this.src='https://placehold.co/300x300/f5f0eb/b08968?text=Perfume'">
          ${p.quantity > 0 && p.quantity <= 5 ? '<span class="badge-low">Low Stock</span>' : ''}
          ${p.quantity === 0 ? '<span class="badge-out">Out of Stock</span>' : ''}
          <button class="wish-btn ${inWish ? 'wished' : ''}" onclick="toggleWish('${p.id}')" title="${inWish ? 'Remove from wishlist' : 'Add to wishlist'}">
            ${inWish ? '♥' : '♡'}
          </button>
        </div>
        <div class="product-info">
          <div class="product-category">${p.category || 'Perfume'}</div>
          <h3 class="product-title">${p.title}</h3>
          ${p.description ? `<p class="product-desc">${p.description.slice(0, 70)}${p.description.length > 70 ? '…' : ''}</p>` : ''}
          <div class="product-price">₹${parseFloat(p.price).toLocaleString('en-IN')}</div>
          ${inCart > 0
            ? `<div class="qty-control">
                <button class="qty-btn" onclick="changeQty('${p.id}', -1)">−</button>
                <span class="qty-val">${inCart}</span>
                <button class="qty-btn" onclick="changeQty('${p.id}', 1)">+</button>
               </div>`
            : `<button class="btn-add" onclick="addToCart('${p.id}')"
                ${p.quantity === 0 ? 'disabled' : ''}>Add to Cart</button>`
          }
        </div>
      </div>`;
  }).join('');
}

// ─── Cart ─────────────────────────────────────────────────────────────────────
window.addToCart = function (id) {
  const p = allProducts.find(x => x.id === id);
  if (!p || p.quantity === 0) return;
  if (cart[id]) { cart[id].qty += 1; }
  else { cart[id] = { id, title: p.title, price: p.price, qty: 1, imageUrl: p.imageUrl }; }
  saveCart();
  applyFilterAndSearch();
  renderCart();
  toast(`${p.title} added to cart`);
};

window.changeQty = function (id, delta) {
  if (!cart[id]) return;
  const p = allProducts.find(x => x.id === id);
  const maxQty = p ? p.quantity : 999;
  cart[id].qty += delta;
  if (cart[id].qty <= 0) { delete cart[id]; toast('Removed from cart', 'info'); }
  else if (cart[id].qty > maxQty) { cart[id].qty = maxQty; toast('Max stock reached', 'error'); }
  saveCart();
  applyFilterAndSearch();
  renderCart();
};

function saveCart() {
  localStorage.setItem('sh_cart', JSON.stringify(cart));
}

function renderCart() {
  const items = Object.values(cart);
  const sidebar = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');
  const badge = document.getElementById('cart-badge');
  const totalCount = items.reduce((s, i) => s + i.qty, 0);

  badge.textContent = totalCount;
  badge.style.display = totalCount ? 'flex' : 'none';

  if (!items.length) {
    sidebar.innerHTML = '<p class="empty-cart">Your cart is empty.</p>';
    totalEl.textContent = '₹0.00';
    return;
  }

  let total = 0;
  sidebar.innerHTML = items.map(item => {
    const sub = item.price * item.qty;
    total += sub;
    return `
      <div class="cart-row">
        <div class="cart-item-info">
          <img src="${item.imageUrl || 'https://placehold.co/50x50/f5f0eb/b08968?text=P'}"
               onerror="this.src='https://placehold.co/50x50/f5f0eb/b08968?text=P'">
          <div>
            <div class="cart-item-name">${item.title}</div>
            <div class="cart-item-price">₹${parseFloat(item.price).toLocaleString('en-IN')} × ${item.qty}</div>
          </div>
        </div>
        <div class="cart-item-sub">₹${sub.toLocaleString('en-IN', {minimumFractionDigits:2})}</div>
      </div>`;
  }).join('');
  totalEl.textContent = '₹' + total.toLocaleString('en-IN', {minimumFractionDigits:2});
}

// ─── Wishlist ─────────────────────────────────────────────────────────────────
window.toggleWish = function (id) {
  const p = allProducts.find(x => x.id === id);
  if (!p) return;
  if (wishlist[id]) { delete wishlist[id]; toast('Removed from wishlist', 'info'); }
  else { wishlist[id] = { id, title: p.title, price: p.price, imageUrl: p.imageUrl }; toast('Added to wishlist ♥'); }
  localStorage.setItem('sh_wishlist', JSON.stringify(wishlist));
  applyFilterAndSearch();
  renderWishlist();
};

function renderWishlist() {
  const items = Object.values(wishlist);
  const el = document.getElementById('wishlist-items');
  const badge = document.getElementById('wish-badge');
  badge.textContent = items.length;
  badge.style.display = items.length ? 'flex' : 'none';

  if (!items.length) {
    el.innerHTML = '<p class="empty-cart">Your wishlist is empty.</p>'; return;
  }
  el.innerHTML = items.map(item => `
    <div class="cart-row">
      <div class="cart-item-info">
        <img src="${item.imageUrl || 'https://placehold.co/50x50/f5f0eb/b08968?text=P'}"
             onerror="this.src='https://placehold.co/50x50/f5f0eb/b08968?text=P'">
        <div>
          <div class="cart-item-name">${item.title}</div>
          <div class="cart-item-price">₹${parseFloat(item.price).toLocaleString('en-IN')}</div>
        </div>
      </div>
      <button class="btn-sm btn-danger" style="font-size:.75rem;" onclick="toggleWish('${item.id}')">Remove</button>
    </div>`).join('');
}

// ─── Checkout ─────────────────────────────────────────────────────────────────
async function checkout() {
  const items = Object.values(cart);
  if (!items.length) { toast('Your cart is empty.', 'error'); return; }

  const method = document.getElementById('payment-method').value;
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);

  showModal('payment-modal');
  document.getElementById('pay-summary').textContent =
    `Total: ₹${total.toLocaleString('en-IN', {minimumFractionDigits:2})} via ${document.getElementById('payment-method').selectedOptions[0].text}`;
  document.getElementById('pay-status').textContent = 'Processing payment…';
  document.getElementById('pay-spinner').style.display = 'block';
  document.getElementById('pay-done-btn').style.display = 'none';

  const result = await processPayment(method, total);
  document.getElementById('pay-spinner').style.display = 'none';

  if (!result.success) {
    document.getElementById('pay-status').textContent = '❌ ' + result.message;
    document.getElementById('pay-done-btn').style.display = 'inline-block';
    document.getElementById('pay-done-btn').textContent = 'Try Again';
    document.getElementById('pay-done-btn').onclick = () => closeModal('payment-modal');
    return;
  }

  const order = {
    customerId: currentUser.uid,
    customerEmail: currentUser.email,
    items: items.map(i => ({ id: i.id, title: i.title, price: i.price, qty: i.qty })),
    totalAmount: total,
    paymentMethod: method,
    transactionId: result.transactionId,
    status: 'completed',
    createdAt: serverTimestamp()
  };

  const orderRef = await addDoc(collection(db, "orders"), order);

  for (const item of items) {
    try {
      await updateDoc(doc(db, "inventory", item.id), { quantity: increment(-item.qty) });
    } catch (e) { /* ignore */ }
  }

  const bill = generateBill(order, orderRef.id, result.transactionId);
  await updateDoc(doc(db, "orders", orderRef.id), { billText: bill });

  cart = {};
  saveCart();
  renderCart();
  await loadProducts(true);

  document.getElementById('pay-status').innerHTML =
    `✅ ${result.message}<br><small>Order ID: ${orderRef.id}</small>`;
  document.getElementById('pay-done-btn').style.display = 'inline-block';
  document.getElementById('pay-done-btn').textContent = 'View Bill';
  document.getElementById('pay-done-btn').onclick = () => {
    closeModal('payment-modal');
    showBill(bill);
    loadHistory();
  };
}

function generateBill(order, orderId, txnId) {
  const lines = [
    '============================================',
    '          SCENT HAUS — PURCHASE BILL        ',
    '============================================',
    `Date      : ${new Date().toLocaleString('en-IN')}`,
    `Order ID  : ${orderId}`,
    `Txn ID    : ${txnId}`,
    `Customer  : ${order.customerEmail}`,
    '--------------------------------------------',
    'ITEMS:',
    ...order.items.map(i =>
      `  ${i.title.slice(0,24).padEnd(24)} x${i.qty}   ₹${(i.price * i.qty).toLocaleString('en-IN', {minimumFractionDigits:2})}`
    ),
    '--------------------------------------------',
    `TOTAL     : ₹${order.totalAmount.toLocaleString('en-IN', {minimumFractionDigits:2})}`,
    `PAYMENT   : ${order.paymentMethod.toUpperCase()}`,
    '============================================',
    '       Thank you for shopping with us!      ',
    '============================================'
  ];
  return lines.join('\n');
}

function showBill(billText) {
  document.getElementById('bill-content').textContent = billText;
  showModal('bill-modal');
}

// ─── History ──────────────────────────────────────────────────────────────────
async function loadHistory() {
  if (!currentUser) return;
  const q = query(
    collection(db, "orders"),
    where("customerId", "==", currentUser.uid),
    orderBy("createdAt", "desc"),
    limit(20)
  );
  const snap = await getDocs(q);
  const tbody = document.getElementById('history-body');
  if (snap.empty) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted);">No orders yet.</td></tr>';
    return;
  }
  tbody.innerHTML = snap.docs.map(d => {
    const o = d.data();
    const date = o.createdAt?.toDate?.()?.toLocaleDateString('en-IN') || '—';
    return `<tr>
      <td>${date}</td>
      <td class="mono">${d.id.slice(0, 8)}…</td>
      <td>${o.items.length} item(s)</td>
      <td>₹${parseFloat(o.totalAmount).toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
      <td><button class="btn-bill" onclick='showHistoryBill(${JSON.stringify(o.billText || "")})'>Bill</button></td>
    </tr>`;
  }).join('');
}

window.showHistoryBill = function (text) {
  if (!text) { toast('Bill not available.', 'error'); return; }
  showBill(text);
};

// ─── Modals ───────────────────────────────────────────────────────────────────
function showModal(id) { document.getElementById(id).style.display = 'flex'; }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }
window.closeModal = closeModal;

// ─── Payment options ──────────────────────────────────────────────────────────
function buildPaymentOptions() {
  const methods = getPaymentMethods();
  const sel = document.getElementById('payment-method');
  sel.innerHTML = Object.entries(methods).map(([k, v]) =>
    `<option value="${k}">${v}</option>`
  ).join('');
}

// ─── UI events ────────────────────────────────────────────────────────────────
function bindEvents() {
  document.getElementById('btn-checkout').addEventListener('click', checkout);
  document.getElementById('btn-load-more').addEventListener('click', () => loadProducts(false));

  document.getElementById('search-input').addEventListener('input', e => {
    currentSearch = e.target.value.trim();
    applyFilterAndSearch();
  });

  document.getElementById('sort-select').addEventListener('change', e => {
    currentSort = e.target.value;
    applyFilterAndSearch();
  });

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.cat;
      applyFilterAndSearch();
    });
  });

  document.getElementById('nav-shop').addEventListener('click', () => switchView('shop'));
  document.getElementById('nav-cart').addEventListener('click', () => switchView('cart'));
  document.getElementById('nav-wish').addEventListener('click', () => { switchView('wishlist'); renderWishlist(); });
  document.getElementById('nav-history').addEventListener('click', () => { switchView('history'); loadHistory(); });
  document.getElementById('btn-logout').addEventListener('click', () => signOut(auth).then(() => location.href = 'login.html'));
  document.getElementById('btn-print-bill').addEventListener('click', () => window.print());

  document.querySelectorAll('.modal-backdrop').forEach(m =>
    m.addEventListener('click', e => { if (e.target === m) m.style.display = 'none'; })
  );
}

function switchView(view) {
  ['shop', 'cart', 'history', 'wishlist'].forEach(v => {
    document.getElementById('view-' + v).style.display = v === view ? 'block' : 'none';
  });
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  const navEl = document.getElementById('nav-' + view);
  if (navEl) navEl.classList.add('active');
}
