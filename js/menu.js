const MENU_URL = new URL("../data/dishes.json", import.meta.url);

export async function loadDishes() {
  const response = await fetch(MENU_URL);
  if (!response.ok) {
    throw new Error(`Unable to load menu: ${response.status}`);
  }
  return response.json();
}
