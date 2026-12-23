import Link from "next/link";
import { CategoryCard } from "@/components/features/categories/CategoryCard";
import { homeCategories } from "@/data/mock/home";

export const metadata = {
  title: "Categorías gastronómicas | Qué comemos hoy",
  description: "Explorá todas las categorías gastronómicas disponibles en Qué comemos hoy.",
};

export default function CategoriesPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-20 pt-7 sm:px-8 sm:pt-10 lg:px-10">
      <Link className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-bold text-olive hover:bg-muted focus-visible:outline-offset-2" href="/">
        <span aria-hidden="true" className="mr-2">←</span> Volver al inicio
      </Link>
      <header className="mb-6 mt-3 border-b border-border pb-5 sm:mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-terracotta">Explorá a tu manera</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-olive sm:text-4xl">Todas las categorías</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/70 sm:text-base">Elegí una categoría para encontrar restaurantes, recetas y otros contenidos relacionados.</p>
      </header>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {homeCategories.map((category) => <CategoryCard className="w-auto" key={category.slug} {...category} />)}
      </div>
    </div>
  );
}
