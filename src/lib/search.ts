import { markets } from "@/data/mock/markets";
import { recipes } from "@/data/mock/recipes";
import { restaurants } from "@/data/mock/restaurants";

export type SearchScope = "todos" | "restaurantes" | "recetas" | "mercados";

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es-UY")
    .trim();
}

function matchesQuery(query: string, values: readonly string[]) {
  const searchableText = normalize(values.join(" "));
  const terms = normalize(query).split(/\s+/).filter(Boolean);

  return terms.length > 0 && terms.every((term) => searchableText.includes(term));
}

export function searchMockContent(query: string) {
  return {
    restaurants: restaurants.filter((restaurant) =>
      matchesQuery(query, [
        restaurant.name,
        restaurant.description,
        restaurant.category,
        restaurant.neighborhood,
        restaurant.priceLevel,
        ...restaurant.dishes,
        ...restaurant.ingredients,
        ...restaurant.tags,
      ]),
    ),
    recipes: recipes.filter((recipe) =>
      matchesQuery(query, [
        recipe.name,
        recipe.description,
        recipe.category,
        recipe.prepTime,
        ...recipe.ingredients,
        ...recipe.tags,
      ]),
    ),
    markets: markets.filter((market) =>
      matchesQuery(query, [
        market.name,
        market.description,
        market.category,
        ...market.products,
        ...market.tags,
      ]),
    ),
  };
}

export function normalizeSearchValue(value: string) {
  return normalize(value);
}
