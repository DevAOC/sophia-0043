/* =========================================================
   Bloom Valley Nursery — shared client-side interactivity.

   One script is loaded on every page; each initializer
   exits early when its target elements are not present, so
   the same file can safely power the homepage, gallery,
   about us / contact page, and community page.
   ========================================================= */

// sessionStorage holds the shopping cart for the current tab only, so
// closing the tab effectively empties the cart. localStorage holds
// long-lived form submissions that should survive a browser restart.
const CART_STORAGE_KEY = "bvn:gallery-cart";
const FEEDBACK_STORAGE_KEY = "bvn:customer-feedback";
const CUSTOM_ORDER_STORAGE_KEY = "bvn:custom-orders";

document.addEventListener("DOMContentLoaded", () => {
  initNewsletterSubscribe();
  initGalleryCart();
  initFeedbackFormSubmission();
  initCustomOrderFormSubmission();
});

/* ---------- Footer newsletter (all pages) ---------- */
function initNewsletterSubscribe() {
  const form = document.querySelector("[data-newsletter-form]");
  if (!form) return;

  const button = form.querySelector("[data-newsletter-submit]");
  if (!button) return;

  button.addEventListener("click", (event) => {
    // Let the browser surface its own validation messages for an
    // empty or malformed email address before showing the alert.
    if (!form.checkValidity()) return;

    event.preventDefault();
    window.alert("Thank you for subscribing.");
    form.reset();
  });
}

/* ---------- Gallery cart (View cart button + modal) ---------- */
function initGalleryCart() {
  const modal = document.querySelector("[data-cart-modal]");
  const viewCartButton = document.querySelector("[data-view-cart]");
  if (!modal || !viewCartButton) return;

  const itemsList = modal.querySelector("[data-cart-items]");
  const emptyMessage = modal.querySelector("[data-cart-empty]");
  const closeButton = modal.querySelector("[data-cart-close]");
  const clearCartButton = modal.querySelector("[data-clear-cart]");
  const processOrderButton = modal.querySelector("[data-process-order]");
  const countDisplay = viewCartButton.querySelector("[data-cart-count]");

  // The cart is rehydrated from sessionStorage so that navigating
  // between pages in the same tab keeps the user's selections.
  // A Map groups duplicate items so the modal shows "Apple Tree × 2"
  // rather than two separate lines for the same product.
  const cart = loadCartFromSession();

  function loadCartFromSession() {
    try {
      const raw = sessionStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return new Map();
      // sessionStorage only stores strings, so the cart is persisted as
      // a JSON array of [name, quantity] pairs that Map() can rebuild.
      const entries = JSON.parse(raw);
      if (!Array.isArray(entries)) return new Map();
      return new Map(entries);
    } catch {
      return new Map();
    }
  }

  function saveCartToSession() {
    if (cart.size === 0) {
      sessionStorage.removeItem(CART_STORAGE_KEY);
      return;
    }
    sessionStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify(Array.from(cart.entries()))
    );
  }

  function totalItems() {
    let total = 0;
    cart.forEach((quantity) => {
      total += quantity;
    });
    return total;
  }

  function render() {
    countDisplay.textContent = String(totalItems());

    itemsList.replaceChildren();
    if (cart.size === 0) {
      itemsList.hidden = true;
      emptyMessage.hidden = false;
      return;
    }

    emptyMessage.hidden = true;
    itemsList.hidden = false;
    cart.forEach((quantity, name) => {
      const item = document.createElement("li");
      const label = document.createElement("span");
      label.textContent = name;
      item.appendChild(label);
      if (quantity > 1) {
        const badge = document.createElement("span");
        badge.className = "cart-modal-item-quantity";
        badge.textContent = `× ${quantity}`;
        item.appendChild(badge);
      }
      itemsList.appendChild(item);
    });
  }

  document.querySelectorAll('[name="add-to-cart"]').forEach((button) => {
    button.addEventListener("click", () => {
      const name = button.value || button.textContent.trim();
      cart.set(name, (cart.get(name) || 0) + 1);
      saveCartToSession();
      render();
      window.alert("Item added to the cart.");
    });
  });

  viewCartButton.addEventListener("click", () => {
    // Re-read sessionStorage on open in case another script (or a
    // future page) modified the cart since this listener was wired up.
    const latest = loadCartFromSession();
    cart.clear();
    latest.forEach((quantity, name) => cart.set(name, quantity));
    render();
    modal.showModal();
  });

  closeButton.addEventListener("click", () => {
    modal.close();
  });

  // Clicking the dark backdrop (outside the inner content) closes the
  // dialog. The click hits the <dialog> itself, not the content wrapper.
  modal.addEventListener("click", (event) => {
    if (event.target === modal) modal.close();
  });

  clearCartButton.addEventListener("click", () => {
    if (cart.size === 0) return;
    cart.clear();
    sessionStorage.removeItem(CART_STORAGE_KEY);
    render();
    window.alert("Cart cleared.");
  });

  processOrderButton.addEventListener("click", () => {
    if (cart.size === 0) {
      window.alert("Your cart is empty.");
      return;
    }
    window.alert("Thank you for your order.");
    cart.clear();
    sessionStorage.removeItem(CART_STORAGE_KEY);
    render();
    modal.close();
  });

  render();
}

/* ---------- About us / Contact feedback form ---------- */
function initFeedbackFormSubmission() {
  const form = document.querySelector('form[name="feedback-form"]');
  if (!form) return;

  const submitButton = form.querySelector('button[type="submit"]');
  if (!submitButton) return;

  submitButton.addEventListener("click", (event) => {
    // Required-field validation runs automatically; only show the
    // confirmation when every required input is filled in.
    if (!form.checkValidity()) return;

    event.preventDefault();
    saveFeedbackToLocalStorage(form);
    window.alert("Thank you for your message.");
    form.reset();
  });
}

function saveFeedbackToLocalStorage(form) {
  const data = new FormData(form);
  const entry = {
    name: data.get("name") || "",
    email: data.get("email") || "",
    subject: data.get("subject") || "",
    rating: data.get("rating") || "",
    message: data.get("message") || "",
    contact: data.get("contact") === "yes",
    submittedAt: new Date().toISOString(),
  };
  appendToLocalStorageList(FEEDBACK_STORAGE_KEY, entry);
}

/* ---------- About us / Contact custom order form ---------- */
function initCustomOrderFormSubmission() {
  const form = document.querySelector('form[name="custom-order-form"]');
  if (!form) return;

  const submitButton = form.querySelector('button[type="submit"]');
  if (!submitButton) return;

  submitButton.addEventListener("click", (event) => {
    if (!form.checkValidity()) return;

    event.preventDefault();
    saveCustomOrderToLocalStorage(form);
    window.alert("Thank you for your request.");
    form.reset();
  });
}

function saveCustomOrderToLocalStorage(form) {
  const data = new FormData(form);
  const entry = {
    name: data.get("customer-name") || "",
    email: data.get("customer-email") || "",
    phone: data.get("customer-phone") || "",
    orderType: data.get("order-type") || "",
    // "interest" is a group of checkboxes, so collect every checked value.
    interests: data.getAll("interest"),
    quantity: data.get("quantity") || "",
    budget: data.get("budget") || "",
    neededBy: data.get("needed-by") || "",
    details: data.get("details") || "",
    delivery: data.get("delivery") === "yes",
    submittedAt: new Date().toISOString(),
  };
  appendToLocalStorageList(CUSTOM_ORDER_STORAGE_KEY, entry);
}

/* ---------- Shared localStorage helpers ---------- */
function appendToLocalStorageList(key, entry) {
  // Wrap every read/write in try/catch because localStorage can throw
  // when storage is full, disabled, or the existing payload is corrupt.
  try {
    const existingRaw = localStorage.getItem(key);
    const existing = existingRaw ? JSON.parse(existingRaw) : [];
    const list = Array.isArray(existing) ? existing : [];
    list.push(entry);
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Fall back to a single-entry payload so the latest submission is
    // still preserved even if the previous value could not be parsed.
    try {
      localStorage.setItem(key, JSON.stringify([entry]));
    } catch {
      /* Storage unavailable; silently ignore so the UI still confirms. */
    }
  }
}
