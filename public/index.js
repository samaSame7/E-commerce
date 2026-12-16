const API_URL = "http://localhost:3000";

const productGrid = document.querySelector("#product-grid");
const countElement = document.querySelector("#count");
const emptyMessage = document.querySelector("#empty");
const searchInput = document.querySelector("#search");
const sortSelect = document.querySelector("#sort");
const categoryButtons = document.querySelectorAll("#category-buttons button");

let products = [];
let selectedCategory = "all";

const activeStyle =
  "whitespace-nowrap rounded-full border border-teal-900 bg-teal-900 px-4 py-1.5 text-sm font-medium text-white";

const inactiveStyle =
  "whitespace-nowrap rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm hover:bg-slate-50";

function escapeHTML(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatPrice(price) {
  return "$" + price.toFixed(2);
}

function stockBadge(stock) {
  if (stock < 1) {
    return '<span class="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">Out of stock</span>';
  }

  if (stock === 1) {
    return '<span class="rounded-full bg-orange-100 px-2 py-0.5 text-xs text-orange-700">1 left</span>';
  }

  if (stock <= 3) {
    return (
      '<span class="rounded-full bg-orange-100 px-2 py-0.5 text-xs text-orange-700">' +
      stock +
      " in stock</span>"
    );
  }

  return (
    '<span class="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">' +
    stock +
    " in stock</span>"
  );
}

function buyButton(product) {
  const currentUser = window.Auth ? window.Auth.user : null;
  if (currentUser && currentUser.role === "admin") {
    return "";
  }

  if (currentUser && currentUser.id === product.sellerId) {
    return '<span class="flex-1 rounded-full bg-slate-200 py-2 text-center text-sm font-medium text-slate-600">Your product</span>';
  }

  if (product.stock < 1) {
    return '<span class="flex-1 cursor-not-allowed rounded-full bg-slate-300 py-2 text-center text-sm font-medium text-slate-600">Sold out</span>';
  }

  let productLink = "";
  if (currentUser) {
    productLink = "pages/product-page/product.html?id=" + product.id;
  } else {
    productLink = "pages/log-in-page/login.html";
  }

  return (
    '<a href="' +
    productLink +
    '" class="flex-1 rounded-full bg-teal-900 py-2 text-center text-sm font-medium text-white hover:bg-teal-950">Buy Now</a>'
  );
}

function productCard(product) {
  const category =
    product.category.charAt(0).toUpperCase() + product.category.slice(1);

  const fallbackImage =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
        <rect width="400" height="300" fill="#f1f5f9"/>
        <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#64748b" font-family="sans-serif" font-size="16">
          No image available
        </text>
      </svg>
    `);

  const imgSrc = product.image ? escapeHTML(product.image) : fallbackImage;

  return `
    <article class="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      <div class="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <span style="top: 12px; left: 12px;" class="pointer-events-none absolute z-10 rounded-full border border-slate-200/90 bg-teal-900 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-xs">
          ${escapeHTML(category)}
        </span>
        <div class="flex h-full w-full items-center justify-center p-3">
          <img
            src="${imgSrc}"
            alt="${escapeHTML(product.title)}"
            loading="lazy"
            onerror="this.onerror=null;this.src='${fallbackImage}';"
            class="max-h-full max-w-full rounded-lg object-contain transition duration-300 group-hover:scale-105"
          />
        </div>
      </div>

      <div class="flex flex-1 flex-col justify-between p-4">
        <h3 class="line-clamp-2 text-base font-semibold leading-snug text-slate-900" title="${escapeHTML(product.title)}">
          ${escapeHTML(product.title)}
        </h3>

        <div class="mt-3 flex items-center justify-between gap-2">
          <span class="text-lg font-bold text-teal-900">
            ${formatPrice(product.price)}
          </span>
          ${stockBadge(product.stock)}
        </div>
      </div>

      <div class="flex gap-2 border-t border-slate-100 bg-slate-50/80 p-3">
        <a
          href="pages/product-page/product.html?id=${product.id}"
          class="flex-1 rounded-full border border-slate-300 bg-white px-3 py-2 text-center text-sm font-medium text-slate-800 transition hover:bg-slate-100"
        >
          View Details
        </a>
        ${buyButton(product)}
      </div>
    </article>
  `;
}

function filterProducts() {
  const searchText = searchInput.value.toLowerCase().trim();

  return products.filter(function (product) {
    const categoryMatch =
      selectedCategory === "all" || product.category === selectedCategory;

    const text = (product.title + " " + product.description).toLowerCase();

    return categoryMatch && text.includes(searchText);
  });
}

function sortProducts(productList) {
  if (sortSelect.value === "low") {
    productList.sort(function (a, b) {
      return a.price - b.price;
    });
  } else if (sortSelect.value === "high") {
    productList.sort(function (a, b) {
      return b.price - a.price;
    });
  }
  return productList;
}

function displayProducts(productList) {
  productGrid.innerHTML = productList.map(productCard).join("");
}

function updateProductCount(productList) {
  const count = productList.length;
  countElement.textContent = count + (count === 1 ? " product" : " products");
}

function showEmptyMessage(productList) {
  if (productList.length === 0) {
    emptyMessage.textContent = "No products found.";
    emptyMessage.style.display = "block";
  } else {
    emptyMessage.style.display = "none";
  }
}

function showProducts() {
  let filteredProducts = filterProducts();
  filteredProducts = sortProducts(filteredProducts);
  displayProducts(filteredProducts);
  updateProductCount(filteredProducts);
  showEmptyMessage(filteredProducts);
}

// Get products from JSON Server
async function loadProducts() {
  countElement.textContent = "Loading...";
  try {
    const response = await fetch(API_URL + "/products?isApproved=true");

    if (!response.ok) {
      throw new Error("Server error: " + response.status);
    }
    products = await response.json();
    showProducts();
  } catch (error) {
    productGrid.innerHTML = "";
    countElement.textContent = "";
    emptyMessage.textContent = "Could not load products.";
    emptyMessage.style.display = "block";
    console.log(error);
  }
}

categoryButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    selectedCategory = button.dataset.category;

    categoryButtons.forEach(function (btn) {
      btn.className = inactiveStyle;
    });

    button.className = activeStyle;

    showProducts();
  });
});

searchInput.addEventListener("input", function () {
  showProducts();
});

sortSelect.addEventListener("change", function () {
  showProducts();
});

loadProducts();
