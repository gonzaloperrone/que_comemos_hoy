"use client";

import { useState } from "react";

export type RecipeIngredientDetail = {
  name: string;
  amount: string;
  unit: string;
};

export function IngredientChecklist({ ingredients }: { ingredients: readonly RecipeIngredientDetail[] }) {
  const [checked, setChecked] = useState<readonly string[]>([]);

  function toggle(name: string) {
    setChecked((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name]);
  }

  return (
    <div>
      <ul className="mt-4 divide-y divide-border">
        {ingredients.map((ingredient) => {
          const isChecked = checked.includes(ingredient.name);
          return (
            <li className="py-3" key={ingredient.name}>
              <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm">
                <input checked={isChecked} className="h-5 w-5 accent-terracotta" onChange={() => toggle(ingredient.name)} type="checkbox" />
                <span className={`min-w-0 flex-1 ${isChecked ? "text-ink/50 line-through" : "text-ink"}`}>{ingredient.name}</span>
                <span className="shrink-0 font-semibold text-terracotta">{ingredient.amount} {ingredient.unit}</span>
              </label>
            </li>
          );
        })}
      </ul>
      <p aria-live="polite" className="mt-3 text-xs text-ink/60">Marcados en esta vista: {checked.length} de {ingredients.length}. No se guarda esta lista.</p>
    </div>
  );
}
