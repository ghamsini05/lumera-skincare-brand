// LUMÉRA: accounts, orders, wishlist, admin panel (demo, stored in the browser)
const USERS_KEY = "lumeraUsers", SESSION_KEY = "lumeraSession", WISH_KEY = "lumeraWishlist", PROD_KEY = "lumeraProducts";
const $ = id => document.getElementById(id);
const rd = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let pendingCheckout = false, acctTab = "orders", editingId = null;

async function hashPw(t) {
  if (!window.crypto || !crypto.subtle) return btoa(t);
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}

// Seed a demo admin account (admin@lumera.com / admin123)
(async () => {
  const users = rd(USERS_KEY, []);
  if (!users.some(u => u.email === "admin@lumera.com")) {
    users.push({ name: "Admin", email: "admin@lumera.com", pw: await hashPw("admin123"), role: "admin" });
    wr(USERS_KEY, users);
  }
})();

const currentUserEmail = () => rd(SESSION_KEY, null);
const currentUser = () => rd(USERS_KEY, []).find(u => u.email === currentUserEmail()) || null;

function requireLogin() {
  if (currentUser()) return true;
  pendingCheckout = true;
  showToast("Please log in to checkout");
  openAcct();
  return false;
}

function toggleWishlist(p) {
  const w = rd(WISH_KEY, []), i = w.indexOf(p.id);
  if (i > -1) { w.splice(i, 1); showToast(`${p.name} removed from wishlist`); }
  else { w.push(p.id); showToast(`${p.name} saved to wishlist`); }
  wr(WISH_KEY, w);
}

function updateAccountBtn() {
  const u = currentUser();
  $("accountBtn").textContent = u ? "👤 " + u.name.split(" ")[0] : "👤 Login";
}

function openAcct() {
  currentUser() ? renderDash() : renderAuth("login");
  $("acctOverlay").classList.add("active");
  $("acctModal").classList.add("open");
  document.body.style.overflow = "hidden";
}
function showGate() {
  document.body.classList.add("gated");
  renderAuth("login");
  $("acctOverlay").classList.add("active");
  $("acctModal").classList.add("open");
  document.body.style.overflow = "hidden";
}
function closeAcct() {
  if (!currentUser()) return; // login gate: can't be closed until logged in
  document.body.classList.remove("gated");
  $("acctOverlay").classList.remove("active");
  $("acctModal").classList.remove("open");
  document.body.style.overflow = "";
  pendingCheckout = false;
}

function renderAuth(mode) {
  const su = mode === "signup";
  $("acctBody").innerHTML = `
    <p class="gate-brand">✦ LUMÉRA</p>
    <h2 class="co-title">${su ? "Create your account" : "Welcome to Luméra"}</h2>
    <p class="co-demo-note">Demo accounts are stored in this browser only.${su ? "" : " Admin demo: admin@lumera.com / admin123"}</p>
    <form id="acctForm" class="acct-form" novalidate>
      ${su ? '<input type="text" name="name" placeholder="Full name">' : ""}
      <input type="email" name="email" placeholder="Email">
      <input type="password" name="pw" placeholder="Password (min 6 characters)">
      <p class="co-error" id="acctErr"></p>
      <button class="co-pay-btn" type="submit">${su ? "Sign up" : "Log in"}</button>
    </form>
    <p class="acct-switch">${su ? "Already have an account?" : "New here?"} <a href="#" id="acctSwitch">${su ? "Log in" : "Sign up"}</a></p>`;
  $("acctSwitch").onclick = e => { e.preventDefault(); renderAuth(su ? "login" : "signup"); };
  $("acctForm").onsubmit = async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target).entries());
    const email = d.email.trim().toLowerCase(), err = $("acctErr");
    if (!/^\S+@\S+\.\S+$/.test(email)) return (err.textContent = "Enter a valid email.");
    if (d.pw.length < 6) return (err.textContent = "Password must be at least 6 characters.");
    const users = rd(USERS_KEY, []), pw = await hashPw(d.pw);
    if (su) {
      if (d.name.trim().length < 2) return (err.textContent = "Enter your name.");
      if (users.some(u => u.email === email)) return (err.textContent = "Email already registered.");
      users.push({ name: d.name.trim(), email, pw, role: "customer" });
      wr(USERS_KEY, users);
    } else {
      const found = users.find(u => u.email === email);
      if (!found) return (err.textContent = "No account found for this email. Please sign up first.");
      if (found.pw !== pw) return (err.textContent = "Wrong password. Try again.");
    }
    wr(SESSION_KEY, email);
    updateAccountBtn();
    showToast("Logged in");
    const go = pendingCheckout;
    closeAcct();
    if (go) openCheckout();
  };
}

function renderDash(tab) {
  const u = currentUser(); if (!u) return renderAuth("login");
  const admin = u.role === "admin";
  acctTab = tab || acctTab;
  const tabs = [["orders", "My Orders"], ["wishlist", "Wishlist"]];
  if (admin) tabs.push(["aproducts", "Products"], ["aorders", "All Orders"]);
  if (!tabs.some(t => t[0] === acctTab)) acctTab = "orders";
  $("acctBody").innerHTML = `
    <h2 class="co-title">Hi, ${escapeHtml(u.name.split(" ")[0])}${admin ? " (Admin)" : ""}</h2>
    <div class="acct-tabs">${tabs.map(t => `<button class="${t[0] === acctTab ? "on" : ""}" data-t="${t[0]}">${t[1]}</button>`).join("")}<button id="logoutBtn">Log out</button></div>
    <div id="acctPane"></div>`;
  document.querySelectorAll(".acct-tabs [data-t]").forEach(b => b.onclick = () => renderDash(b.dataset.t));
  $("logoutBtn").onclick = () => { localStorage.removeItem(SESSION_KEY); updateAccountBtn(); showGate(); };
  ({ orders: paneOrders, wishlist: paneWish, aproducts: paneProducts, aorders: paneAllOrders })[acctTab]();
}

const orderCard = (o, admin) => `
  <div class="acct-card">
    <div class="co-row"><strong>${escapeHtml(o.id)}</strong><span>${new Date(o.date).toLocaleDateString("en-IN")}</span></div>
    <div class="acct-small">${o.items.map(i => `${escapeHtml(i.name)} × ${i.qty}`).join(", ")}</div>
    ${admin ? `<div class="acct-small">${escapeHtml(o.customer.name)} · ${escapeHtml(o.userEmail || "guest")}</div>` : ""}
    <div class="co-row"><strong>${formatINR(o.total)}</strong>${admin
      ? `<select data-oid="${escapeHtml(o.id)}">${["Paid (demo)", "Confirmed (pay on delivery)", "Shipped", "Delivered", "Cancelled"].map(s => `<option ${s === o.status ? "selected" : ""}>${s}</option>`).join("")}</select>`
      : `<span class="acct-badge">${escapeHtml(o.status)}</span>`}</div>
  </div>`;

function paneOrders() {
  const list = rd(ORDERS_KEY, []).filter(o => o.userEmail === currentUserEmail()).reverse();
  $("acctPane").innerHTML = list.length ? list.map(o => orderCard(o)).join("") : '<p class="cart-empty">No orders yet.</p>';
}

function paneAllOrders() {
  const list = rd(ORDERS_KEY, []).slice().reverse();
  $("acctPane").innerHTML = (list.length ? list.map(o => orderCard(o, true)).join("") : '<p class="cart-empty">No orders yet.</p>');
  document.querySelectorAll("[data-oid]").forEach(s => s.onchange = () => {
    const all = rd(ORDERS_KEY, []), o = all.find(x => x.id === s.dataset.oid);
    if (o) { o.status = s.value; wr(ORDERS_KEY, all); showToast("Order status updated"); }
  });
}

function paneWish() {
  const ids = rd(WISH_KEY, []), list = ids.map(id => products.find(p => p.id === id)).filter(Boolean);
  $("acctPane").innerHTML = list.length ? list.map(p => `
    <div class="acct-card acct-wish"><img src="${escapeHtml(p.image)}" alt=""><div><strong>${escapeHtml(p.name)}</strong><div class="acct-small">${formatINR(p.price)}</div></div>
    <button class="acct-mini" data-add="${p.id}">Add to cart</button><button class="acct-mini ghost" data-rm="${p.id}">✕</button></div>`).join("")
    : '<p class="cart-empty">Your wishlist is empty. Tap ♡ on a product.</p>';
  document.querySelectorAll("[data-add]").forEach(b => b.onclick = () => addToCart(products.find(p => p.id == b.dataset.add)));
  document.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { wr(WISH_KEY, rd(WISH_KEY, []).filter(i => i != b.dataset.rm)); paneWish(); });
}

function paneProducts() {
  const p0 = products.find(p => p.id === editingId) || { name: "", category: "serum", price: "", image: "", description: "" };
  $("acctPane").innerHTML = `
    <form id="prodForm" class="acct-form" novalidate>
      <h3 class="co-sub">${editingId ? "Edit product" : "Add product"}</h3>
      <input type="text" name="name" placeholder="Product name" value="${escapeHtml(p0.name)}">
      <select name="category">${["cleanser", "serum", "moisturizer"].map(c => `<option ${c === p0.category ? "selected" : ""}>${c}</option>`).join("")}</select>
      <input type="text" name="price" placeholder="Price in ₹" inputmode="numeric" value="${p0.price}">
      <input type="text" name="image" placeholder="Image URL (https://…)" value="${escapeHtml(p0.image)}">
      <textarea name="description" placeholder="Description">${escapeHtml(p0.description)}</textarea>
      <p class="co-error" id="prodErr"></p>
      <button class="co-pay-btn" type="submit">${editingId ? "Save changes" : "Add product"}</button>
    </form>
    <h3 class="co-sub">All products (${products.length})</h3>
    ${products.map(p => `<div class="acct-card acct-wish"><img src="${escapeHtml(p.image)}" alt=""><div><strong>${escapeHtml(p.name)}</strong><div class="acct-small">${formatINR(p.price)} · ${p.category}</div></div>
      <button class="acct-mini" data-edit="${p.id}">Edit</button><button class="acct-mini ghost" data-del="${p.id}">Delete</button></div>`).join("")}
    <button class="acct-mini ghost" id="resetProds">Reset to default products</button>`;
  $("prodForm").onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target).entries()), price = Number(d.price), err = $("prodErr");
    if (d.name.trim().length < 2) return (err.textContent = "Enter a product name.");
    if (!Number.isInteger(price) || price < 1) return (err.textContent = "Price must be a whole number.");
    if (!/^https?:\/\//.test(d.image.trim())) return (err.textContent = "Image must be a link starting with http.");
    const item = { name: d.name.trim(), category: d.category, price, image: d.image.trim(), description: d.description.trim() || "No description yet." };
    if (editingId) Object.assign(products.find(p => p.id === editingId), item);
    else products.push({ id: Math.max(0, ...products.map(p => p.id)) + 1, badge: "New", rating: 4.5, reviews: 0, ...item });
    wr(PROD_KEY, products); editingId = null; filterAndSort(); showToast("Products updated"); paneProducts();
  };
  document.querySelectorAll("[data-edit]").forEach(b => b.onclick = () => { editingId = Number(b.dataset.edit); paneProducts(); });
  document.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
    if (!confirm("Delete this product?")) return;
    products = products.filter(p => p.id != b.dataset.del);
    wr(PROD_KEY, products); filterAndSort(); paneProducts();
  });
  $("resetProds").onclick = () => { localStorage.removeItem(PROD_KEY); products = DEFAULT_PRODUCTS.map(p => ({ ...p })); filterAndSort(); paneProducts(); };
}

$("accountBtn").addEventListener("click", openAcct);
$("acctClose").addEventListener("click", closeAcct);
$("acctOverlay").addEventListener("click", closeAcct);
updateAccountBtn();
if (!currentUser()) showGate(); // visitors must log in or sign up first
