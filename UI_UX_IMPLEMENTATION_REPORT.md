# Informe de refinamiento final UI/UX

## Dirección visual y tokens

La identidad mantiene el verde como color principal en ambos temas. Los componentes consumen variables centralizadas desde `globals.css`.

| Token | Claro | Oscuro |
|---|---|---|
| Fondo general | `#F6F8F4` | `#101D16` |
| Superficie | `#FFFFFF` | `#192A20` |
| Superficie secundaria | `#F0F4ED` | `#203529` |
| Superficie elevada | `#F8FAF7` | `#263B2D` |
| Oliva / acción | `#536B4C` | `#617A58` |
| Verde profundo | `#40563D` | `#385440` |
| Salvia | `#B8C8AE` | `#829778` |
| Texto principal | `#263328` | `#F2F0E6` |
| Borde | `#E0E7DD` | `#304438` |
| Terracota | `#C98263` | `#D38B6D` |
| Texto sobre terracota | `#1D2A20` | `#101D16` |

En oscuro, las clases de texto oliva/profundo pasan a crema para evitar títulos verdes con contraste bajo. Los botones terracota usan texto oscuro contrastado. El fondo claro se mantiene blanco y marfil, con arena y salvia en detalles puntuales.

## Cambios realizados

- **Portada:** el hero conserva su jerarquía y fotografía; Recomendados queda integrado sobre el fondo general, sin contenedor exterior. El CTA final también es una sección abierta con separador, y su botón mantiene «Explorá lugares» en una línea.
- **Categorías:** cinco categorías existentes se muestran en un carrusel móvil con `scroll-snap`, gesto táctil, sin autoplay y con una tarjeta siguiente parcialmente visible. Desde escritorio se muestran en grilla. «Ver todas las categorías» lleva a la nueva ruta `/categorias`, que presenta las seis categorías mock actuales. No se modificó el esquema ni se inventaron categorías.
- **Botones:** añadí variantes reutilizables primaria, secundaria, terciaria y de icono en `Button.tsx`; se usan en la búsqueda de portada, CTA, acceso a categorías y selector de tema. Mantienen área táctil mínima de 44 px, foco visible y transiciones breves.
- **Tema:** el header usa una sola instancia del botón. Conserva `button`, un solo `onClick`, el estado compartido de `ThemeProvider`, almacenamiento local y preferencia del sistema cuando no hay elección guardada. Se evita que la sincronización inicial posterior a hidratación revierta una elección reciente.
- **Tarjetas y medios:** siguen compactas en móvil y con superficie clara en tema claro. `ImageWithFallback` muestra un placeholder verde suave mientras carga, conserva dimensiones y muestra el placeholder gastronómico si falla. El corazón de favoritos mantiene su operación Supabase real y muestra un indicador solo mientras la petición está activa.
- **Accesibilidad y movimiento:** se mantienen los focos visibles, controles táctiles y `prefers-reduced-motion`; el shimmer de fotografía solo aparece durante la carga.
- **Cuenta:** conserva el skeleton de carga y feedback de guardado de perfil de la etapa anterior. No cambié autenticación, sesión, perfiles, roles, RLS ni protección administrativa.

## Archivos modificados o añadidos en esta etapa

- `src/app/globals.css`
- `src/app/page.tsx`
- `src/app/categorias/page.tsx` (nuevo)
- `src/app/admin/page.tsx`
- `src/app/mercados/[slug]/page.tsx`
- `src/app/recetas/[slug]/page.tsx`
- `src/components/features/activity/FavoriteButton.tsx`
- `src/components/features/admin/AdminContentManager.tsx`
- `src/components/features/categories/CategoryCard.tsx`
- `src/components/features/restaurants/RestaurantCard.tsx`
- `src/components/features/search/SearchBar.tsx`
- `src/components/layout/SiteHeader.tsx`
- `src/components/layout/ThemeProvider.tsx`
- `src/components/layout/ThemeSelector.tsx`
- `src/components/ui/Button.tsx` (nuevo)
- `src/components/ui/ImageWithFallback.tsx`
- `src/data/mock/home.ts`

Los cambios anteriores de tarjetas móviles, navegación de Cuenta y Cuenta siguen vigentes según se detalla en el informe previo y se preservan.

## Verificaciones

- `npm.cmd run typecheck`: correcto.
- `npm.cmd run lint`: correcto.
- `npm.cmd run build -- --webpack`: correcto; se generó `/categorias` junto con las rutas existentes.
- `git diff --check`: sin errores de whitespace; Git muestra avisos habituales de conversión LF/CRLF.

## Validaciones visuales pendientes

No hay Playwright, Puppeteer ni navegador automatizable instalado en este entorno, y no tengo un teléfono físico conectado. No afirmo haber probado capturas a 360, 375, 390 o 430 px, tablet/escritorio, ni haber verificado el toque real. Queda pendiente revisar ambos temas, el scroll-snap, el CTA y persistencia del tema con emulación/navegador o dispositivo. Tampoco se probaron operaciones contra una cuenta QA de Supabase.

Las listas públicas actuales usan datos mock sin carga asíncrona; por eso no agregué spinners decorativos a restaurantes, recetas o mercados. Las imágenes sí muestran placeholder de carga porque su carga es una operación real del navegador.
