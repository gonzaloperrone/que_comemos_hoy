import { markets } from "@/data/mock/markets";
import { recipes, type RecipeMock } from "@/data/mock/recipes";
import { normalizeSearchValue } from "@/lib/search";

export function getMarketsForRecipe(recipe: RecipeMock) {
  return markets.filter((market) =>
    market.products.some((product) =>
      recipe.ingredients.some((ingredient) => {
        const normalizedProduct = normalizeSearchValue(product);
        const normalizedIngredient = normalizeSearchValue(ingredient);
        return normalizedIngredient === normalizedProduct || normalizedIngredient.startsWith(`${normalizedProduct} `);
      }),
    ),
  );
}

export function getRecipesForMarket(products: readonly string[]) {
  const normalizedProducts = products.map(normalizeSearchValue);
  return recipes.filter((recipe) =>
    recipe.ingredients.some((ingredient) => {
      const normalizedIngredient = normalizeSearchValue(ingredient);
      return normalizedProducts.some((product) => normalizedIngredient === product || normalizedIngredient.startsWith(`${product} `));
    }),
  );
}
