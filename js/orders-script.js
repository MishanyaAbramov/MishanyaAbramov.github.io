import { loadOrders } from "./storage.js";
import {
  cloneTemplate,
  compositionText,
  confirmDelete,
  deliveryText,
  editOrder,
  formatDate,
  orderCost,
  showDetails,
} from "./orders-actions.js";

const ordersList = document.querySelector("#ordersList");

function renderOrders() {
  const allOrders = loadOrders().sort(
    (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
  );

  ordersList.replaceChildren();

  if (!allOrders.length) {
    ordersList.append(cloneTemplate("emptyOrdersTemplate"));
    return;
  }

  const numberById = new Map(allOrders.map((o, i) => [o.id, i + 1]));

  const displayOrders = [...allOrders].reverse();

  displayOrders.forEach((order) => {
    const article = cloneTemplate("orderCardTemplate");

    article.querySelector('[data-field="title"]').textContent =
      `Заказ №${numberById.get(order.id)}`;
    article.querySelector('[data-field="date"]').textContent = formatDate(
      order.createdAt,
    );
    article.querySelector('[data-field="composition"]').textContent =
      compositionText(order);
    article.querySelector('[data-field="cost"]').textContent =
      `${orderCost(order)} ₽`;
    article.querySelector('[data-field="delivery"]').textContent =
      deliveryText(order);

    article
      .querySelector('[data-action="details"]')
      .addEventListener("click", () => showDetails(order));
    article
      .querySelector('[data-action="edit"]')
      .addEventListener("click", () => editOrder(order, renderOrders));
    article
      .querySelector('[data-action="delete"]')
      .addEventListener("click", () => confirmDelete(order, renderOrders));

    ordersList.append(article);
  });
}

document.addEventListener("DOMContentLoaded", renderOrders);
