const API = "http://localhost:3000";

const me = window.Auth && window.Auth.user;
const token = window.Auth && window.Auth.token;

let myProducts = [];
let base64Image = "";

const getElement = (id) => document.getElementById(id);

function escapeHTML(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatPrice(price) {
  const number = Number(price || 0);

  return "$" + (Number.isFinite(number) ? number : 0).toFixed(2);
}

function getErrorMessage(data, fallback) {
  if (typeof data === "string") return data;

  if (data && typeof data.message === "string") {
    return data.message;
  }

  return fallback;
}

const imageInput = getElement("image");
const imagePreview = getElement("image-preview");
const previewImg = getElement("preview-img");

if (imageInput) {
  imageInput.addEventListener("change", function () {
    const file = imageInput.files[0];

    if (!file) {
      base64Image = "";

      if (imagePreview) {
        imagePreview.classList.add("hidden");
      }

      return;
    }

    if (file.type !== "image/png" && file.type !== "image/jpeg") {
      alert("Please choose a PNG or JPG image.");

      imageInput.value = "";
      base64Image = "";

      if (imagePreview) {
        imagePreview.classList.add("hidden");
      }

      return;
    }

    const reader = new FileReader();

    reader.onload = function () {
      base64Image = reader.result;

      if (previewImg && imagePreview) {
        previewImg.src = base64Image;
        imagePreview.classList.remove("hidden");
      }
    };

    reader.onerror = function () {
      alert("Could not read the image. Please try again.");

      imageInput.value = "";
      base64Image = "";

      if (imagePreview) {
        imagePreview.classList.add("hidden");
      }
    };

    reader.readAsDataURL(file);
  });
}

const createForm = document.querySelector("form");

if (createForm) {
  createForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!me || !token) {
      alert("Please login first.");
      return;
    }

    const submitBtn = createForm.querySelector('button[type="submit"]');

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Publishing...";
    }

    const payload = {
      title: getElement("title").value.trim(),
      description: getElement("description").value.trim(),
      category: getElement("category").value.trim().toLowerCase(),
      price: Number(getElement("price").value),
      stock: Number(getElement("stock").value),
      image: base64Image,
      sellerId: me.id,
      sellerName: me.name,
      isApproved: false,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    fetch(API + "/products", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify(payload),
    })
      .then(function (response) {
        return response.json().then(function (data) {
          if (!response.ok) {
            throw new Error(getErrorMessage(data, "Could not create product."));
          }

          return data;
        });
      })
      .then(function (data) {
        if (!data.id) {
          throw new Error("Product was not created.");
        }

        createForm.reset();
        base64Image = "";

        if (imagePreview) {
          imagePreview.classList.add("hidden");
        }

        if (previewImg) {
          previewImg.src = "";
        }

        alert("Product submitted! Waiting for admin approval.");

        loadMyProducts();
      })
      .catch(function (error) {
        alert(error.message || "Cannot reach the server.");
        console.log(error);
      })
      .finally(function () {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Publish Listing";
        }
      });
  });
}

function statusBadge(product) {
  if (product.isApproved === true || product.status === "approved") {
    return '<span class="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">Approved</span>';
  }

  if (product.status === "rejected") {
    return '<span class="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">Rejected</span>';
  }

  return '<span class="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-medium text-orange-800">Pending</span>';
}

function getMyProductsBody() {
  const sections = document.querySelectorAll("section");
  const targetSection = sections[1] || document;

  return targetSection.querySelector("tbody");
}

function getProductsTabLabel() {
  return document.querySelector('label[for="tab-products"]');
}

function renderMyProducts() {
  const tbody = getMyProductsBody();
  const tabLabel = getProductsTabLabel();

  if (tabLabel) {
    tabLabel.textContent = `My Products (${myProducts.length})`;
  }

  if (!tbody) return;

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
      const category = product.category
        ? product.category[0].toUpperCase() + product.category.slice(1)
        : "";

      const image = product.image
        ? `<img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.title)}" class="h-full w-full object-cover" />`
        : "";

      return `
        <tr data-id="${escapeHTML(product.id)}">
          <td class="px-5 py-4">
            <div class="flex items-center gap-3">
              <div class="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-300 bg-slate-50">
                ${image}
              </div>

              <span class="font-semibold">
                ${escapeHTML(product.title)}
              </span>
            </div>
          </td>

          <td class="px-5 py-4 text-slate-600">
            ${escapeHTML(category)}
          </td>

          <td class="px-5 py-4 text-right font-semibold text-teal-900">
            ${formatPrice(product.price)}
          </td>

          <td class="px-5 py-4 text-right">
            ${escapeHTML(product.stock)}
          </td>

          <td class="px-5 py-4">
            ${statusBadge(product)}
          </td>

          <td class="px-5 py-4">
            <div class="flex justify-end gap-2">
              <button
                type="button"
                data-action="edit"
                class="rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold hover:bg-slate-50">
                Edit
              </button>

              <button
                type="button"
                data-action="orders"
                class="rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-semibold hover:bg-slate-200">
                Orders
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function handleEditProduct(productId) {
  const product = myProducts.find(function (item) {
    return String(item.id) === String(productId);
  });

  if (!product) return;

  const newStockRaw = prompt("New stock quantity:", String(product.stock));

  if (newStockRaw === null) return;

  const newStock = Number(newStockRaw);

  if (!Number.isInteger(newStock) || newStock < 0) {
    alert("Stock must be a whole number (0 or more).");
    return;
  }

  fetch(API + "/products/" + encodeURIComponent(product.id), {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify({ stock: newStock }),
  })
    .then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok) {
          throw new Error(getErrorMessage(data, "Could not update product."));
        }

        return data;
      });
    })
    .then(function () {
      loadMyProducts();
    })
    .catch(function (error) {
      alert(error.message || "Cannot reach the server.");
      console.log(error);
    });
}

function populateInsightSelect() {
  const select = getElement("insight-product");

  if (!select) return;

  const selectedValue = select.value || "all";

  select.innerHTML = `
    <option value="all">All Products</option>

    ${myProducts
      .map(function (product) {
        return `
          <option value="${escapeHTML(product.id)}">
            ${escapeHTML(product.title)}
          </option>
        `;
      })
      .join("")}
  `;

  const productExists = myProducts.some(function (product) {
    return String(product.id) === String(selectedValue);
  });

  select.value =
    selectedValue === "all" || productExists ? selectedValue : "all";
}

function loadOrderInsights(productId) {
  const sections = document.querySelectorAll("section");
  const insightSection = sections[2] || document;

  const tbody = insightSection.querySelector("tbody");
  const statValues = insightSection.querySelectorAll("p.text-2xl");

  if (!productId || myProducts.length === 0) {
    if (statValues[0]) statValues[0].textContent = "0";
    if (statValues[1]) statValues[1].textContent = formatPrice(0);

    if (tbody) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="px-5 py-8 text-center text-slate-600">
            No orders for your products yet.
          </td>
        </tr>
      `;
    }

    return;
  }

  let ordersURL = API + "/orders";

  if (productId === "all") {
    ordersURL += "?sellerId=" + encodeURIComponent(me.id);
  } else {
    ordersURL += "?productId=" + encodeURIComponent(productId);
  }

  fetch(ordersURL, {
    headers: {
      Authorization: "Bearer " + token,
    },
  })
    .then(function (response) {
      if (!response.ok) {
        throw new Error("Failed to fetch orders.");
      }

      return response.json();
    })
    .then(function (orders) {
      let unitsSold = 0;
      let totalRevenue = 0;

      orders.forEach(function (order) {
        unitsSold += Number(order.quantity || 0);
        totalRevenue += Number(order.totalAmount || 0);
      });

      if (statValues[0]) {
        statValues[0].textContent = unitsSold;
      }

      if (statValues[1]) {
        statValues[1].textContent = formatPrice(totalRevenue);
      }

      if (!tbody) return;

      if (orders.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="5" class="px-5 py-8 text-center text-slate-600">
              No orders for this product yet.
            </td>
          </tr>
        `;

        return;
      }

      tbody.innerHTML = orders
        .map(function (order) {
          return `
            <tr>
              <td class="px-5 py-4 font-mono text-xs text-slate-600">
                #AT-${escapeHTML(String(order.id).padStart(4, "0"))}
              </td>

              <td class="px-5 py-4">
                ${escapeHTML(order.productTitle || "Unknown product")}
              </td>

              <td class="px-5 py-4 text-slate-600">
                ${escapeHTML(order.buyerName || "Buyer #" + order.userId)}
              </td>

              <td class="px-5 py-4 text-right">
                ${escapeHTML(order.quantity)}
              </td>

              <td class="px-5 py-4 text-right font-semibold text-teal-900">
                ${formatPrice(order.totalAmount)}
              </td>
            </tr>
          `;
        })
        .join("");
    })
    .catch(function (error) {
      if (tbody) {
        tbody.innerHTML = `
          <tr>
            <td colspan="5" class="px-5 py-8 text-center text-red-700">
              Could not load order insights.
            </td>
          </tr>
        `;
      }

      console.log(error);
    });
}

function loadMyProducts() {
  if (!me || !token) return;

  fetch(API + "/products?sellerId=" + encodeURIComponent(me.id), {
    headers: {
      Authorization: "Bearer " + token,
    },
  })
    .then(function (response) {
      if (!response.ok) {
        throw new Error("Failed to load products.");
      }

      return response.json();
    })
    .then(function (data) {
      myProducts = data;

      renderMyProducts();
      populateInsightSelect();

      const select = getElement("insight-product");
      const selectedId = select ? select.value : "all";

      loadOrderInsights(selectedId);
    })
    .catch(function (error) {
      const tbody = getMyProductsBody();

      if (tbody) {
        tbody.innerHTML = `
          <tr>
            <td colspan="6" class="px-5 py-8 text-center text-red-700">
              Could not load your products.
            </td>
          </tr>
        `;
      }

      console.log(error);
    });
}

document.addEventListener("click", function (event) {
  const btn = event.target.closest("button[data-action]");

  if (!btn) return;

  const row = btn.closest("tr");
  const productId = row && row.dataset.id;

  if (!productId) return;

  if (btn.dataset.action === "edit") {
    handleEditProduct(productId);
  }

  if (btn.dataset.action === "orders") {
    const tabInsights = getElement("tab-insights");
    const select = getElement("insight-product");

    if (select) {
      select.value = productId;
    }

    if (tabInsights) {
      tabInsights.checked = true;
    }

    loadOrderInsights(productId);
  }
});

const insightSelect = getElement("insight-product");

if (insightSelect) {
  insightSelect.addEventListener("change", function () {
    loadOrderInsights(insightSelect.value);
  });
}

if (me && token) {
  loadMyProducts();
}
