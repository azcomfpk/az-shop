// WhatsApp Business number: 03000180787 -> 923000180787
const WHATSAPP_NUMBER = "923000180787";
const DISCOUNT_RATE = 0.20; // 20% off brand price
const MAX_ORIGINAL_PRICE = 5000;

let products = [];
let cart = JSON.parse(localStorage.getItem("az_cart") || "[]");

const els = {
  grid: document.getElementById("productGrid"),
  status: document.getElementById("statusBar"),
  search: document.getElementById("searchInput"),
  brand: document.getElementById("brandFilter"),
  category: document.getElementById("categoryFilter"),
  under5k: document.getElementById("under5kOnly"),
  cartCount: document.getElementById("cartCount"),
  drawer: document.getElementById("cartDrawer"),
  backdrop: document.getElementById("backdrop"),
  cartItems: document.getElementById("cartItems"),
  origTotal: document.getElementById("origTotal"),
  finalTotal: document.getElementById("finalTotal"),
  customerName: document.getElementById("customerName"),
  customerArea: document.getElementById("customerArea"),
  openCartBtn: document.getElementById("openCartBtn"),
  closeCartBtn: document.getElementById("closeCartBtn"),
  checkoutBtn: document.getElementById("checkoutWhatsAppBtn"),
};

function discountedPrice(price) {
  return Math.round(Number(price) * (1 - DISCOUNT_RATE));
}

function formatPKR(amount) {
  return `Rs. ${Number(amount).toLocaleString("en-PK")}`;
}

function buildWhatsAppUrl(text) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

function saveCart() {
  localStorage.setItem("az_cart", JSON.stringify(cart));
  updateCartUI();
}

function addToCart(id) {
  const item = products.find((p) => p.id === id);
  if (!item) return;
  const existing = cart.find((c) => c.id === id);
  if (existing) existing.qty += 1;
  else cart.push({ ...item, qty: 1 });
  saveCart();
}

function changeQty(id, delta) {
  const idx = cart.findIndex((c) => c.id === id);
  if (idx === -1) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  saveCart();
}

function renderProducts() {
  const q = els.search.value.trim().toLowerCase();
  const brand = els.brand.value;
  const cat = els.category.value;
  const onlyUnder5k = els.under5k.checked;

  const filtered = products.filter((p) => {
    const price = Number(p.price);
    if (Number.isNaN(price) || price <= 0) return false;
    if (onlyUnder5k && price > MAX_ORIGINAL_PRICE) return false;
    if (brand !== "ALL" && p.brand !== brand) return false;
    if (cat !== "ALL" && p.category !== cat) return false;
    if (q) {
      const hay = `${p.name} ${p.brand} ${p.category} ${p.description || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  els.status.textContent = `Showing ${filtered.length} items (20% off brand prices, original <= Rs. 5,000)`;

  if (!filtered.length) {
    els.grid.innerHTML = `<p>No matching products found.</p>`;
    return;
  }

  els.grid.innerHTML = filtered.map((p) => {
    const finalPrice = discountedPrice(p.price);
    const singleMsg = `Assalam-o-Alaikum AZ Communication! I want to order (20% off): ${p.name} [${p.brand}] - ${formatPKR(finalPrice)} (Orig: ${formatPKR(p.price)})`;
    return `
      <article class="card">
        <img src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.src='https://placehold.co/400x300?text=AZ+Communication'" />
        <div class="card-body">
          <div class="meta">
            <span>${p.brand} • ${p.category}</span>
            <span class="badge">-20%</span>
          </div>
          <h3>${p.name}</h3>
          <p>${p.description || ""}</p>
          <div class="price-row">
            <span class="price-final">${formatPKR(finalPrice)}</span>
            <span class="price-orig">${formatPKR(p.price)}</span>
          </div>
          <div class="card-actions">
            <button class="btn btn-secondary" onclick="addToCart('${p.id}')">Add to Cart</button>
            <a class="btn btn-whatsapp" style="text-align:center;text-decoration:none" target="_blank" rel="noopener" href="${buildWhatsAppUrl(singleMsg)}">Order</a>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function updateCartUI() {
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  els.cartCount.textContent = count;

  if (!cart.length) {
    els.cartItems.innerHTML = `<p>Your cart is empty.</p>`;
    els.origTotal.textContent = formatPKR(0);
    els.finalTotal.textContent = formatPKR(0);
    return;
  }

  let origSum = 0;
  let finalSum = 0;

  els.cartItems.innerHTML = cart.map((item) => {
    const unitFinal = discountedPrice(item.price);
    origSum += Number(item.price) * item.qty;
    finalSum += unitFinal * item.qty;
    return `
      <div class="cart-item">
        <div>
          <strong>${item.name}</strong><br/>
          <small>${item.brand} • ${formatPKR(unitFinal)} each</small>
        </div>
        <div>
          <button onclick="changeQty('${item.id}', -1)">-</button>
          <span style="margin:0 6px">${item.qty}</span>
          <button onclick="changeQty('${item.id}', 1)">+</button>
        </div>
      </div>
    `;
  }).join("");

  els.origTotal.textContent = formatPKR(origSum);
  els.finalTotal.textContent = formatPKR(finalSum);
}

function toggleDrawer(open) {
  els.drawer.classList.toggle("hidden", !open);
  els.backdrop.classList.toggle("hidden", !open);
}

els.checkoutBtn.addEventListener("click", () => {
  if (!cart.length) return;
  const lines = [
    "Assalam-o-Alaikum AZ Communication! New Shop Order (20% Off):",
    ""
  ];
  let origSum = 0;
  let finalSum = 0;

  cart.forEach((item, i) => {
    const unitFinal = discountedPrice(item.price);
    const lineFinal = unitFinal * item.qty;
    origSum += Number(item.price) * item.qty;
    finalSum += lineFinal;
    lines.push(`${i + 1}. ${item.name} (${item.brand}) x${item.qty} = ${formatPKR(lineFinal)}`);
  });

  lines.push("");
  lines.push(`Original Total: ${formatPKR(origSum)}`);
  lines.push(`20% Discounted Total: ${formatPKR(finalSum)}`);
  if (els.customerName.value.trim()) lines.push(`Name: ${els.customerName.value.trim()}`);
  if (els.customerArea.value.trim()) lines.push(`Area: ${els.customerArea.value.trim()}`);

  window.open(buildWhatsAppUrl(lines.join("\n")), "_blank", "noopener");
});

[els.search, els.brand, els.category, els.under5k].forEach((el) => {
  el.addEventListener("input", renderProducts);
  el.addEventListener("change", renderProducts);
});

els.openCartBtn.addEventListener("click", () => toggleDrawer(true));
els.closeCartBtn.addEventListener("click", () => toggleDrawer(false));
els.backdrop.addEventListener("click", () => toggleDrawer(false));

fetch("products.json")
  .then((r) => r.json())
  .then((data) => {
    products = data;
    renderProducts();
    updateCartUI();
  })
  .catch(() => {
    els.status.textContent = "Could not load products.json.";
  });
