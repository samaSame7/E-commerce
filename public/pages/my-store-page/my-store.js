const API = "http://localhost:3000";

const me = window.Auth && window.Auth.user;
const token = window.Auth && window.Auth.token;

let myProducts = [];
let convertedImage = "";
let editingProductId = null;

const getElement = (id) => document.querySelector("#" + id);

const imageInput = getElement("image");
const imagePreview = getElement("image-preview");
const previewImg = getElement("preview-img");

const createForm = document.querySelector("form");
const formTitle = getElement("form-title");
const submitBtn = getElement("submit-btn");
const cancelEditBtn = getElement("cancel-edit-btn");
const insightSelect = getElement("insight-product");

function formatPrice(price) {
  return "$" + Number(price).toFixed(2);
}

function showImagePreview(image) {
  previewImg.src = image;
  imagePreview.style.display = "block";
}

function clearImage() {
  convertedImage = "";
  imageInput.value = "";
  previewImg.src = "";
  imagePreview.style.display = "none";
}

imageInput.addEventListener("change", function () {
  const file = imageInput.files[0];

  if (!file) return;

  const reader = new FileReader();

  reader.onload = function () {
    convertedImage = reader.result;
    showImagePreview(convertedImage);
  };

  reader.readAsDataURL(file);
});

function startEditing(productId) {
  const product = myProducts.find(function (item) {
    return String(item.id) === String(productId);
  });

  editingProductId = product.id;
  getElement("title").value = product.title;
  getElement("description").value = product.description;
  getElement("category").value =
    product.category.charAt(0).toUpperCase() + product.category.slice(1);
  getElement("price").value = product.price;
  getElement("stock").value = product.stock;
  clearImage();
  convertedImage = product.image;
  showImagePreview(product.image);
  formTitle.textContent = "Edit Product";
  submitBtn.textContent = "Save Changes";
  cancelEditBtn.style.display = "inline-block";
}

function leaveEditMode() {
  editingProductId = null;
  createForm.reset();
  clearImage();
  formTitle.textContent = "List New Product";
  submitBtn.textContent = "Publish product";
  cancelEditBtn.style.display = "none";
}

cancelEditBtn.addEventListener("click", leaveEditMode);

function createFormSubmit(event) {
  event.preventDefault();
  const isEditing = editingProductId !== null;
  if (isEditing) editProduct();
  else createProduct();
}

function getProductData() {
  return {
    title: getElement("title").value.trim(),
    description: getElement("description").value.trim(),
    category: getElement("category").value.toLowerCase(),
    price: Number(getElement("price").value),
    stock: Number(getElement("stock").value),
    image: convertedImage,
  };
}

function createProduct() {
  const product = getProductData();
  product.sellerId = me.id;
  product.sellerName = me.name;
  product.isApproved = false;
  product.status = "pending";
  product.createdAt = new Date().toISOString();
  saveProduct(API + "/products", "POST", product, false);
}
function editProduct() {
  const product = getProductData();
  saveProduct(API + "/products/" + editingProductId, "PATCH", product, true);
}

function saveProduct(url, method, product, isEditing) {
  submitBtn.disabled = true;
  submitBtn.textContent = isEditing ? "Saving..." : "Publishing...";
  fetch(url, {
    method: method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify(product),
  })
    .then(function (response) {
      if (!response.ok)
        throw new Error("Could not save the product. Try another image.");
      return response.json();
    })
    .then(function () {
      leaveEditMode();
      alert(
        isEditing
          ? "Product updated!"
          : "Product submitted! Waiting for admin approval.",
      );
      loadMyProducts();
    })
    .catch(function (error) {
      alert(error.message);
    })
    .finally(function () {
      submitBtn.disabled = false;
      submitBtn.textContent =
        editingProductId !== null ? "Save Changes" : "Publish product";
    });
}

createForm.addEventListener("submit", createFormSubmit);

function statusBadge(product) {
  if (product.status === "approved")
    return '<span class="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">Approved</span>';

  if (product.status === "rejected")
    return '<span class="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">Rejected</span>';

  return '<span class="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-medium text-orange-800">Pending</span>';
}

function renderMyProducts() {
  const tbody = getElement("my-products-body");
  const tabLabel = document.querySelector('label[for="tab-products"]');

  tabLabel.textContent = "My Products (" + myProducts.length + ")";

  if (myProducts.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="px-5 py-8 text-center text-slate-600">
          You have not listed any products yet.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = myProducts
    .map(function (product) {
      const category =
        product.category[0].toUpperCase() + product.category.slice(1);

      return `
        <tr>
          <td class="px-5 py-4">
            <div class="flex items-center gap-3">
              <div class="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-300 bg-slate-50">
                <img
                  src="${product.image}"
                  alt="${product.title}"
                  class="h-full w-full object-cover"
                >
              </div>

              <span class="font-semibold">
                ${product.title}
              </span>
            </div>
          </td>

          <td class="px-5 py-4 text-slate-600">${category}</td>

          <td class="px-5 py-4 text-right font-semibold text-teal-900">
            ${formatPrice(product.price)}
          </td>

          <td class="px-5 py-4 text-right">${product.stock}</td>

          <td class="px-5 py-4">${statusBadge(product)}</td>

          <td class="px-5 py-4">
            <div class="flex justify-end">
              <button
                type="button"
                data-id="${product.id}"
                class="edit-btn rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold hover:bg-slate-50">
                Edit
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  const editButtons = document.querySelectorAll(".edit-btn");
  editButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      startEditing(button.dataset.id);
    });
  });
}

function updateProductDropdown() {
  const selectedValue = insightSelect.value || "all";

  insightSelect.innerHTML = '<option value="all">All Products</option>';

  myProducts.forEach(function (product) {
    insightSelect.innerHTML += `
      <option value="${product.id}">
        ${product.title}
      </option>
    `;
  });

  insightSelect.value = selectedValue;
}

function loadOrderInsights(productId) {
  const tbody = getElement("insights-body");
  const unitsSoldElement = getElement("units-sold");
  const totalRevenueElement = getElement("total-revenue");

  fetch(API + "/orders", {
    headers: {
      Authorization: "Bearer " + token,
    },
  })
    .then(function (response) {
      if (!response.ok) throw new Error("Failed to get the orders.");
      return response.json();
    })
    .then(function (orders) {
      const filteredOrders = orders.filter(function (order) {
        if (productId === "all") {
          return myProducts.some(function (product) {
            return String(product.id) === String(order.productId);
          });
        }

        return String(order.productId) === String(productId);
      });

      let unitsSold = 0;
      let totalRevenue = 0;

      filteredOrders.forEach(function (order) {
        unitsSold += Number(order.quantity);
        totalRevenue += Number(order.totalAmount);
      });

      unitsSoldElement.textContent = unitsSold;
      totalRevenueElement.textContent = formatPrice(totalRevenue);

      if (filteredOrders.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="5" class="px-5 py-8 text-center text-slate-600">
              No orders for your products yet.
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = filteredOrders
        .map(function (order) {
          return `
            <tr>
              <td class="px-5 py-4 font-mono text-xs text-slate-600">
                ${String(order.id).padStart(4, "0")}
              </td>
              <td class="px-5 py-4">
                ${order.productTitle}
              </td>
              <td class="px-5 py-4 text-slate-600">
                ${order.buyerName}
              </td>
              <td class="px-5 py-4 text-right">
                ${order.quantity}
              </td>
              <td class="px-5 py-4 text-right font-semibold text-teal-900">
                ${formatPrice(order.totalAmount)}
              </td>
            </tr>
          `;
        })
        .join("");
    })
    .catch(function () {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="px-5 py-8 text-center text-red-700">
            Could not load order insights.
          </td>
        </tr>
      `;
    });
}

function loadMyProducts() {
  fetch(API + "/products?sellerId=" + me.id, {
    headers: {
      Authorization: "Bearer " + token,
    },
  })
    .then(function (response) {
      if (!response.ok) throw new Error("Failed to load products.");
      return response.json();
    })
    .then(function (data) {
      myProducts = data;
      renderMyProducts();
      updateProductDropdown();
      loadOrderInsights(insightSelect.value);
    })
    .catch(function () {
      getElement("my-products-body").innerHTML = `
        <tr>
          <td colspan="6" class="px-5 py-8 text-center text-red-700">
            Could not load your products.
          </td>
        </tr>
      `;
    });
}

insightSelect.addEventListener("change", function () {
  loadOrderInsights(insightSelect.value);
});

loadMyProducts();
