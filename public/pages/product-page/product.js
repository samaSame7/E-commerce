const API_URL = "http://localhost:3000";

const productId = new URLSearchParams(window.location.search).get("id");

const currentUser = window.Auth ? window.Auth.user : null;
const token = window.Auth ? window.Auth.token : null;

const statusBox = document.querySelector("#status");
const statusText = document.querySelector("#status-text");
const statusLink = document.querySelector("#status-link");
const contentBox = document.querySelector("#content");
const actionArea = document.querySelector("#action-area");
const confirmButton = document.querySelector("#confirm-btn");

let product = null;
let quantity = 1;

function formatPrice(price) {
  return "$" + Number(price).toFixed(2);
}

function isProductOwner() {
  return currentUser && currentUser.id === product.sellerId;
}

function isAdmin() {
  return currentUser && currentUser.role === "admin";
}

function showContent() {
  statusBox.style.display = "none";
  contentBox.style.display = "block";
}

function loadProduct() {
  fetch(API_URL + "/products/" + productId, {
    headers: token ? { Authorization: "Bearer " + token } : {},
  })
    .then(function (response) {
      if (response.status === 404) {
        contentBox.style.display = "none";
        statusBox.style.display = "block";
        statusText.textContent =
          "This product does not exist or is not available.";
        statusLink.style.display = "inline-block";
        return null;
      }
      if (!response.ok) throw new Error("Server error..");
      return response.json();
    })
    .then(function (data) {
      product = data;
      showProduct();
    })
    .catch(function (error) {
      contentBox.style.display = "none";
      statusBox.style.display = "block";
      statusText.textContent = "Could not load the product.";
      statusLink.style.display = "inline-block";
      console.log(error);
    });
}

function showStockBadge() {
  const stockBadge = document.querySelector("#stock-badge");

  if (product.stock < 1) {
    stockBadge.textContent = "Out of stock";
    stockBadge.className =
      "rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800";
  } else if (product.stock <= 3) {
    stockBadge.textContent = product.stock + " left in stock";
    stockBadge.className =
      "rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-800";
  } else {
    stockBadge.textContent = product.stock + " left in stock";
    stockBadge.className =
      "rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800";
  }
}

function showProduct() {
  const category =
    product.category.charAt(0).toUpperCase() + product.category.slice(1);

  const sellerInitials = product.sellerName
    .split(" ")
    .map(function (word) {
      return word.charAt(0);
    })
    .slice(0, 2)
    .join("")
    .toUpperCase();

  document.title = product.title + " | Aperture & Tone";

  document.querySelector("#category-badge").textContent = category;
  document.querySelector("#title").textContent = product.title;
  document.querySelector("#price").textContent = formatPrice(product.price);
  document.querySelector("#description").textContent = product.description;
  document.querySelector("#seller-name").textContent = product.sellerName;
  document.querySelector("#seller-initials").textContent = sellerInitials;

  const imageBox = document.querySelector("#image-box");

  imageBox.innerHTML = `
    <img src="${product.image}" alt="${product.title}"
         class="max-h-full max-w-full rounded-lg object-contain">
  `;

  showStockBadge();
  showAction();
  updateTotals();
  showContent();
}

function getAction() {
  if (isProductOwner()) {
    return `
      <p class="rounded-lg bg-slate-100 px-4 py-3 text-sm font-medium">
        This is your product.
      </p>

      <div class="mt-3 grid grid-cols-2 gap-3">
        <a href="../my-store-page/my-store.html"
           class="rounded-full border border-slate-300 py-3 text-center text-sm font-semibold hover:bg-slate-50">
          Edit Product
        </a>

        <a href="../my-store-page/my-store.html"
           class="rounded-full bg-teal-900 py-3 text-center text-sm font-semibold text-white hover:bg-teal-950">
          View Orders
        </a>
      </div>
    `;
  }

  if (isAdmin()) {
    return `
      <p class="rounded-lg bg-slate-100 px-4 py-3 text-sm font-medium">
        Admins can review products but cannot buy them.
      </p>
    `;
  }

  if (product.stock < 1)
    return `
      <span class="block w-full cursor-not-allowed rounded-full bg-slate-300 py-3.5 text-center text-sm font-semibold text-slate-600">
        Out of stock
      </span>
    `;

  if (!currentUser || !token) {
    return `
      <a href="../log-in-page/login.html"
         class="mt-3 block rounded-full bg-teal-900 py-4 text-center text-sm font-semibold text-white hover:bg-teal-950">
        Login to Buy
      </a>
    `;
  }

  return `
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <span class="text-sm font-semibold">Quantity</span>

        <div class="flex items-center rounded-full border border-slate-300 bg-slate-100 px-1 py-1">
          <button id="minus" type="button" aria-label="Decrease quantity"
                  class="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent">
            <i class="fa-solid fa-minus h-4 w-4"></i>
          </button>

          <span id="qty" class="w-10 text-center text-sm font-semibold">1</span>

          <button id="plus" type="button" aria-label="Increase quantity"
                  class="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent">
            <i class="fa-solid fa-plus h-4 w-4"></i>
          </button>
        </div>
      </div>

      <div class="flex items-center justify-between">
        <span class="text-sm text-slate-600">Subtotal</span>
        <span id="subtotal" class="text-lg font-semibold"></span>
      </div>

      <a href="#checkout"
         class="flex w-full items-center justify-center rounded-full bg-teal-900 py-4 text-sm font-semibold text-white hover:bg-teal-950">
        Buy Now
      </a>
    </div>
  `;
}

function showAction() {
  actionArea.innerHTML = getAction();

  const minusButton = document.querySelector("#minus");
  const plusButton = document.querySelector("#plus");

  if (minusButton && plusButton) {
    minusButton.addEventListener("click", function () {
      if (quantity > 1) {
        quantity--;
        updateTotals();
      }
    });

    plusButton.addEventListener("click", function () {
      if (quantity < product.stock) {
        quantity++;
        updateTotals();
      }
    });
  }
}

function updateTotals() {
  const total = formatPrice(Math.round(product.price * quantity * 100) / 100);
  const qtyElement = document.querySelector("#qty");
  qtyElement.textContent = quantity;
  document.querySelector("#subtotal").textContent = total;
  document.querySelector("#minus").disabled = quantity <= 1;
  document.querySelector("#plus").disabled = quantity >= product.stock;
}

function updateStock(productId, newStock) {
  return fetch(API_URL + "/products/" + productId, {
    method: "PATCH",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      stock: newStock,
    }),
  });
}

function createOrder(order) {
  return fetch(API_URL + "/orders", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(order),
  }).then(function (response) {
    return response.ok;
  });
}

function confirmOrder() {
  if (confirmButton.disabled) return;

  confirmButton.disabled = true;
  confirmButton.textContent = "Processing...";

  updateStock(product.id, product.stock - quantity)
    .then(function () {
      return createOrder({
        productId: product.id,
        userId: currentUser.id,
        quantity: quantity,
        unitPrice: product.price,
        totalAmount: product.price * quantity,
        productTitle: product.title,
        buyerName: currentUser.name,
        sellerId: product.sellerId,
        createdAt: new Date().toISOString(),
      });
    })
    .then(function () {
      window.location.hash = "success";
      loadProduct();
    })
    .finally(function () {
      confirmButton.disabled = false;
      confirmButton.textContent = "Confirm Payment";
    });
}

confirmButton.addEventListener("click", confirmOrder);

statusBox.style.display = "block";
statusText.textContent = "Loading product...";
statusLink.style.display = "none";

loadProduct();
