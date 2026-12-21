import { ImageWithFallback } from "@/components/ui/ImageWithFallback";

type GalleryImage = { src: string; alt: string };

export function PhotoGallery({ images, label }: { images: readonly GalleryImage[]; label: string }) {
  if (images.length === 0) return <div aria-label={`No hay fotografías disponibles de ${label}`} className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-3xl border border-border bg-muted px-5 text-center text-olive sm:aspect-[5/3]" role="img"><svg aria-hidden="true" className="h-9 w-9 text-terracotta" fill="none" viewBox="0 0 24 24"><path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5v10a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-10Z" stroke="currentColor" strokeWidth="1.5" /><circle cx="9" cy="10" r="1.5" stroke="currentColor" strokeWidth="1.5" /><path d="m5 17 4.5-4 3 2.5 2.5-2 4 3.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" /></svg><span className="text-sm font-semibold">Fotografías no disponibles</span></div>;

  return (
    <div aria-label={`Fotografías de ${label}`} className="grid gap-2 sm:grid-cols-[1.5fr_1fr]" role="group">
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-cream sm:aspect-[5/4]">
        <ImageWithFallback alt={`${images[0].alt}. Fotografía ilustrativa de demostración.`} className="object-cover" fill preload sizes="(max-width: 639px) 92vw, 55vw" src={images[0].src} />
        <span className="absolute bottom-3 left-3 rounded-full bg-surface/95 px-3 py-1.5 text-xs font-bold text-olive">Foto ilustrativa · demo</span>
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
          {images.slice(1, 3).map((image, index) => (
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-cream sm:aspect-auto sm:min-h-28" key={`${image.src}-${index}`}>
              <ImageWithFallback alt={`${image.alt}. Fotografía ilustrativa de demostración.`} className="object-cover" fill sizes="(max-width: 639px) 44vw, 28vw" src={image.src} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
