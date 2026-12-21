import { notFound } from "next/navigation";
import { AdminContentManager, type AdminEntry } from "@/components/features/admin/AdminContentManager";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { ModerationActions } from "@/components/features/admin/ModerationActions";
import { markets } from "@/data/mock/markets";
import { recipes } from "@/data/mock/recipes";
import { restaurants } from "@/data/mock/restaurants";

const sections = {
  restaurantes: { title: "Restaurantes", description: "Mantené la información, los platos y las fotografías de cada lugar.", kind: "restaurant" },
  recetas: { title: "Recetas", description: "Organizá ingredientes, pasos y consejos en una ficha clara.", kind: "recipe" },
  mercados: { title: "Mercados", description: "Actualizá comercios, productos y datos de contacto.", kind: "market" },
} as const;

type Section = keyof typeof sections;

function getEntries(section: Section): AdminEntry[] {
  if (section === "restaurantes") return restaurants.map((item) => ({ slug: item.slug, name: item.name, description: item.description, category: item.category, neighborhood: item.neighborhood, address: item.address, image: { src: item.image.src, alt: item.image.alt } }));
  if (section === "recetas") return recipes.map((item) => ({ slug: item.slug, name: item.name, description: item.description, category: item.category, image: { src: item.image.src, alt: item.image.alt }, detail: `${item.prepTime} · ${item.ingredients.length} ingredientes` }));
  return markets.map((item) => ({ slug: item.slug, name: item.name, description: item.description, category: item.category, neighborhood: item.neighborhood, address: item.address, image: { src: item.image.src, alt: item.image.alt }, detail: `${item.products.length} productos de muestra` }));
}

export default async function AdminSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (section === "resenas") return <ReviewsPage />;
  if (!(section in sections)) notFound();
  const key = section as Section;
  const content = sections[key];
  return <div className="mx-auto max-w-5xl space-y-5 pb-10">
    <header><p className="text-xs font-extrabold uppercase tracking-[0.14em] text-terracotta">Gestión de muestra</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight text-olive">{content.title}</h1><p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/70">{content.description}</p></header>
    <DemoNotice>Los cambios de esta pantalla son solo de demostración. No se guardan en el catálogo público.</DemoNotice>
    <AdminContentManager entries={getEntries(key)} kind={content.kind} title={content.title} />
  </div>;
}

function ReviewsPage() {
  const reviewItems = restaurants.flatMap((restaurant) => restaurant.reviews.map((review) => ({ ...review, restaurantName: restaurant.name })));
  return <div className="mx-auto max-w-5xl space-y-5 pb-10"><header><p className="text-xs font-extrabold uppercase tracking-[0.14em] text-terracotta">Revisión de comunidad</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight text-olive">Reseñas</h1><p className="mt-2 text-sm text-ink/70">Los mocks contienen opiniones ilustrativas, pero no estados de moderación ni reportes reales.</p></header><DemoNotice>Los botones son demostrativos; no publican ni cambian reseñas.</DemoNotice><section aria-label="Reseñas de demostración" className="space-y-3">{reviewItems.map((review) => <ReviewCard author={review.author} body={review.body} date={review.date} key={`${review.restaurantName}-${review.author}-${review.date}`} name={review.restaurantName} rating={review.rating} />)}</section><p className="rounded-2xl border border-border bg-muted p-4 text-sm text-ink/70">No hay una cola de denuncias en los datos mock, así que no se muestran casos ficticios.</p></div>;
}

function ReviewCard({ author, body, date, name, rating }: { author: string; body: string; date: string; name: string; rating: number }) {
  return <article className="rounded-2xl border border-border bg-surface p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-extrabold text-olive">{author}</p><p className="mt-1 text-xs text-ink/60">{name} · {date} · opinión ficticia</p></div><span aria-label={`${rating} de 5`} className="rounded-full bg-muted px-3 py-1 text-sm font-extrabold text-terracotta">★ {rating}/5</span></div><p className="mt-3 text-sm leading-relaxed text-ink/80">{body}</p><ModerationActions/></article>;
}
