import { auth, db } from './firebase-config.js';
import { requireAdmin } from './auth.js';
import { seedProducts } from './seed-products.js';
import {
  collection, getDocs, addDoc, updateDoc, doc, serverTimestamp,
  query, orderBy
} from "https://www.gstatic.com/firebasejs/10.4.0/firebase-firestore.js";
import { signOut } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-auth.js";

// ─── State ────────────────────────────────────────────────────────────────────
let editingId = null;
let allProducts = [];
let allOrders = [];

// ─── Toast ────────────────────────────────────────────────────────────────────
function toast(msg, type = 'success') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast toast-' + type + ' toast-show';
  setTimeout(() => el.classList.remove('toast-show'), 3000);
}

// ─── Boot ─────────────────────────────────────────────────────────────────────
requireAdmin(async () => {
  await Promise.all([loadProducts(), loadOrders()]);
  bindEvents();
});

// ─── Stats ────────────────────────────────────────────────────────────────────
function updateStats() {
  const active = allProducts.filter(p => p.status === 'active').length;
  const lowStock = allProducts.filter(p => p.status === 'active' && p.quantity <= 5).length;
  const revenue = allOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);

  document.getElementById('stat-products').textContent = active;
  document.getElementById('stat-orders').textContent = allOrders.length;
  document.getElementById('stat-revenue').textContent = '₹' + revenue.toLocaleString('en-IN');
  document.getElementById('stat-lowstock').textContent = lowStock;
  if (lowStock > 0) {
    document.getElementById('stat-lowstock').style.color = 'var(--danger)';
  }
}

// ─── Products CRUD ────────────────────────────────────────────────────────────
async function loadProducts() {
  const snap = await getDocs(query(collection(db, "inventory"), orderBy("createdAt", "desc")));
  allProducts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  renderProductTable(allProducts);
  updateStats();
}

function renderProductTable(products) {
  const tbody = document.getElementById('product-table-body');
  const countEl = document.getElementById('product-count');
  if (!products.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:32px;">No products yet. Use "Seed Sample Products" to get started.</td></tr>';
    countEl.textContent = '';
    return;
  }
  countEl.textContent = products.length + ' product(s)';
  tbody.innerHTML = products.map(p => `
    <tr class="${p.status === 'deleted' ? 'row-deleted' : ''}">
      <td><img src="${p.imageUrl || 'https://placehold.co/50x50/f5f0eb/b08968?text=P'}"
               style="width:48px;height:48px;object-fit:cover;border-radius:4px;"
               onerror="this.src='https://placehold.co/50x50/f5f0eb/b08968?text=P'"></td>
      <td>${p.title}</td>
      <td>${p.category || '—'}</td>
      <td>₹${parseFloat(p.price || 0).toLocaleString('en-IN')}</td>
      <td class="${p.quantity <= 5 ? 'low-stock-cell' : ''}">${p.quantity}</td>
      <td><span class="status-pill ${p.status === 'active' ? 'pill-active' : 'pill-deleted'}">${p.status}</span></td>
      <td>
        <button class="btn-sm" onclick="editProduct('${p.id}')">Edit</button>
        ${p.status === 'active'
          ? `<button class="btn-sm btn-danger" onclick="softDelete('${p.id}')">Remove</button>`
          : `<button class="btn-sm btn-success" onclick="restoreProduct('${p.id}')">Restore</button>`
        }
      </td>
    </tr>`).join('');
}

window.editProduct = function (id) {
  const p = allProducts.find(x => x.id === id);
  if (!p) return;
  editingId = id;
  document.getElementById('form-title').textContent = 'Edit Product';
  document.getElementById('prod-title').value = p.title || '';
  document.getElementById('prod-category').value = p.category || 'For Her';
  document.getElementById('prod-price').value = p.price || '';
  document.getElementById('prod-qty').value = p.quantity || '';
  document.getElementById('prod-desc').value = p.description || '';
  document.getElementById('prod-image').value = p.imageUrl || '';
  updateImagePreview(p.imageUrl);
  document.getElementById('prod-title').scrollIntoView({ behavior: 'smooth' });
};

window.softDelete = async function (id) {
  if (!confirm("Remove this product? It will be hidden from customers.")) return;
  await updateDoc(doc(db, "inventory", id), { status: 'deleted' });
  toast('Product removed.');
  await loadProducts();
};

window.restoreProduct = async function (id) {
  await updateDoc(doc(db, "inventory", id), { status: 'active' });
  toast('Product restored.');
  await loadProducts();
};

async function saveProduct() {
  const title = document.getElementById('prod-title').value.trim();
  const category = document.getElementById('prod-category').value;
  const price = parseFloat(document.getElementById('prod-price').value);
  const quantity = parseInt(document.getElementById('prod-qty').value);
  const description = document.getElementById('prod-desc').value.trim();
  const imageUrl = document.getElementById('prod-image').value.trim();

  if (!title || isNaN(price) || isNaN(quantity)) {
    toast('Please fill Title, Price, and Quantity.', 'error'); return;
  }

  const payload = { title, category, price, quantity, description, imageUrl, status: 'active' };
  const btn = document.getElementById('btn-save');
  btn.textContent = 'Saving…'; btn.disabled = true;

  if (editingId) {
    await updateDoc(doc(db, "inventory", editingId), payload);
    toast('Product updated!');
    editingId = null;
    document.getElementById('form-title').textContent = 'Add New Product';
  } else {
    payload.createdAt = serverTimestamp();
    await addDoc(collection(db, "inventory"), payload);
    toast('Product added!');
  }

  btn.textContent = 'Save Product'; btn.disabled = false;
  clearForm();
  await loadProducts();
}

function clearForm() {
  ['prod-title', 'prod-price', 'prod-qty', 'prod-desc', 'prod-image'].forEach(id =>
    document.getElementById(id).value = '');
  document.getElementById('prod-category').value = 'For Her';
  document.getElementById('image-preview-wrap').style.display = 'none';
  editingId = null;
  document.getElementById('form-title').textContent = 'Add New Product';
}

function updateImagePreview(url) {
  const wrap = document.getElementById('image-preview-wrap');
  const img = document.getElementById('image-preview');
  if (url) { img.src = url; wrap.style.display = 'block'; }
  else { wrap.style.display = 'none'; }
}

// ─── Seed ─────────────────────────────────────────────────────────────────────
async function handleSeed() {
  if (!confirm("This will add 12 sample perfume products to your Firestore. Continue?")) return;
  const btn = document.getElementById('btn-seed');
  btn.textContent = '⏳ Seeding…'; btn.disabled = true;
  try {
    const count = await seedProducts();
    toast(`🎉 ${count} sample products added!`);
    await loadProducts();
  } catch (e) {
    toast('Seed failed: ' + e.message, 'error');
  }
  btn.textContent = '🌱 Seed Sample Products'; btn.disabled = false;
}

// ─── Orders ──────────────────────────────────────────────────────────────────
async function loadOrders() {
  const snap = await getDocs(query(collection(db, "orders"), orderBy("createdAt", "desc")));
  allOrders = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  const tbody = document.getElementById('orders-body');
  if (!allOrders.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:24px;">No orders yet.</td></tr>';
    updateStats(); return;
  }
  tbody.innerHTML = allOrders.map(o => {
    const date = o.createdAt?.toDate?.()?.toLocaleDateString('en-IN') || '—';
    return `<tr>
      <td>${date}</td>
      <td class="mono">${o.id.slice(0, 8)}…</td>
      <td>${o.customerEmail || '—'}</td>
      <td>${o.items?.length || 0} item(s)</td>
      <td>₹${parseFloat(o.totalAmount || 0).toLocaleString('en-IN')}</td>
      <td>${(o.paymentMethod || '—').toUpperCase()}</td>
      <td><button class="btn-sm" onclick='showBill(${JSON.stringify(o.billText || "")})'>View</button></td>
    </tr>`;
  }).join('');
  updateStats();
}

window.showBill = function (text) {
  if (!text) { toast('Bill not available.', 'error'); return; }
  document.getElementById('bill-content').textContent = text;
  document.getElementById('bill-modal').style.display = 'flex';
};
window.closeBill = function () { document.getElementById('bill-modal').style.display = 'none'; };

// ─── Filter ───────────────────────────────────────────────────────────────────
function filterProducts() {
  const q = document.getElementById('admin-search').value.toLowerCase();
  const showDeleted = document.getElementById('show-deleted').checked;
  const filtered = allProducts.filter(p => {
    const matchQ = p.title?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q);
    const matchStatus = showDeleted ? true : p.status === 'active';
    return matchQ && matchStatus;
  });
  renderProductTable(filtered);
}

// ─── Events ───────────────────────────────────────────────────────────────────
function bindEvents() {
  document.getElementById('btn-save').addEventListener('click', saveProduct);
  document.getElementById('btn-cancel').addEventListener('click', clearForm);
  document.getElementById('btn-seed').addEventListener('click', handleSeed);
  document.getElementById('btn-logout').addEventListener('click', () =>
    signOut(auth).then(() => location.href = 'login.html'));
  document.getElementById('admin-search').addEventListener('input', filterProducts);
  document.getElementById('show-deleted').addEventListener('change', filterProducts);
  document.getElementById('prod-image').addEventListener('input', e => updateImagePreview(e.target.value));

  document.querySelectorAll('.admin-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.style.display = 'none');
      tab.classList.add('active');
      document.getElementById('panel-' + tab.dataset.tab).style.display = 'block';
    });
  });

  document.getElementById('bill-modal').addEventListener('click', e => {
    if (e.target === document.getElementById('bill-modal')) closeBill();
  });
}
