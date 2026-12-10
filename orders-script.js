const ORDERS_KEY = "successfulOrders";
const ordersList = document.querySelector("#ordersList");

function cloneTemplate(id) {
  const tpl = document.getElementById(id);
  if (!tpl) throw new Error(`Шаблон #${id} не найден`);
  return tpl.content.firstElementChild.cloneNode(true);
}

function loadOrders() {
  try {
    const parsed = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.warn("Не удалось прочитать заказы:", e);
    return [];
  }
}

function saveOrders(orders) {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

function formatDate(value) {
  return new Date(value).toLocaleString("ru-RU", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function deliveryText(order) {
  return order.delivery?.type === "by_time" && order.delivery.time
    ? `К ${order.delivery.time}`
    : "Как можно скорее (с 7:00 до 23:00)";
}

function compositionText(order) {
  return order.items?.map((i) => i.name).join(", ") || "Нет блюд";
}

function orderCost(order) {
  return order.totalCost ?? 0;
}

function notify(text, isError = false) {
  const el = document.createElement("div");
  el.className = "toast" + (isError ? " toast--error" : "");
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function openModal(title, content, actions = []) {
  const overlay = cloneTemplate("modalTemplate");

  overlay.querySelector(".modal__title").textContent = title;
  overlay.querySelector(".modal__content").append(content);

  const actionsBox = overlay.querySelector(".modal__actions");
  actions.forEach(({ text, className = "", onClick }) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = className;
    btn.textContent = text;
    btn.addEventListener("click", onClick);
    actionsBox.append(btn);
  });

  const close = () => overlay.remove();
  overlay.querySelector(".modal__close").addEventListener("click", close);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });
  document.body.append(overlay);
  return { overlay, close };
}

function showDetails(order) {
  const content = cloneTemplate("detailsTemplate");

  const items = order.items?.length
    ? order.items.map((i) => `${i.name} — ${i.price} ₽ (${i.count})`).join("\n")
    : "Нет блюд";

  content.querySelector('[data-field="items"]').textContent = items;
  content.querySelector('[data-field="fullName"]').textContent =
    order.customer?.fullName || "—";
  content.querySelector('[data-field="phone"]').textContent =
    order.customer?.phone || "—";
  content.querySelector('[data-field="email"]').textContent =
    order.customer?.email || "—";
  content.querySelector('[data-field="address"]').textContent =
    order.delivery?.address || "—";
  content.querySelector('[data-field="delivery"]').textContent =
    deliveryText(order);
  content.querySelector('[data-field="comment"]').textContent =
    order.comment || "—";

  const modal = openModal("Подробнее о заказе", content, [
    { text: "Ок", onClick: () => modal.close() },
  ]);
}

function editOrder(order, reload) {
  const form = cloneTemplate("editOrderTemplate");

  form.elements.fullName.value = order.customer?.fullName || "";
  form.elements.email.value = order.customer?.email || "";
  form.elements.phone.value = order.customer?.phone || "";
  form.elements.address.value = order.delivery?.address || "";
  form.elements.type.value = order.delivery?.type || "now";
  form.elements.time.value = order.delivery?.time || "";
  form.elements.comment.value = order.comment || "";

  const timeInput = form.elements.time;
  const syncTime = () => {
    const isByTime = form.elements.type.value === "by_time";
    timeInput.disabled = !isByTime;
    if (!isByTime) timeInput.value = "";
  };
  form.elements.type.addEventListener("change", syncTime);
  syncTime();

  const modal = openModal("Редактирование заказа", form, [
    { text: "Отмена", onClick: () => modal.close() },
    {
      text: "Сохранить",
      className: "primary",
      onClick: () => {
        if (!form.reportValidity()) return;

        const data = new FormData(form);
        const type = data.get("type");
        const time = data.get("time");

        if (type === "by_time" && !time) {
          notify("Укажите время доставки", true);
          return;
        }

        const orders = loadOrders();
        const idx = orders.findIndex((o) => o.id === order.id);
        if (idx === -1) {
          notify("Заказ не найден", true);
          modal.close();
          return;
        }

        orders[idx] = {
          ...orders[idx],
          customer: {
            ...orders[idx].customer,
            fullName: data.get("fullName"),
            email: data.get("email"),
            phone: data.get("phone"),
          },
          delivery: {
            ...orders[idx].delivery,
            address: data.get("address"),
            type,
            time: type === "by_time" ? time : "",
          },
          comment: data.get("comment") || "",
        };

        try {
          saveOrders(orders);
        } catch (e) {
          notify("Не удалось сохранить изменения", true);
          return;
        }

        modal.close();
        notify("Заказ успешно изменён");
        reload();
      },
    },
  ]);
}

function confirmDelete(order, reload) {
  const content = document.createElement("p");
  content.textContent = `Удалить заказ от ${formatDate(order.createdAt)}? Действие необратимо.`;

  const modal = openModal("Удаление заказа", content, [
    { text: "Отмена", onClick: () => modal.close() },
    {
      text: "Да",
      className: "danger",
      onClick: () => {
        try {
          saveOrders(loadOrders().filter((o) => o.id !== order.id));
        } catch (e) {
          notify("Не удалось удалить заказ", true);
          return;
        }
        modal.close();
        notify("Заказ успешно удалён");
        reload();
      },
    },
  ]);
}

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
