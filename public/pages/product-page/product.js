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
const dialogError = document.querySelector("#dialog-error");

let product = null;
let quantity = 1;
let isProcessing = false;

function formatPrice(price) {
  return "$" + Number(price).toFixed(2);
}

function authHeaders(withJson) {
  const headers = {};

  if (token) headers.Authorization = "Bearer " + token;
  if (withJson) headers["Content-Type"] = "application/json";

  return headers;
}

function isProductOwner() {
  return currentUser && currentUser.id === product.sellerId;
}

function isAdmin() {
  return currentUser && currentUser.role === "admin";
}

function showStatus(message, showBackLink) {
  contentBox.style.display = "none";
  statusBox.style.display = "block";
  statusText.textContent = message;
  statusLink.style.display = showBackLink ? "inline-block" : "none";
}

function showContent() {
  statusBox.style.display = "none";
  contentBox.style.display = "block";
}

async function loadProduct() {
  if (!productId) {
    showStatus("Product not found.", true);
    return;
  }

  try {
    const response = await fetch(
      API_URL + "/products/" + encodeURIComponent(productId),
      { headers: authHeaders(false) },
    );

    if (response.status === 404) {
      showStatus("This product does not exist or is not available.", true);
      return;
    }

    if (!response.ok) {
      throw new Error("Server error: " + response.status);
    }

    product = await response.json();

    if (!product.isApproved && !isProductOwner() && !isAdmin()) {
      showStatus("This product does not exist or is not available.", true);
      return;
    }

    quantity = 1;
    showProduct();
  } catch (error) {
    showStatus("Could not load the product. Is the server running?", true);
    console.log(error);
  }
}

function showImage(container, imageUrl, altText, isThumbnail = false) {
  container.innerHTML = "";

  if (!imageUrl) {
    container.innerHTML =
      '<div class="flex h-full w-full items-center justify-center text-sm text-slate-500">No image</div>';
    return;
  }

  container.classList.add("flex", "items-center", "justify-center");
  container.classList.toggle("p-4", !isThumbnail);
  container.classList.toggle("p-1.5", isThumbnail);

  const image = document.createElement("img");
  image.src = imageUrl;
  image.alt = altText;
  image.className = isThumbnail
    ? "max-h-full max-w-full rounded object-contain"
    : "max-h-full max-w-full rounded-lg object-contain";

  image.addEventListener("error", function () {
    container.classList.remove("p-4", "p-1.5");
    container.innerHTML =
      '<div class="flex h-full w-full items-center justify-center text-sm text-slate-500">Image not available</div>';
  });

  container.appendChild(image);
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

  showImage(document.querySelector("#image-box"), product.image, product.title);
  showStockBadge();

  const dialogImage = document.querySelector("#dialog-image");
  dialogImage.innerHTML = "";

  if (product.image) {
    showImage(dialogImage, product.image, product.title, true);
  }

  document.querySelector("#dialog-title").textContent = product.title;
  document.querySelector("#dialog-seller").textContent =
    "Sold by " + product.sellerName;

  document.querySelector("#dialog-unit").textContent = formatPrice(
    product.price,
  );

  showAction();
  updateTotals();
  showContent();
}

function getActionHTML() {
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

  if (product.stock < 1) {
    return `
      <span class="block w-full cursor-not-allowed rounded-full bg-slate-300 py-3.5 text-center text-sm font-semibold text-slate-600">
        Out of stock
      </span>
    `;
  }

  if (!currentUser || !token) {
    return `
      <p class="rounded-lg bg-slate-100 px-4 py-3 text-sm font-medium">
        Log in to buy this product.
      </p>
      <a href="../log-in-page/login.html"
         class="mt-3 block rounded-full bg-teal-900 py-3.5 text-center text-sm font-semibold text-white hover:bg-teal-950">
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
         class="flex w-full items-center justify-center rounded-full bg-teal-900 py-3.5 text-sm font-semibold text-white hover:bg-teal-950">
        Buy Now
      </a>
    </div>
  `;
}

function showAction() {
  actionArea.innerHTML = getActionHTML();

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

  document.querySelector("#dialog-qty").textContent = quantity;
  document.querySelector("#dialog-total").textContent = total;

  const qtyElement = document.querySelector("#qty");

  if (qtyElement) {
    qtyElement.textContent = quantity;
    document.querySelector("#subtotal").textContent = total;
    document.querySelector("#minus").disabled = quantity <= 1;
    document.querySelector("#plus").disabled = quantity >= product.stock;
  }
}

function showCheckoutError(message) {
  dialogError.textContent = message;
  dialogError.style.display = "block";
}

function hideCheckoutError() {
  dialogError.style.display = "none";
}

async function checkBuyer() {
  const response = await fetch(API_URL + "/users/" + currentUser.id, {
    headers: authHeaders(false),
  });

  if (!response.ok) {
    throw new Error("Could not verify your account. Please try again.");
  }

  const buyer = await response.json();

  if (buyer.isActive === false) {
    throw new Error("Your account has been banned.");
  }

  if (buyer.role === "admin") {
    throw new Error("Admins cannot buy products.");
  }

  return buyer;
}

async function getLatestProduct() {
  const response = await fetch(API_URL + "/products/" + product.id, {
    headers: authHeaders(false),
  });

  if (!response.ok) {
    throw new Error("This product is no longer available.");
  }

  return await response.json();
}

async function updateStock(productId, newStock) {
  const response = await fetch(API_URL + "/products/" + productId, {
    method: "PATCH",
    headers: authHeaders(true),
    body: JSON.stringify({ stock: newStock }),
  });

  return response.ok;
}

async function createOrder(order) {
  const response = await fetch(API_URL + "/orders", {
    method: "POST",
    headers: authHeaders(true),
    body: JSON.stringify(order),
  });

  return response.ok;
}

async function confirmOrder() {
  if (isProcessing) return;

  isProcessing = true;
  confirmButton.disabled = true;
  confirmButton.textContent = "Processing...";
  hideCheckoutError();

  let latestProduct = null;
  let stockWasUpdated = false;
  let orderWasCreated = false;

  try {
    const buyer = await checkBuyer();
    latestProduct = await getLatestProduct();

    if (!latestProduct.isApproved) {
      throw new Error("This product is no longer available.");
    }

    if (latestProduct.sellerId === buyer.id) {
      throw new Error("You cannot buy your own product.");
    }

    if (latestProduct.stock < 1) {
      throw new Error("This product is out of stock.");
    }

    if (quantity > latestProduct.stock) {
      throw new Error("Only " + latestProduct.stock + " left in stock.");
    }

    const newStock = latestProduct.stock - quantity;
    const stockUpdated = await updateStock(latestProduct.id, newStock);

    if (!stockUpdated) {
      throw new Error("Could not update the product stock.");
    }

    stockWasUpdated = true;

    const orderCreated = await createOrder({
      productId: latestProduct.id,
      userId: buyer.id,
      quantity: quantity,
      unitPrice: latestProduct.price,
      totalAmount: Math.round(latestProduct.price * quantity * 100) / 100,
      productTitle: latestProduct.title,
      buyerName: buyer.name,
      sellerId: latestProduct.sellerId,
      createdAt: new Date().toISOString(),
    });

    if (!orderCreated) {
      throw new Error("Could not create your order. Please try again.");
    }

    orderWasCreated = true;

    window.location.hash = "success";
    await loadProduct();
  } catch (error) {
    console.log(error);

    if (stockWasUpdated && !orderWasCreated) {
      const stockRestored = await updateStock(
        latestProduct.id,
        latestProduct.stock,
      );

      if (!stockRestored) {
        showCheckoutError(
          "The order failed and the stock could not be restored. Please contact the admin.",
        );
        return;
      }
    }

    if (error.name === "TypeError") {
      showCheckoutError("Cannot reach the server. Is it running?");
    } else {
      showCheckoutError(error.message);
    }
  } finally {
    isProcessing = false;
    confirmButton.disabled = false;
    confirmButton.textContent = "Confirm Payment";
  }
}

confirmButton.addEventListener("click", confirmOrder);

showStatus("Loading product...", false);
loadProduct();
