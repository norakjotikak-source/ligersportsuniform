
import { CFG } from "./config.js";

// ==========================================
// 1. HELPERS
// ==========================================

const $ = (id) => document.getElementById(id);

const money = (value) =>
  `${CFG.CURRENCY}${Number(value || 0).toFixed(2)}`;

const escapeHTML = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);

// ==========================================
// 2. PRODUCTS
// ==========================================

const products = [
  {
    id: "short-sleeve",
    name: "Short-Sleeve Uniform",
    description: "Official AUPP Liger short-sleeve uniform.",
    price: 8.50,
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    stock: 100,
    image_url: "images/Home%205%20(3).png",
    active: true
  },
  {
    id: "warm-up",
    name: "Warm-up Shirt",
    description: "Official AUPP Liger warm-up shirt.",
    price: 0,
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    stock: 100,
    image_url: "images/warm-up.jpg",
    active: true
  },
  {
    id: "sleeveless",
    name: "Sleeveless Uniform",
    description: "Official AUPP Liger sleeveless uniform.",
    price: 0,
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    stock: 100,
    image_url: "images/sleeveless.jpg",
    active: true
  }
];

// ==========================================
// 3. CART STORAGE
// ==========================================

let cart = [];

function loadCart() {
  try {
    const savedCart = JSON.parse(
      localStorage.getItem("ligerCart") || "[]"
    );

    if (!Array.isArray(savedCart)) {
      cart = [];
      return;
    }

    cart = savedCart
      .filter((item) => {
        const product = products.find((p) => p.id === item.id);

        return (
          product &&
          product.active &&
          product.sizes.includes(item.size)
        );
      })
      .map((item) => {
        const product = products.find((p) => p.id === item.id);

        return {
          id: product.id,
          name: product.name,
          price: Number(product.price),
          size: item.size,
          uniform_name: String(item.uniform_name || "").trim(),
          uniform_number: String(item.uniform_number ?? ""),
          quantity: Math.max(
            1,
            Math.floor(Number(item.quantity) || 1)
          )
        };
      });

  } catch (error) {
    console.error("Could not load cart:", error);
    cart = [];
  }
}

function saveCart() {
  localStorage.setItem("ligerCart", JSON.stringify(cart));
  renderCart();
}

// ==========================================
// 4. SUPABASE
// ==========================================


function supabaseHeaders() {
  return {
    "Content-Type": "application/json",
    apikey: CFG.SUPABASE_ANON_KEY,
    Prefer: "return=minimal"
  };
}

// ==========================================
// 5. DISPLAY PRODUCTS
// ==========================================

function loadProducts() {
  renderProducts();

  const status = $("statusMessage");

  if (status) {
    status.textContent = "";
  }
}

function renderProducts() {
  const productGrid = $("productGrid");

  if (!productGrid) return;

  productGrid.innerHTML = products
    .filter((product) => product.active)
    .map((product) => {
      const soldOut = Number(product.stock) < 1;

      return `
        <article class="product-card">

          <div class="product-image-wrap">
            <img
              class="product-image"
              src="${escapeHTML(product.image_url)}"
              alt="${escapeHTML(product.name)}"
              loading="lazy"
            >
          </div>

          <div class="product-info">

            <div class="product-topline">
              <h3>${escapeHTML(product.name)}</h3>
              <span class="price">${money(product.price)}</span>
            </div>

            <p class="product-description">
              ${escapeHTML(product.description)}
            </p>

            <div class="product-controls">

              <label>
                <span class="field-label">Size</span>
                <select
                  id="size-${product.id}"
                  ${soldOut ? "disabled" : ""}
                >
                  ${product.sizes.map((size) => `
                    <option value="${escapeHTML(size)}">
                      ${escapeHTML(size)}
                    </option>
                  `).join("")}
                </select>
              </label>

              <label>
                <span class="field-label">Name on uniform</span>
                <input
                  type="text"
                  id="print-${product.id}"
                  placeholder="Enter name"
                  maxlength="24"
                  ${soldOut ? "disabled" : ""}
                >
              </label>

              <label>
                <span class="field-label">Number on uniform</span>
                <input
                  type="number"
                  id="number-${product.id}"
                  placeholder="Enter number"
                  min="0"
                  max="99"
                  step="1"
                  ${soldOut ? "disabled" : ""}
                >
              </label>

            </div>

            <button
              class="btn btn-primary add-button"
              type="button"
              data-add="${product.id}"
              ${soldOut ? "disabled" : ""}
            >
              ${soldOut ? "Sold Out" : "Add to Cart"}
            </button>

          </div>
        </article>
      `;
    })
    .join("");

  // Handle missing product images without breaking the page.
  productGrid.querySelectorAll(".product-image").forEach((img) => {
    img.addEventListener("error", () => {
      img.hidden = true;
      img.alt = "Product image unavailable";
    });
  });
}

// ==========================================
// 6. ADD TO CART
// ==========================================

function addToCart(productId) {
  const product = products.find(
    (item) => item.id === productId
  );

  if (!product || !product.active || product.stock < 1) {
    alert("This product is currently unavailable.");
    return;
  }

  const sizeInput = $(`size-${productId}`);
  const nameInput = $(`print-${productId}`);
  const numberInput = $(`number-${productId}`);

  const size = sizeInput?.value;
  const uniformName = nameInput?.value.trim();
  const uniformNumber = numberInput?.value.trim();

  if (!size || !product.sizes.includes(size)) {
    alert("Please select a valid size.");
    sizeInput?.focus();
    return;
  }

  if (!uniformName) {
    alert("Please enter the name on the uniform.");
    nameInput?.focus();
    return;
  }

  if (
    uniformNumber === "" ||
    !Number.isInteger(Number(uniformNumber)) ||
    Number(uniformNumber) < 0 ||
    Number(uniformNumber) > 99
  ) {
    alert("Please enter a number between 0 and 99.");
    numberInput?.focus();
    return;
  }

  const existingItem = cart.find((item) =>
    item.id === productId &&
    item.size === size &&
    item.uniform_name.toLowerCase() === uniformName.toLowerCase() &&
    item.uniform_number === uniformNumber
  );

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      size,
      uniform_name: uniformName,
      uniform_number: uniformNumber,
      quantity: 1
    });
  }

  saveCart();
  openCart();
}

// ==========================================
// 7. DISPLAY CART
// ==========================================

function renderCart() {
  const cartItems = $("cartItems");

  if (!cartItems) return;

  if (cart.length === 0) {
    cartItems.innerHTML = `
      <div class="empty-cart">
        <p>Your cart is empty.</p>
      </div>
    `;
  } else {
    cartItems.innerHTML = cart.map((item, index) => `
      <div class="cart-item">

        <div class="cart-item-info">
          <h3>${escapeHTML(item.name)}</h3>
          <p>Size: ${escapeHTML(item.size)}</p>
          <p>Name: ${escapeHTML(item.uniform_name)}</p>
          <p>Number: ${escapeHTML(item.uniform_number)}</p>

          <p class="cart-item-price">
            ${money(item.price)} each
          </p>
        </div>

        <div class="cart-item-actions">

          <button
            type="button"
            class="qty-button"
            data-minus="${index}"
            aria-label="Decrease quantity"
          >−</button>

          <span>${item.quantity}</span>

          <button
            type="button"
            class="qty-button"
            data-plus="${index}"
            aria-label="Increase quantity"
          >+</button>

          <button
            type="button"
            class="remove-button"
            data-remove="${index}"
          >
            Remove
          </button>

        </div>

        <strong>
          ${money(item.price * item.quantity)}
        </strong>

      </div>
    `).join("");
  }

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const quantity = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  if ($("cartCount")) {
    $("cartCount").textContent = quantity;
  }

  if ($("cartTotal")) {
    $("cartTotal").textContent = money(total);
  }

  if ($("checkoutTotal")) {
    $("checkoutTotal").textContent = money(total);
  }

  if ($("checkoutItemCount")) {
    $("checkoutItemCount").textContent = quantity;
  }

  if ($("checkoutButton")) {
    $("checkoutButton").disabled = cart.length === 0;
  }
}

// ==========================================
// 8. CART QUANTITY CONTROLS
// ==========================================

function changeQuantity(index, amount) {
  if (!cart[index]) return;

  cart[index].quantity += amount;

  if (cart[index].quantity <= 0) {
    cart.splice(index, 1);
  }

  saveCart();
}

function removeItem(index) {
  if (!cart[index]) return;

  cart.splice(index, 1);
  saveCart();
}

// ==========================================
// 9. CART AND CHECKOUT MODALS
// ==========================================

function setPanelState(panel, isOpen) {
  if (!panel) return;

  if (!isOpen && panel.contains(document.activeElement)) {
    document.activeElement.blur();
  }

  panel.classList.toggle("open", isOpen);
  panel.setAttribute("aria-hidden", String(!isOpen));
  panel.inert = !isOpen;
}

function updateOverlay() {
  const cartOpen = $("cartDrawer")?.classList.contains("open");
  const checkoutOpen = $("checkoutModal")?.classList.contains("open");

  $("overlay")?.classList.toggle(
    "open",
    Boolean(cartOpen || checkoutOpen)
  );
}

function openCart() {
  setPanelState($("checkoutModal"), false);
  setPanelState($("cartDrawer"), true);

  updateOverlay();
}

function closeCart() {
  setPanelState($("cartDrawer"), false);
  updateOverlay();

  $("openCart")?.focus();
}

function openCheckout() {
  if (cart.length === 0) {
    alert("Your cart is empty.");
    return;
  }

  // Move focus away from the cart before hiding it.
  if ($("cartDrawer")?.contains(document.activeElement)) {
    document.activeElement.blur();
  }

  setPanelState($("cartDrawer"), false);
  setPanelState($("checkoutModal"), true);

  updateOverlay();

  // Move focus into the checkout modal.
  const firstInput = $("checkoutModal")?.querySelector(
    "input:not([type='checkbox']), select, textarea"
  );

  firstInput?.focus();
}

function closeCheckout() {
  setPanelState($("checkoutModal"), false);
  updateOverlay();

  $("openCart")?.focus();
}

// ==========================================
// 10. EVENT LISTENERS
// ==========================================

function setupEventListeners() {
  document.addEventListener("click", (event) => {
    const target = event.target;

    if (!(target instanceof Element)) return;

    const addButton = target.closest("[data-add]");
    const plusButton = target.closest("[data-plus]");
    const minusButton = target.closest("[data-minus]");
    const removeButton = target.closest("[data-remove]");

    if (addButton) {
      addToCart(addButton.dataset.add);
      return;
    }

    if (plusButton) {
      changeQuantity(Number(plusButton.dataset.plus), 1);
      return;
    }

    if (minusButton) {
      changeQuantity(Number(minusButton.dataset.minus), -1);
      return;
    }

    if (removeButton) {
      removeItem(Number(removeButton.dataset.remove));
    }
  });

  $("openCart")?.addEventListener("click", (event) => {
    event.preventDefault();
    openCart();
  });

  $("closeCart")?.addEventListener("click", closeCart);

  $("checkoutButton")?.addEventListener("click", openCheckout);

  $("closeCheckout")?.addEventListener("click", closeCheckout);

  $("overlay")?.addEventListener("click", () => {
    closeCart();
    closeCheckout();
  });
}

// ==========================================
// 11. CHECKOUT VALIDATION
// ==========================================

function validateCheckout() {
  const checkoutForm = $("checkoutForm");
  const checkoutError = $("checkoutError");

  const showError = (message) => {
    if (checkoutError) {
      checkoutError.textContent = message;
    }

    return false;
  };

  if (!checkoutForm) {
    return showError("Checkout form could not be found.");
  }

  if (cart.length === 0) {
    return showError("Your cart is empty.");
  }

  if (!checkoutForm.reportValidity()) {
    return false;
  }

  const formData = new FormData(checkoutForm);

  const fullName = String(
    formData.get("full_name") || ""
  ).trim();

  const email = String(
    formData.get("email") || ""
  ).trim();

  const phone = String(
    formData.get("phone") || ""
  ).trim();

  const confirmed = $("confirmDetails")?.checked === true;

  if (!fullName || !email || !phone) {
    return showError("Please complete all your contact information.");
  }

  if (!confirmed) {
    $("confirmDetails")?.focus();
    return showError("Please confirm your order details.");
  }

  if (
    !CFG.SUPABASE_URL ||
    !CFG.SUPABASE_URL.startsWith("https://")
  ) {
    return showError("Please check your Supabase URL in config.js.");
  }

  if (!CFG.SUPABASE_ANON_KEY) {
    return showError("Please configure your Supabase publishable key.");
  }

  if (
    !CFG.PAYMENT_LINK ||
    CFG.PAYMENT_LINK.includes("YOUR-PAYMENT-LINK")
  ) {
    return showError("Please add your payment link in config.js.");
  }

  return {
    fullName,
    email,
    phone
  };
}

// ==========================================
// 12. ORDER CREATION
// ==========================================

function createOrder(customer) {
  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const orderNumber =
    "LIGER-" +
    Date.now().toString().slice(-8);

  const orderItems = cart.map((item) => ({
    product_id: item.id,
    product_name: item.name,
    size: item.size,
    uniform_name: item.uniform_name,
    uniform_number: item.uniform_number,
    quantity: item.quantity,
    unit_price: item.price
  }));

  return {
    order_number: orderNumber,
    customer_full_name: customer.fullName,
    email: customer.email,
    phone: customer.phone,
    items: orderItems,
    total,
    payment_status: "pending"
  };
}

// ==========================================
// 13. SUBMIT ORDER TO SUPABASE
// ==========================================

async function submitOrder(event) {
  event.preventDefault();

  const checkoutError = $("checkoutError");
  const placeOrderButton = $("placeOrderButton");

  const showError = (message) => {
    if (checkoutError) {
      checkoutError.textContent = message;
    }
  };

  const customer = validateCheckout();

  if (!customer) return;

  try {
    if (placeOrderButton) {
      placeOrderButton.disabled = true;
      placeOrderButton.textContent = "Processing...";
    }

    showError("");

    const order = createOrder(customer);

    const response = await fetch(
      `${CFG.SUPABASE_URL.replace(/\/+$/, "")}/rest/v1/orders`,
      {
        method: "POST",
        headers: supabaseHeaders(),
        body: JSON.stringify(order)
      }
    );

    if (!response.ok) {
      const errorText = await response.text();

      let errorMessage = errorText;

      try {
        const details = JSON.parse(errorText);

        errorMessage =
          details.message ||
          details.details ||
          details.hint ||
          errorText;

      } catch {
        // Keep the original response.
      }

      throw new Error(errorMessage);
    }

    // Save the order details for the payment/confirmation page.
    sessionStorage.setItem(
      "lastLigerOrder",
      JSON.stringify(order)
    );

    // Clear the cart only after Supabase confirms insertion.
    cart = [];
    saveCart();

    // Redirect only after the order has been saved.
    window.location.assign(CFG.PAYMENT_LINK);

  } catch (error) {
    console.error("Order submission error:", error);

    showError(
      "Order error: " +
      (error.message || "Something went wrong. Please try again.")
    );

    if (placeOrderButton) {
      placeOrderButton.disabled = false;
      placeOrderButton.textContent = "Place Order";
    }
  }
}

// ==========================================
// 14. INITIALIZE STORE
// ==========================================

function initializeStore() {
  loadCart();

  setupEventListeners();

  $("checkoutForm")?.addEventListener(
    "submit",
    submitOrder
  );

  // Start with both panels closed.
  setPanelState($("cartDrawer"), false);
  setPanelState($("checkoutModal"), false);

  updateOverlay();

  renderCart();
  loadProducts();
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initializeStore,
    { once: true }
  );
} else {
  initializeStore();
}
