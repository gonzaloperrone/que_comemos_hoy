# DESIGN_SYSTEM.md — Sistema visual

## 1. Principio de marca

La interfaz debe conservar la identidad existente de Qué comemos hoy: cálida, cercana, gastronómica y amigable.

**No rediseñar la marca desde cero.** El logo original de Luciana debe utilizarse cuando se proporcione el archivo. Hasta entonces, usar un wordmark/mockup tipográfico temporal, fácilmente reemplazable.

## 2. Paleta inicial

Los códigos son aproximaciones basadas en la descripción de la marca y deben verificarse contra el logo original antes de considerarse definitivos.

| Token | Hex aproximado | Uso |
|---|---|---|
| Olive | `#596344` | Verde oliva principal, navegación y CTA |
| Cream | `#F5F0E5` | Fondo cálido |
| Terracotta | `#925A3F` | Acentos y detalles con contraste accesible |
| Sage | `#676D51` | Verde secundario con contraste accesible |
| Ink | `#302F29` | Texto principal |
| Surface | `#FFFCF7` | Tarjetas y superficies |
| Border | `#E6DFD2` | Bordes suaves |

No introducir rojo tomate, negro puro ni mostaza como paleta de marca. Los colores adicionales solo se permiten para estados semánticos accesibles y con moderación.

## 2.1 Temas

La interfaz ofrece tema claro, oscuro y sistema. El tema claro conserva el fondo crema, las superficies claras y los acentos de marca. El tema oscuro usa fondo verde carbón (`#19241F`), superficies verde oscuro (`#24332C`), texto crema (`#F1EDDF`) y acentos aclarados de oliva (`#B5C19C`), terracota (`#D6A080`) y verde secundario (`#A8B197`).

Los componentes deben usar los tokens CSS de marca en lugar de colores fijos para fondos, texto y bordes. `on-brand` indica el texto que aparece sobre superficies de acento. `muted` identifica una superficie secundaria suave. La preferencia del usuario se guarda localmente; sistema sigue `prefers-color-scheme`.

## 3. Tipografía

- Manrope como primera opción para títulos, navegación y texto.
- DM Sans puede usarse para texto auxiliar si hay una razón visual concreta.
- Mantener jerarquía tipográfica clara.
- Priorizar legibilidad móvil.

## 4. Forma y superficies

- Tarjetas con radios redondeados consistentes.
- Botones cómodos para touch.
- Sombras suaves y discretas.
- Bordes sutiles.
- Espaciado generoso, sin desperdiciar espacio en móvil.
- Evitar estética excesivamente corporativa o de delivery.

## 5. Dirección visual

- Mobile First.
- Fotografías gastronómicas reales/protagonistas.
- Equilibrio entre fotografía e información.
- Tarjetas limpias con datos útiles.
- Iconografía simple y consistente.
- Evitar sobrecargar con badges, sombras o animaciones.

## 6. Componentes base

Definir y reutilizar:
- Button (primary, secondary, ghost).
- Input y SearchInput.
- Badge.
- Card.
- RatingStars.
- PriceLabel.
- LocationLabel.
- RestaurantCard.
- DishCard.
- ReviewCard.
- CategoryCard.
- Header, MobileNavigation y Footer.
- EmptyState y LoadingSkeleton.

No construir todos los componentes si no se usan en una pantalla real.

## 7. Responsive

- Diseñar primero a 360–390px.
- Probar tablet y desktop.
- Header móvil compacto y navegación táctil.
- Filtros móviles en drawer o panel desplegable.
- Grids adaptables.
- Evitar overflow horizontal.
- Mantener objetivos táctiles cómodos.

## 8. Imágenes y marca

- No usar logos de terceros como marca.
- No inventar el logo original.
- Usar un wordmark temporal hasta recibir el recurso original.
- Usar imágenes de muestra solo como contenido demo; reemplazables desde un único lugar.
- Añadir textos alternativos.

## 9. Tono e idioma de interfaz

Toda la interfaz debe estar en español, con lenguaje de Uruguay, cercano y natural. Esto incluye el panel administrativo y cada texto de interacción: navegación, formularios, filtros, estados, validaciones, errores, confirmaciones, notificaciones, ayudas e instrucciones. El panel debe poder usarse sin saber inglés ni manejar conceptos técnicos.

Los nombres internos de código, tablas, columnas, funciones y políticas de base de datos pueden mantenerse en inglés; los textos visibles deben explicarlos en español cuando sea necesario.

## 9. Tono de interfaz

Español de Uruguay, cercano y natural:
- “¿Qué tenés ganas de comer hoy?”
- “Explorá lugares”
- “Ver restaurante”
- “Recomendado por Qué comemos hoy”
- “Dejá tu opinión”

Evitar lenguaje excesivamente formal o español neutro artificial.
