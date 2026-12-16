const API = "http://localhost:3000";

const me = window.Auth && window.Auth.user;
const token = window.Auth && window.Auth.token;

let myOrders = [];

const getElement = (id) => document.querySelector("#" + id);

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

function formatDate(date) {
  if (!date) return "No date";
  return new Date(date).toDateString();
}

function showMessage(message, showLogin = false) {
  getElement("message").style.display = "block";
  getElement("orders-area").style.display = "none";
  getElement("message-text").textContent = message;
  if (showLogin) {
    getElement("message-link").style.display = "inline-block";
  }
}

function updateSummary() {
  getElement("total-orders").textContent = myOrders.length;
  const totalSpent = myOrders.reduce(function (sum, order) {
    return sum + Number(order.totalAmount || 0);
  }, 0);

  getElement("total-spent").textContent = formatPrice(totalSpent);
}

function displayOrders(orders) {
  const tbody = getElement("orders-body");
  if (orders.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="px-5 py-8 text-center text-slate-600">
          No matching orders found.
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
            #AT-${String(order.id).padStart(4, "0")}
          </td>
          <td class="px-5 py-4 font-semibold">
            ${escapeHTML(order.productTitle)}
            <p class="mt-1 text-xs font-normal text-slate-500">
              ${formatDate(order.createdAt)}
            </p>
          </td>
          <td class="px-5 py-4 text-right">
            ${escapeHTML(order.quantity)}
          </td>
          <td class="px-5 py-4 text-right">
            ${formatPrice(order.unitPrice)}
          </td>
          <td class="px-5 py-4 text-right font-semibold text-teal-900">
            ${formatPrice(order.totalAmount)}
          </td>
          <td class="px-5 py-4 text-right">
            <button
              type="button"
              data-order-id="${escapeHTML(order.id)}"
              class="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-50">
              Details
            </button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function loadMyOrders() {
  if (!me || !token) {
    showMessage("Please login to see your orders.", true);
    return;
  }
  fetch(API + "/orders?userId=" + encodeURIComponent(me.id), {
    headers: {
      Authorization: "Bearer " + token,
    },
  })
    .then(function (response) {
      if (!response.ok) throw new Error("Could not load your orders.");
      return response.json();
    })
    .then(function (data) {
      myOrders = data;
      getElement("message").style.display = "none";
      getElement("orders-area").style.display = "block";
      updateSummary();
      if (myOrders.length === 0) {
        getElement("table-area").style.display = "none";
        getElement("empty-state").style.display = "block";
      } else {
        getElement("table-area").style.display = "block";
        getElement("empty-state").style.display = "none";
        displayOrders(myOrders);
      }
    })
    .catch(function (error) {
      showMessage(error.message);
    });
}

const searchInput = getElement("order-search");

searchInput.addEventListener("input", function () {
  const searchText = searchInput.value.toLowerCase().trim();
  const filteredOrders = myOrders.filter(function (order) {
    return (
      String(order.id).includes(searchText) ||
      String(order.productTitle).toLowerCase().includes(searchText)
    );
  });

  displayOrders(filteredOrders);
});

document.addEventListener("click", function (event) {
  const button = event.target.closest("button[data-order-id]");
  if (!button) return;
  const orderId = button.dataset.orderId;
  const order = myOrders.find(function (item) {
    return String(item.id) === String(orderId);
  });

  if (!order) return;
  alert(
    "Order ID: AT-" +
      String(order.id).padStart(4, "0") +
      "\nProduct: " +
      order.productTitle +
      "\nQuantity: " +
      order.quantity +
      "\nUnit Price: " +
      formatPrice(order.unitPrice) +
      "\nTotal: " +
      formatPrice(order.totalAmount) +
      "\nDate: " +
      formatDate(order.createdAt),
  );
});

loadMyOrders();
