import { restaurants } from "./restaurants";
import { foodImages } from "./images";

export { foodImages as homeImages };

export const homeCategories = [
  { name: "Pastas", slug: "pastas", image: foodImages.pasta },
  { name: "Hamburguesas", slug: "hamburguesas", image: foodImages.burger },
  { name: "Pizzas", slug: "pizzas", image: foodImages.pizza },
  { name: "Cafeterías", slug: "cafeterias", image: foodImages.cafe },
  { name: "Brunch", slug: "brunch", image: foodImages.brunch },
  { name: "Postres", slug: "postres", image: foodImages.dessert },
] as const;

export const featuredRestaurants = restaurants.filter((restaurant) => restaurant.featured).slice(0, 3);
export const recommendedRestaurants = restaurants.filter((restaurant) => restaurant.recommended);
