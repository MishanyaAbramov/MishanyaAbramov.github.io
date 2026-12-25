import { categories, emptyResult, isValidSelection } from "./shared.js";
import { clearSelection, loadSelection, saveOrder, saveSelection } from "./storage.js";
import { loadDishes as fetchDishes } from "./menu.js";

let DISHES = [];
let catPrices = [0, 0, 0, 0, 0];
let currentCost = 0;
const result = emptyResult();
const byKeyword = {};
const form = document.querySelector("form");

function renderSummary() {
  categories.forEach((category) => {
    const element = document.querySelector(`#${category}.ord_inp`);
    if (!element) return;
    const dish = byKeyword[result[category]];
    element.textContent = dish ? dish.name : "Блюдо не выбрано";
  });

  const costBlock = document.querySelector("#costBlock");
  const cost = document.querySelector("#cost");
  if (costBlock && cost) {
    cost.textContent = `${currentCost} ₽`;
    costBlock.style.display = currentCost > 0 ? "block" : "none";
  }

  const holder = document.querySelector("#chosenDishes");
  if (!holder) return;
  holder.innerHTML = "";

  const selectedItems = categories.filter((category) => byKeyword[result[category]]);
  if (selectedItems.length === 0) {
    const message = document.createElement("p");
    message.append("Ничего не выбрано. Чтобы добавить блюда в заказ, перейдите на страницу ");
    const link = document.createElement("a");
    link.href = "order.html";
    link.textContent = "Собрать ланч";
    message.append(link, ".");
    holder.append(message);
  }

  categories.forEach((category) => {
    const dish = byKeyword[result[category]];
    if (!dish) return;
    const card = document.createElement("div");
    card.className = "card_out chosen";
    card.innerHTML = `
      <img class="food_img" src="${dish.image}" alt="${dish.name}">
      <div class="textholder">
        <p class="cost">${dish.price}₽</p>
        <p class="long_t">${dish.name}</p>
        <p class="weight">${dish.count}</p>
      </div>
      <button type="button" class="append remove">Удалить</button>
    `;
    card.querySelector(".remove").addEventListener("click", () => {
      result[category] = "";
      catPrices[categories.indexOf(category)] = 0;
      currentCost = catPrices.reduce((sum, price) => sum + price, 0);
      saveSelection({ result, catPrices, currentCost });
      renderSummary();
    });
    holder.appendChild(card);
  });
}

function restoreSelection() {
  const saved = loadSelection();
  if (saved) {
    Object.assign(result, saved.result || {});
    catPrices = Array.isArray(saved.catPrices) ? saved.catPrices : catPrices;
    currentCost = Number(saved.currentCost) || catPrices.reduce((sum, price) => sum + price, 0);
  }
  renderSummary();
}

function showNotification(text) {
  const existing = document.querySelector(".notification-overlay");
  if (existing) existing.remove();
  const template = document.querySelector("#notification-template");
  if (!template) return;
  const overlay = template.content.cloneNode(true).querySelector(".notification-overlay");
  overlay.querySelector(".notification-text").textContent = text;
  overlay.querySelector(".notification-btn").addEventListener("click", () => overlay.remove());
  document.body.appendChild(overlay);
}

function getSelectedItems() {
  return categories.map((category) => {
    const dish = byKeyword[result[category]];
    return dish ? {
      category,
      keyword: dish.keyword,
      name: dish.name,
      price: dish.price,
      count: dish.count,
    } : null;
  }).filter(Boolean);
}

function validateSelection() {
  if (isValidSelection(result)) return "";
  if (!result.drink) return "Выберите напиток";
  if (!result.mainDish && !result.salad) return "Выберите главное блюдо или салат";
  if (result.salad && !result.soup && !result.mainDish) return "Выберите суп или главное блюдо";
  return "Выберите допустимое комбо";
}

if (form) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const error = validateSelection();
    if (error) {
      showNotification(error);
      return;
    }

    const data = new FormData(form);
    const order = {
      items: getSelectedItems(),
      totalCost: currentCost,
      customer: {
        fullName: data.get("name"),
        email: data.get("email"),
        phone: data.get("phone"),
        subscribe: data.get("agreement") === "on",
      },
      delivery: {
        address: data.get("address"),
        type: data.get("time_del") === "choice_time" ? "by_time" : "now",
        time: data.get("delivery-time") || "",
      },
      comment: data.get("comment") || "",
    };

    if (!saveOrder(order)) {
      showNotification("Не удалось сохранить заказ. Попробуйте ещё раз.");
      return;
    }

    clearSelection();
    Object.assign(result, emptyResult());
    catPrices = [0, 0, 0, 0, 0];
    currentCost = 0;
    renderSummary();
    form.reset();
    showNotification("Заказ сохранён. Посмотреть его можно на странице «Заказы».");
  });

  form.addEventListener("reset", () => {
    setTimeout(() => {
      Object.assign(result, emptyResult());
      catPrices = [0, 0, 0, 0, 0];
      currentCost = 0;
      clearSelection();
      renderSummary();
    });
  });
}

async function initializeCheckout() {
  try {
    DISHES = await fetchDishes();
    DISHES.forEach((dish) => { byKeyword[dish.keyword] = dish; });
  } catch (error) {
    console.error("Unable to load dishes:", error);
    showNotification("Unable to load the menu. Please try again later.");
  }
  restoreSelection();
}


document.addEventListener("DOMContentLoaded", initializeCheckout);
