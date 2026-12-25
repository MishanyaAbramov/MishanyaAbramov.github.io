const SELECTION_KEY = "selectedDishes";
const ORDERS_KEY = "successfulOrders";

export function loadSelection() {
  try {
    const saved = localStorage.getItem(SELECTION_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch (error) {
    console.warn("Unable to read saved selection:", error);
    return null;
  }
}

export function saveSelection(selection) {
  localStorage.setItem(SELECTION_KEY, JSON.stringify(selection));
}

export function clearSelection() {
  localStorage.removeItem(SELECTION_KEY);
}

export function loadOrders() {
  try {
    const saved = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.warn("Unable to read saved orders:", error);
    return [];
  }
}

export function saveOrders(orders) {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

export function saveOrder(order) {
  try {
    const orders = loadOrders();
    orders.push({
      id: `order_${Date.now()}_${Math.random().toString(16).slice(2)}`,
      createdAt: new Date().toISOString(),
      ...order,
    });
    saveOrders(orders);
    return true;
  } catch (error) {
    console.error("Unable to save order:", error);
    return false;
  }
}
