export const categories = ["soup", "mainDish", "salad", "drink", "dessert"];

export function emptyResult() {
  return {
    soup: "",
    mainDish: "",
    salad: "",
    drink: "",
    dessert: "",
  };
}

export function isValidSelection(selection) {
  const has = (category) => Boolean(selection[category]);

  return (
    has("drink") &&
    (has("mainDish") || has("salad")) &&
    (!has("salad") || has("soup") || has("mainDish"))
  );
}
