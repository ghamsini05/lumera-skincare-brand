// =========================================
//  LUMÉRA SKINCARE — PREMIUM SCRIPT
// =========================================

const DEFAULT_PRODUCTS = [
  {
    id: 1,
    name: "Hydrating Cleanser",
    category: "cleanser",
    price: 2299,
    badge: null,
    rating: 4.8,
    reviews: 142,
    description: "A gentle, sulfate-free formula that deeply cleanses while maintaining your skin's natural moisture barrier. Enriched with aloe vera and cucumber extract.",
    image: "https://images.unsplash.com/photo-1556228578-8c89e6adf883?q=80&w=1200&auto=format&fit=crop"
  },
  {
    id: 2,
    name: "Vitamin C Serum",
    category: "serum",
    price: 3499,
    badge: "Bestseller",
    rating: 4.9,
    reviews: 317,
    description: "A brightening 15% vitamin C serum that fades dark spots, evens skin tone, and delivers a visible glow in just 2 weeks. Stabilized with vitamin E and ferulic acid.",
    image: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=1200&auto=format&fit=crop"
  },
  {
    id: 3,
    name: "Daily Moisturizer",
    category: "moisturizer",
    price: 2899,
    badge: null,
    rating: 4.7,
    reviews: 208,
    description: "A lightweight, non-greasy moisturizer that provides 24-hour hydration. Formulated with hyaluronic acid, niacinamide, and ceramides for a plump, healthy complexion.",
    image: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?q=80&w=1200&auto=format&fit=crop"
  },
  {
    id: 4,
    name: "Glow Repair Serum",
    category: "serum",
    price: 3999,
    badge: "New",
    rating: 4.9,
    reviews: 94,
    description: "An overnight repair serum with retinol, peptides, and bakuchiol that visibly reduces fine lines and restores a luminous, youthful radiance while you sleep.",
    image: "https://images.unsplash.com/photo-1522338242992-e1a54906a8da?q=80&w=1200&auto=format&fit=crop"
  },
  {
    id: 5,
    name: "Creamy Face Wash",
    category: "cleanser",
    price: 1999,
    badge: null,
    rating: 4.6,
    reviews: 175,
    description: "A rich, creamy face wash that melts away impurities without stripping. With oat extract and shea butter, it leaves skin feeling soft and comfortable.",
    image: "https://images.unsplash.com/photo-1556228720-195a672e8a03?q=80&w=1200&auto=format&fit=crop"
  },
  {
    id: 6,
    name: "Soft Skin Moisturizer",
    category: "moisturizer",
    price: 1999,
    badge: "Popular",
    rating: 4.8,
    reviews: 261,
    description: "A deeply nourishing moisturizer enriched with squalane, jojoba oil, and shea butter. Restores softness and suppleness even in the driest skin.",
    image: "https://images.unsplash.com/photo-1596755389378-c31d21fd1273?q=80&w=1200&auto=format&fit=crop"
  }
];

// Products can be edited from the admin panel and are saved in the browser
function loadProducts() {
  try {
    const saved = JSON.parse(localStorage.getItem("lumeraProducts"));
    if (Array.isArray(saved) && saved.length) return saved;
  } catch (e) {}
  return DEFAULT_PRODUCTS.map(p => ({ ...p }));
}
let products = loadProducts();

// ===== CART STORAGE (localStorage) =====
const CART_KEY = "lumeraCart";
const ORDERS_KEY = "lumeraOrders";

// Saves only id + qty. Price, name and image are always read from
// the products list, so old or changed prices can never stay in a saved cart.
function saveCart() {
  try {
    const slim = cart.map(item => ({ id: item.id, qty: item.qty }));
    localStorage.setItem(CART_KEY, JSON.stringify(slim));
  } catch (e) {
    console.warn("Could not save cart", e);
  }
}

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY));
    if (!Array.isArray(saved)) return [];

    return saved
      .map(entry => {
        const product = products.find(p => p.id === entry.id);
        const qty = Number(entry.qty);
        if (!product || !Number.isInteger(qty) || qty < 1) return null;
        return { ...product, qty };
      })
      .filter(Boolean);
  } catch (e) {
    return [];
  }
}

// ===== STATE =====
let cart = loadCart();
let currentCategory = "all";

// ===== DOM REFS =====
const productGrid = document.getElementById("productGrid");
const searchInput = document.getElementById("searchInput");
const clearSearch = document.getElementById("clearSearch");
const filterButtons = document.querySelectorAll(".filter-btn");
const sortSelect = document.getElementById("sortSelect");
const cartCount = document.getElementById("cartCount");
const cartSidebarCount = document.getElementById("cartSidebarCount");
const cartItems = document.getElementById("cartItems");
const cartFooter = document.getElementById("cartFooter");
const cartTotal = document.getElementById("cartTotal");
const cartSidebar = document.getElementById("cartSidebar");
const cartOverlay = document.getElementById("cartOverlay");
const productCount = document.getElementById("productCount");
const noResults = document.getElementById("noResults");
const toast = document.getElementById("toast");
const toastMsg = document.getElementById("toastMsg");
const modalOverlay = document.getElementById("modalOverlay");
const productModal = document.getElementById("productModal");
const modalContent = document.getElementById("modalContent");
const menuBtn = document.getElementById("menuBtn");
const mobileNav = document.getElementById("mobileNav");
const header = document.getElementById("header");

// ===== HEADER SCROLL =====
window.addEventListener("scroll", () => {
  header.classList.toggle("scrolled", window.scrollY > 20);
});

// ===== MOBILE NAV =====
menuBtn.addEventListener("click", () => mobileNav.classList.toggle("open"));
function closeMobileNav() { mobileNav.classList.remove("open"); }

// ===== TOAST =====
let toastTimer;
function showToast(msg) {
  toastMsg.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}

// ===== CART SIDEBAR =====
function openCart() {
  cartSidebar.classList.add("open");
  cartOverlay.classList.add("active");
  document.body.style.overflow = "hidden";
}
function closeCart() {
  cartSidebar.classList.remove("open");
  cartOverlay.classList.remove("active");
  document.body.style.overflow = "";
}
document.getElementById("cartToggle").addEventListener("click", openCart);
document.getElementById("cartClose").addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

// ===== CART LOGIC =====
function addToCart(product) {
  const existing = cart.find(i => i.id === product.id);
  if (existing) {
    existing.qty++;
  } else {
    cart.push({ ...product, qty: 1 });
  }
  updateCartUI();
  showToast(`${product.name} added to cart`);
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  updateCartUI();
}

function changeQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (item) {
    item.qty += delta;
    if (item.qty <= 0) removeFromCart(id);
    else updateCartUI();
  }
}

function updateCartUI() {
  saveCart(); // keep localStorage in sync on every change

  const total = cart.reduce((sum, i) => sum + i.qty, 0);
  cartCount.textContent = total;
  cartSidebarCount.textContent = total;

  if (cart.length === 0) {
    cartItems.innerHTML = '<p class="cart-empty">Your cart is empty.</p>';
    cartFooter.style.display = "none";
    return;
  }

  cartFooter.style.display = "block";
  cartItems.innerHTML = cart.map(item => `
    <div class="cart-item">
      <img src="${item.image}" alt="${item.name}">
      <div class="cart-item-info">
        <h4>${item.name}</h4>
        <p class="cart-price">₹${item.price.toLocaleString('en-IN')}</p>
        <div class="cart-item-qty">
          <button onclick="changeQty(${item.id}, -1)">−</button>
          <span>${item.qty}</span>
          <button onclick="changeQty(${item.id}, 1)">+</button>
        </div>
      </div>
      <button class="remove-item" onclick="removeFromCart(${item.id})">✕</button>
    </div>
  `).join('');

  const totalPrice = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  cartTotal.textContent = `₹${totalPrice.toLocaleString('en-IN')}`;
}

// ===== QUICK VIEW MODAL =====
function openModal(product) {
  modalContent.innerHTML = `
    <img src="${product.image}" alt="${product.name}">
    <div class="modal-info">
      <p class="product-category">${product.category}</p>
      <h2>${product.name}</h2>
      <div class="product-rating" style="margin-bottom:16px">
        <span class="stars">${'★'.repeat(5)}</span>
        <span style="font-size:13px;color:var(--text-light)">${product.rating} (${product.reviews} reviews)</span>
      </div>
      <span class="price">₹${product.price.toLocaleString('en-IN')}</span>
      <p>${product.description}</p>
      <button class="add-cart modal-atc-btn">Add to Cart</button>
    </div>
  `;
  modalContent.querySelector(".modal-atc-btn").addEventListener("click", () => {
    addToCart(product);
    closeModal();
  });
  modalOverlay.classList.add("active");
  productModal.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  modalOverlay.classList.remove("active");
  productModal.classList.remove("open");
  document.body.style.overflow = "";
}

document.getElementById("modalClose").addEventListener("click", closeModal);
modalOverlay.addEventListener("click", closeModal);

// ===== PRODUCTS RENDER =====
function displayProducts(list) {
  if (list.length === 0) {
    productGrid.innerHTML = "";
    noResults.style.display = "block";
    productCount.textContent = "No products found";
    return;
  }
  noResults.style.display = "none";
  productCount.textContent = `Showing ${list.length} product${list.length !== 1 ? "s" : ""}`;

  productGrid.innerHTML = "";
  list.forEach(product => {
    const card = document.createElement("div");
    card.className = "product-card";

    card.innerHTML = `
      <div class="product-img-wrap">
        <img src="${product.image}" alt="${product.name}" loading="lazy">
        ${product.badge ? `<div class="product-badge">${product.badge}</div>` : ""}
        <div class="product-actions">
          <button class="action-btn qv-btn" title="Quick View">👁</button>
          <button class="action-btn wl-btn" title="Wishlist">♡</button>
        </div>
      </div>
      <div class="product-info">
        <p class="product-category">${product.category}</p>
        <h3>${product.name}</h3>
        <div class="product-rating">
          <span class="stars">${'★'.repeat(Math.floor(product.rating))}${'☆'.repeat(5 - Math.floor(product.rating))}</span>
          <span class="rating-count">(${product.reviews})</span>
        </div>
        <div class="product-footer">
          <span class="price">₹${product.price.toLocaleString('en-IN')}</span>
          <button class="add-cart atc-btn">Add to Cart</button>
        </div>
      </div>
    `;

    card.addEventListener("click", () => openModal(product));
    card.querySelector(".qv-btn").addEventListener("click", e => { e.stopPropagation(); openModal(product); });
    card.querySelector(".wl-btn").addEventListener("click", e => { e.stopPropagation(); toggleWishlist(product); });
    card.querySelector(".atc-btn").addEventListener("click", e => { e.stopPropagation(); addToCart(product); });

    productGrid.appendChild(card);
  });
}

// ===== FILTER + SORT =====
function filterAndSort() {
  let result = [...products];
  const query = searchInput.value.toLowerCase().trim();

  if (currentCategory !== "all") {
    result = result.filter(p => p.category === currentCategory);
  }
  if (query) {
    result = result.filter(p =>
      p.name.toLowerCase().includes(query) ||
      p.category.toLowerCase().includes(query) ||
      p.description.toLowerCase().includes(query)
    );
  }

  const sort = sortSelect.value;
  if (sort === "price-asc") result.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") result.sort((a, b) => b.price - a.price);
  else if (sort === "name-asc") result.sort((a, b) => a.name.localeCompare(b.name));

  displayProducts(result);
}

// ===== EVENT LISTENERS =====
searchInput.addEventListener("input", () => {
  clearSearch.style.display = searchInput.value ? "block" : "none";
  filterAndSort();
});

clearSearch.addEventListener("click", () => {
  searchInput.value = "";
  clearSearch.style.display = "none";
  filterAndSort();
});

filterButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    filterButtons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentCategory = btn.dataset.category;
    filterAndSort();
  });
});

sortSelect.addEventListener("change", filterAndSort);

// ===== CONTACT FORM =====
document.getElementById("contactForm").addEventListener("submit", (e) => {
  e.preventDefault();
  showToast("Message sent! We'll get back to you soon.");
  e.target.reset();
});

// ===== NEWSLETTER FORM =====
document.getElementById("newsletterForm").addEventListener("submit", (e) => {
  e.preventDefault();
  showToast("You're subscribed! Check your inbox for 10% off.");
  e.target.reset();
});

// =========================================
//  CHECKOUT FLOW (DEMO — no real payment)
// =========================================
const checkoutOverlay = document.getElementById("checkoutOverlay");
const checkoutModal = document.getElementById("checkoutModal");
const checkoutBody = document.getElementById("checkoutBody");
const checkoutClose = document.getElementById("checkoutClose");
let isProcessing = false;

function formatINR(n) {
  return "₹" + n.toLocaleString("en-IN");
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function cartTotalValue() {
  return cart.reduce((sum, i) => sum + i.price * i.qty, 0);
}

function openCheckout() {
  if (!requireLogin()) return; // must be logged in to check out
  if (cart.length === 0) {
    showToast("Your cart is empty");
    return;
  }
  closeCart();
  renderCheckoutForm();
  checkoutOverlay.classList.add("active");
  checkoutModal.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeCheckout() {
  if (isProcessing) return; // don't close while "payment" is processing
  checkoutOverlay.classList.remove("active");
  checkoutModal.classList.remove("open");
  document.body.style.overflow = "";
}

function renderPayFields(method) {
  const box = document.getElementById("payFields");
  if (method === "UPI") {
    box.innerHTML = `<input type="text" name="upiId" placeholder="UPI ID (e.g. name@upi)" autocomplete="off">`;
  } else if (method === "Card") {
    box.innerHTML = `
      <input type="text" name="cardNumber" placeholder="Card number (16 digits)" inputmode="numeric" autocomplete="off">
      <div class="co-two">
        <input type="text" name="expiry" placeholder="MM/YY" autocomplete="off">
        <input type="password" name="cvv" placeholder="CVV" inputmode="numeric" autocomplete="off">
      </div>`;
  } else {
    box.innerHTML = `<p class="co-cod-note">Pay in cash when your order is delivered.</p>`;
  }
}

function validateCheckout(data) {
  if (data.name.trim().length < 2) return "Please enter your full name.";
  if (!/^\d{10}$/.test(data.phone.trim())) return "Phone number must be 10 digits.";
  if (data.address.trim().length < 8) return "Please enter your full address.";
  if (!/^\d{6}$/.test(data.pincode.trim())) return "Pincode must be 6 digits.";

  if (data.method === "UPI") {
    if (!/^[\w.\-]{2,}@[\w]{2,}$/.test((data.upiId || "").trim())) {
      return "Enter a valid UPI ID, like name@upi.";
    }
  }
  if (data.method === "Card") {
    const num = (data.cardNumber || "").replace(/\s/g, "");
    if (!/^\d{16}$/.test(num)) return "Card number must be 16 digits.";
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test((data.expiry || "").trim())) return "Expiry must be in MM/YY format.";
    if (!/^\d{3}$/.test((data.cvv || "").trim())) return "CVV must be 3 digits.";
  }
  return "";
}

function renderCheckoutForm() {
  const total = cartTotalValue();
  const summary = cart.map(i => `
    <div class="co-row">
      <span>${escapeHtml(i.name)} × ${i.qty}</span>
      <span>${formatINR(i.price * i.qty)}</span>
    </div>`).join("");

  checkoutBody.innerHTML = `
    <h2 class="co-title">Checkout</h2>
    <p class="co-demo-note">Demo store: no real payment is taken. Please don't enter real card details.</p>

    <div class="co-summary">
      ${summary}
      <div class="co-row co-total"><span>Total</span><strong>${formatINR(total)}</strong></div>
    </div>

    <form id="checkoutForm" novalidate>
      <h3 class="co-sub">Delivery details</h3>
      <input type="text" name="name" placeholder="Full name" autocomplete="off">
      <input type="tel" name="phone" placeholder="Phone number (10 digits)" inputmode="numeric" autocomplete="off">
      <textarea name="address" placeholder="Full address"></textarea>
      <input type="text" name="pincode" placeholder="Pincode (6 digits)" inputmode="numeric" autocomplete="off">

      <h3 class="co-sub">Payment method</h3>
      <div class="co-methods">
        <label class="co-method"><input type="radio" name="method" value="UPI" checked><span>UPI</span></label>
        <label class="co-method"><input type="radio" name="method" value="Card"><span>Card</span></label>
        <label class="co-method"><input type="radio" name="method" value="COD"><span>Cash on Delivery</span></label>
      </div>
      <div id="payFields"></div>

      <p class="co-error" id="coError"></p>
      <button type="submit" class="co-pay-btn" id="coPayBtn">Pay ${formatINR(total)}</button>
    </form>
  `;

  renderPayFields("UPI");

  const form = document.getElementById("checkoutForm");
  const payBtn = document.getElementById("coPayBtn");

  form.querySelectorAll('input[name="method"]').forEach(radio => {
    radio.addEventListener("change", () => {
      renderPayFields(radio.value);
      payBtn.textContent = radio.value === "COD"
        ? "Place Order"
        : `Pay ${formatINR(total)}`;
      document.getElementById("coError").textContent = "";
    });
  });

  form.addEventListener("submit", e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const error = validateCheckout(data);
    if (error) {
      document.getElementById("coError").textContent = error;
      return;
    }
    startPayment(data);
  });
}

function startPayment(data) {
  isProcessing = true;
  checkoutBody.innerHTML = `
    <div class="co-processing">
      <div class="co-spinner"></div>
      <h3>${data.method === "COD" ? "Placing your order…" : "Processing payment…"}</h3>
      <p>Please don't close this window.</p>
    </div>
  `;

  setTimeout(() => {
    const order = {
      id: "LUM" + Date.now().toString().slice(-8),
      date: new Date().toISOString(),
      items: cart.map(i => ({ id: i.id, name: i.name, qty: i.qty, price: i.price })),
      total: cartTotalValue(),
      method: data.method, // card / UPI details are NEVER stored
      userEmail: currentUserEmail(),
      customer: {
        name: data.name.trim(),
        phone: data.phone.trim(),
        address: data.address.trim(),
        pincode: data.pincode.trim()
      },
      status: data.method === "COD" ? "Confirmed (pay on delivery)" : "Paid (demo)"
    };

    saveOrder(order);

    cart = [];
    updateCartUI();

    isProcessing = false;
    renderSuccess(order);
  }, 2200);
}

function saveOrder(order) {
  try {
    const orders = JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
    orders.push(order);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  } catch (e) {
    console.warn("Could not save order", e);
  }
}

function renderSuccess(order) {
  const methodLabel = order.method === "COD" ? "Cash on Delivery" : order.method;
  checkoutBody.innerHTML = `
    <div class="co-success">
      <div class="co-check">✓</div>
      <h2>Order placed successfully!</h2>
      <p class="co-thanks">Thank you, ${escapeHtml(order.customer.name)}.</p>

      <div class="co-summary">
        <div class="co-row"><span>Order ID</span><strong>${order.id}</strong></div>
        <div class="co-row"><span>Amount</span><strong>${formatINR(order.total)}</strong></div>
        <div class="co-row"><span>Payment</span><strong>${methodLabel}</strong></div>
        <div class="co-row"><span>Status</span><strong>${escapeHtml(order.status)}</strong></div>
      </div>

      <p class="co-demo-note">This is a demo order. Nothing was charged and nothing will be shipped.</p>
      <button class="co-pay-btn" id="coDone">Continue Shopping</button>
    </div>
  `;
  document.getElementById("coDone").addEventListener("click", closeCheckout);
}

checkoutClose.addEventListener("click", closeCheckout);
checkoutOverlay.addEventListener("click", closeCheckout);

const checkoutBtn = document.getElementById("checkoutBtn");
if (checkoutBtn) {
  checkoutBtn.addEventListener("click", openCheckout);
}

// ===== INIT =====
displayProducts(products);
updateCartUI(); // shows the saved cart after a page refresh
