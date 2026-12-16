const API_URL = "http://localhost:3000";

const token = window.Auth ? window.Auth.token : null;
const currentUser = window.Auth ? window.Auth.user : null;

const productsBody = document.querySelector("#products-body");
const usersBody = document.querySelector("#users-body");
const ordersBody = document.querySelector("#orders-body");

const statPending = document.querySelector("#stat-pending");
const statApproved = document.querySelector("#stat-approved");
const statUsers = document.querySelector("#stat-users");
const statOrders = document.querySelector("#stat-orders");

let products = [];
let users = [];
let orders = [];

function escapeHTML(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatPrice(price) {
  return "$" + Number(price || 0).toFixed(2);
}

function formatOrderCode(id) {
  return "#AT-" + String(id).padStart(4, "0");
}

function getProductStatus(product) {
  if (product.isApproved === true || product.status === "approved")
    return "approved";

  if (product.status === "rejected") return "rejected";

  return "pending";
}

function productBadge(status) {
  if (status === "approved") {
    return '<span class="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">Approved</span>';
  }

  if (status === "rejected") {
    return '<span class="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">Rejected</span>';
  }

  return '<span class="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-medium text-orange-800">Pending</span>';
}

function userBadge(isActive) {
  if (isActive === false) {
    return '<span class="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">Banned</span>';
  }

  return '<span class="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">Active</span>';
}

function productActions(status) {
  const approveButton =
    '<button type="button" data-action="approve" class="rounded-full bg-teal-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-950">Approve</button>';

  const rejectButton =
    '<button type="button" data-action="reject" class="rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold hover:bg-slate-50">Reject</button>';

  const deleteButton =
    '<button type="button" data-action="delete" class="rounded-full bg-red-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800">Delete</button>';

  if (status === "pending") {
    return approveButton + rejectButton + deleteButton;
  }

  if (status === "approved") {
    return rejectButton + deleteButton;
  }

  return approveButton + deleteButton;
}

function userActions(user) {
  if (user.role === "admin") {
    return '<span class="text-xs text-slate-400">Protected</span>';
  }

  if (user.isActive === false) {
    return '<button type="button" data-action="unban" class="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold hover:bg-slate-50">Unban</button>';
  }

  return '<button type="button" data-action="ban" class="rounded-full bg-red-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-800">Ban</button>';
}

function updateStats() {
  const pendingCount = products.filter(function (product) {
    return getProductStatus(product) === "pending";
  }).length;

  const approvedCount = products.filter(function (product) {
    return getProductStatus(product) === "approved";
  }).length;

  const normalUsers = users.filter(function (user) {
    return user.role === "user";
  });

  statPending.textContent = pendingCount;
  statApproved.textContent = approvedCount;
  statUsers.textContent = normalUsers.length;
  statOrders.textContent = orders.length;
}

function displayProducts() {
  if (products.length === 0) {
    productsBody.innerHTML =
      '<tr><td colspan="7" class="px-5 py-8 text-center text-slate-600">No products found.</td></tr>';
    return;
  }

  productsBody.innerHTML = products
    .map(function (product) {
      const status = getProductStatus(product);

      let productImage = "";

      if (product.image) {
        productImage =
          '<img src="' +
          escapeHTML(product.image) +
          '" alt="' +
          escapeHTML(product.title) +
          '" class="h-full w-full object-cover" />';
      }

      return `
      <tr data-id="${escapeHTML(product.id)}">
        <td class="px-5 py-4 font-mono text-xs text-slate-600">
          PRD-${escapeHTML(String(product.id).padStart(3, "0"))}
        </td>

        <td class="px-5 py-4">
          <div class="flex items-center gap-3">
            <div class="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-300 bg-slate-50">
              ${productImage}
            </div>

            <span class="font-semibold">
              ${escapeHTML(product.title)}
            </span>
          </div>
        </td>

        <td class="px-5 py-4 text-slate-600">
          ${escapeHTML(product.sellerName || "Seller #" + product.sellerId)}
        </td>

        <td class="px-5 py-4 text-right font-semibold text-teal-900">
          ${formatPrice(product.price)}
        </td>

        <td class="px-5 py-4 text-right">
          ${escapeHTML(product.stock)}
        </td>

        <td class="px-5 py-4">
          ${productBadge(status)}
        </td>

        <td class="px-5 py-4">
          <div class="flex justify-end gap-2">
            ${productActions(status)}
          </div>
        </td>
      </tr>
    `;
    })
    .join("");
}

function displayUsers() {
  const userList = users.filter(function (user) {
    return user.role === "admin" || user.role === "user";
  });

  if (userList.length === 0) {
    usersBody.innerHTML =
      '<tr><td colspan="6" class="px-5 py-8 text-center text-slate-600">No users found.</td></tr>';
    return;
  }

  usersBody.innerHTML = userList
    .map(function (user) {
      const role = user.role === "admin" ? "Admin" : "User";
      return `
      <tr data-id="${escapeHTML(user.id)}">
        <td class="px-5 py-4 font-mono text-xs text-slate-600">
          USR-${escapeHTML(String(user.id).padStart(3, "0"))}
        </td>
        <td class="px-5 py-4 font-semibold">
          ${escapeHTML(user.name)}
        </td>
        <td class="px-5 py-4 text-slate-600">
          ${escapeHTML(user.email)}
        </td>
        <td class="px-5 py-4 text-slate-600">
          ${role}
        </td>
        <td class="px-5 py-4">
          ${userBadge(user.isActive)}
        </td>
        <td class="px-5 py-4 text-right">
          ${userActions(user)}
        </td>
      </tr>
    `;
    })
    .join("");
}

function displayOrders() {
  if (orders.length === 0) {
    ordersBody.innerHTML =
      '<tr><td colspan="5" class="px-5 py-8 text-center text-slate-600">No orders found.</td></tr>';
    return;
  }

  ordersBody.innerHTML = orders
    .map(function (order) {
      const product = products.find(function (item) {
        return String(item.id) === String(order.productId);
      });
      let productImage = "";
      if (product && product.image) {
        productImage =
          '<img src="' +
          escapeHTML(product.image) +
          '" alt="" class="h-full w-full object-cover" />';
      }
      return `
      <tr>
        <td class="px-5 py-4 font-mono text-xs text-slate-600">
          ${formatOrderCode(order.id)}
        </td>
        <td class="px-5 py-4">
          <div class="flex items-center gap-3">
            <div class="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-300 bg-slate-50">
              ${productImage}
            </div>
            <span class="font-semibold">
              ${escapeHTML(order.productTitle || "Product #" + order.productId)}
            </span>
          </div>
        </td>
        <td class="px-5 py-4 text-slate-600">
          ${escapeHTML(order.buyerName || "User #" + order.userId)}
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
}

function showDashboard() {
  updateStats();
  displayProducts();
  displayUsers();
  displayOrders();
}

function loadDashboardData() {
  if (!token || !currentUser || currentUser.role !== "admin") {
    return;
  }

  fetch(API_URL + "/products", {
    headers: {
      Authorization: "Bearer " + token,
    },
  })
    .then(function (response) {
      if (!response.ok) {
        throw new Error("Could not load products.");
      }

      return response.json();
    })
    .then(function (data) {
      products = data;

      return fetch(API_URL + "/users", {
        headers: {
          Authorization: "Bearer " + token,
        },
      });
    })
    .then(function (response) {
      if (!response.ok) {
        throw new Error("Could not load users.");
      }

      return response.json();
    })
    .then(function (data) {
      users = data;

      return fetch(API_URL + "/orders", {
        headers: {
          Authorization: "Bearer " + token,
        },
      });
    })
    .then(function (response) {
      if (!response.ok) {
        throw new Error("Could not load orders.");
      }

      return response.json();
    })
    .then(function (data) {
      orders = data;

      showDashboard();
    })
    .catch(function (error) {
      console.log(error);
      alert("Could not load dashboard data.");
    });
}

productsBody.addEventListener("click", function (event) {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const row = button.closest("tr");
  const id = row.dataset.id;
  const action = button.dataset.action;

  if (action === "delete") {
    const name = row.cells[1].textContent.trim();

    if (!confirm('Delete "' + name + '"? This cannot be undone.')) {
      return;
    }
  }

  let request;

  if (action === "approve" || action === "reject") {
    const isApproved = action === "approve";

    request = fetch(API_URL + "/products/" + id, {
      method: "PATCH",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        isApproved: isApproved,
        status: isApproved ? "approved" : "rejected",
      }),
    });
  }

  if (action === "delete") {
    request = fetch(API_URL + "/products/" + id, {
      method: "DELETE",
      headers: {
        Authorization: "Bearer " + token,
      },
    });
  }

  request
    .then(function (response) {
      if (!response.ok) {
        throw new Error("Could not update product.");
      }

      loadDashboardData();
    })
    .catch(function (error) {
      console.log(error);
      alert("Could not update product. Please try again.");
    });
});

usersBody.addEventListener("click", function (event) {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const row = button.closest("tr");
  const id = row.dataset.id;
  const name = row.cells[1].textContent.trim();
  const action = button.dataset.action;

  if (action !== "ban" && action !== "unban") return;

  const isActive = action === "unban";

  fetch(API_URL + "/users/" + id, {
    method: "PATCH",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      isActive: isActive,
    }),
  })
    .then(function (response) {
      if (!response.ok) {
        throw new Error("Could not update user status.");
      }

      loadDashboardData();
    })
    .catch(function (error) {
      console.log(error);
      alert("Could not update user status. Please try again.");
    });
});

document.querySelectorAll('input[type="search"]').forEach(function (input) {
  input.addEventListener("input", function () {
    const searchText = input.value.toLowerCase().trim();
    const section = input.closest("section");

    if (!section) return;

    section.querySelectorAll("tbody tr").forEach(function (row) {
      row.hidden = !row.textContent.toLowerCase().includes(searchText);
    });
  });
});

loadDashboardData();
