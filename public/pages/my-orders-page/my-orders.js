const API = "http://localhost:3000";

const me = window.Auth && window.Auth.user;
const token = window.Auth && window.Auth.token;

let myOrders = [];

const getElement = (id) => document.querySelector("#" + id);

function formatPrice(price) {
  return "$" + Number(price).toFixed(2);
}

function formatDate(date) {
  return new Date(date).toDateString();
}

function getOrderCode(order) {
  return String(order.id).padStart(4, "0");
}

function updateSummary() {
  getElement("total-orders").textContent = myOrders.length;

  const totalSpent = myOrders.reduce(function (sum, order) {
    return sum + Number(order.totalAmount);
  }, 0);

  getElement("total-spent").textContent = formatPrice(totalSpent);
}

function displayOrders(orders) {
  const tbody = getElement("orders-body");

  tbody.innerHTML = orders
    .map(function (order) {
      return `
        <tr>
          <td class="px-5 py-4 font-mono text-xs text-slate-600">
            ${getOrderCode(order)}
          </td>

          <td class="px-5 py-4 font-semibold">
            ${order.productTitle}
          </td>

          <td class="px-5 py-4 text-right">
            ${order.quantity}
          </td>

          <td class="px-5 py-4 text-right">
            ${formatPrice(order.unitPrice)}
          </td>

          <td class="px-5 py-4 text-right font-semibold text-teal-900">
            ${formatPrice(order.totalAmount)}
          </td>

          <td class="px-5 py-4 text-right text-slate-600">
            ${formatDate(order.createdAt)}
          </td>
        </tr>
      `;
    })
    .join("");
}

function loadMyOrders() {
  fetch(API + "/orders?userId=" + me.id, {
    headers: {
      Authorization: "Bearer " + token,
    },
  })
    .then(function (response) {
      return response.json();
    })
    .then(function (data) {
      myOrders = data;
      myOrders.sort(function (a, b) {
        return b.id - a.id;
      });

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
      getElement("message").style.display = "block";
      getElement("orders-area").style.display = "none";
      getElement("message-text").textContent = error.message;
    });
}

loadMyOrders();
