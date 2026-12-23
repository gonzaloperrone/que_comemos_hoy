# PROJECT_SPEC.md — Especificación funcional

## 1. Visión

Qué comemos hoy es una guía gastronómica digital que ayuda a las personas a decidir dónde comer en Uruguay. Permite descubrir restaurantes por plato, categoría y ubicación, consultar información útil y conocer recomendaciones editoriales basadas en experiencias visitadas.

No es una aplicación de delivery ni un sistema de reservas propio en su primera versión.

## 2. Audiencias y roles

### Visitante
- Explora el catálogo.
- Busca restaurantes y platos.
- Consulta fichas, dirección, horarios y precios informativos.
- Ve recomendaciones editoriales.
- Puede iniciar registro o sesión.

### Usuario registrado (fase posterior)
- Envía y administra sus propias reseñas; antes de mostrarse públicamente deben pasar por moderación administrativa.
- Adjunta fotos a reseñas.
- Asocia una reseña a uno o más platos probados cuando corresponda.
- Guarda restaurantes favoritos.
- Denuncia contenido.

En el prototipo visual, el acceso y el estado de miembro se simulan localmente para revisar la interfaz; no verifican identidad ni habilitan seguridad real. Los favoritos de demostración solo se activan en ese estado visual. La contraseña no se almacena; solo se conserva el nombre, correo y fecha de registro de muestra.

### Administrador
- Administra restaurantes, platos, categorías, precios y recomendaciones.
- Crea, edita, publica y archiva restaurantes, recetas y mercados.
- Modera reseñas y denuncias.
- Gestiona contenido editorial.

En la fase visual, los roles se representan mediante pantallas de demostración; no hay control de acceso real.

En una fase futura habrá dos cuentas administrativas individuales, Gonzalo y Luciana, con los mismos permisos. No crear cuentas ni credenciales ahora; el backend asignará el rol cuando se integre Supabase.

### PWA administrativa futura

- La web pública seguirá disponible normalmente desde el navegador y no requerirá instalar ninguna aplicación.
- El panel administrativo podrá instalarse en Windows como PWA y abrirse en una ventana independiente.
- Tendrá nombre, ícono y acceso directo propios: **Qué comemos hoy – Administración**.
- Al abrirla, llevará directamente al panel `/admin`.
- Gonzalo y Luciana usarán cuentas individuales de administrador; la sesión segura se conservará entre aperturas mientras siga vigente y se solicitará autenticación nuevamente cuando caduque.
- El servidor verificará la autorización administrativa. La PWA reutilizará este proyecto Next.js y la misma base Supabase; no será una aplicación ni un backend independientes.
- Esta es una decisión de producto futura: no implementar la PWA ni conectar Supabase durante la etapa visual actual.

## 3. Principios editoriales y de confianza

- El catálogo inicial será seleccionado y administrado por la creadora.
- “Recomendado por Qué comemos hoy” se reserva para lugares que la creadora haya visitado y recomendado.
- Las opiniones de la comunidad se muestran separadas de las recomendaciones editoriales.
- Los restaurantes no pueden comprar una recomendación editorial.
- Los espacios patrocinados futuros deben estar claramente etiquetados.
- Los precios son informativos y deben mostrar fecha de actualización y, cuando sea posible, origen.
- No afirmar que una visita o reseña está verificada si no existe un mecanismo real de verificación.

## 3.1 Idioma de la interfaz

- Toda la interfaz visible debe estar en español, usando lenguaje claro y natural para Uruguay.
- El panel administrativo debe poder usarse sin conocimientos técnicos ni de inglés. Menús, botones, formularios, etiquetas, campos, filtros, estados, validaciones, errores, confirmaciones, notificaciones, ayudas e instrucciones se muestran en español.
- Los nombres internos de tablas, columnas, funciones, políticas y código pueden seguir en inglés para mantener convenciones técnicas consistentes; no se exponen sin explicación en español.

## 4. Alcance de la fase visual

### Incluido
- Diseño responsive Mobile First.
- Header y navegación móvil/desktop.
- Página de inicio.
- Exploración y resultados de búsqueda.
- Búsqueda por nombre de restaurante o plato.
- Filtros visuales por categoría, barrio y rango de precio.
- Página de categoría.
- Ficha de restaurante.
- Sección de platos y precios de ejemplo.
- Calificación y reseñas de ejemplo.
- Recomendados y colecciones editoriales.
- Pantallas visuales de registro e inicio de sesión.
- Pantalla visual de cuenta/favoritos.
- Panel administrativo de demostración.
- Navegación entre pantallas.
- Estados vacíos, carga simulada y mensajes de interacción cuando aporten valor.
- Datos mock centralizados y marcados como ficticios.

### Excluido de esta fase
- Supabase o cualquier backend persistente.
- Registro/inicio de sesión real.
- Google OAuth real.
- Persistencia real de favoritos.
- Publicación real de reseñas o fotos.
- Moderación real.
- CRUD real de restaurantes.
- Geolocalización real o cálculo real de distancias.
- Integración de mapas/API de Google Maps.
- Pagos, suscripciones, reservas y pedidos.
- Notificaciones push.

No simular que una acción se guardó realmente. Si se muestra una interacción de demostración, comunicar que es una vista de prueba.

## 5. Mapa del sitio

- `/` — Inicio
- `/explorar` — Búsqueda y catálogo
- `/categorias/[slug]` — Restaurantes de una categoría
- `/restaurantes/[slug]` — Ficha del restaurante
- `/recomendados` — Recomendaciones editoriales
- `/recomendados/[slug]` — Colección o detalle editorial (si el diseño lo necesita)
- `/cuenta` — Acceso visual a ingreso, registro y opciones de usuario
- `/login` — Acceso visual
- `/registro` — Registro visual
- `/mi-cuenta` — Datos personales de la sesión visual de demostración
- `/favoritos` — Colección de favoritos del miembro de demostración, filtrable por tipo
- `/admin` — Dashboard de demostración
- `/admin/restaurantes` — Gestión visual de restaurantes
- `/admin/recetas` — Gestión visual de recetas
- `/admin/mercados` — Gestión visual de mercados
- `/admin/resenas` — Moderación visual de reseñas

Evitar crear rutas redundantes. Si una pantalla puede ser un estado o filtro de otra ruta sin perjudicar la experiencia, preferir la solución simple.

## 6. Inicio

Orden recomendado:
1. Header.
2. Hero con mensaje “¿Qué tenés ganas de comer hoy?” y buscador destacado.
3. Accesos a categorías populares.
4. Restaurantes cerca de vos (demo; no afirmar cercanía real).
5. Recomendados por Qué comemos hoy.
6. Lugares para descubrir / incorporaciones recientes.
7. CTA editorial para descubrir restaurantes del catálogo; no abre solicitudes públicas de alta.
8. Footer.

## 7. Explorar y búsqueda

- Campo que acepte nombre de restaurante o plato.
- Filtros por categoría, barrio y rango de precio.
- Orden visual por relevancia, valoración de ejemplo o precio cuando existan datos mock.
- En móvil, filtros mediante drawer o panel desplegable cómodo.
- En desktop, filtros laterales o barra horizontal según el layout.
- Mantener el estado de búsqueda de forma comprensible; usar query params si resulta simple y útil.
- Los resultados deben mostrar tarjetas consistentes.

## 8. Ficha de restaurante

Mostrar:
- Nombre, categoría y barrio.
- Galería fotográfica.
- Descripción.
- Dirección y horarios (demo).
- Enlaces visuales de Instagram, WhatsApp y cómo llegar (no usar URLs inventadas como si fueran reales).
- Platos, descripción y precio de ejemplo.
- Fecha de actualización del precio.
- Promedio y cantidad de reseñas de ejemplo.
- Opiniones de usuarios de demostración.
- CTA para dejar una reseña (redirige a login visual en esta fase).
- Distintivo editorial “Recomendado por Qué comemos hoy” solo en datos mock marcados como recomendados.

## 9. Reseñas — comportamiento objetivo futuro

- Requiere cuenta registrada.
- Registro con email/contraseña y Google.
- Una reseña no eliminada por usuario y restaurante. Para cambiarla, el usuario debe eliminarla y crear otra.
- Calificación de 1 a 5.
- Texto y fotos opcionales.
- Asociación opcional con plato(s) probados.
- Fecha de publicación.
- El usuario puede crear y eliminar sus reseñas, pero no editarlas; la eliminación conserva un registro interno no público.
- Otros usuarios pueden denunciar.
- Todas las reseñas y sus fotografías pasan por moderación administrativa antes de ser visibles públicamente.
- La reseña no se considera visita verificada por defecto.
- En el prototipo, mostrar datos ficticios y un formulario demostrativo sin persistencia.

## 10. Diseño responsive

### Mobile
- Prioridad principal.
- Navegación clara y controles táctiles.
- Una columna en resultados cuando el ancho lo requiera; grids de dos columnas para tarjetas compactas cuando sea legible.
- Filtros en drawer/panel.
- Imágenes con proporciones consistentes.
- Evitar texto pequeño y controles difíciles de tocar.

### Desktop
- Header completo.
- Ancho máximo de contenido.
- Grid de tarjetas de 2–4 columnas según viewport.
- Filtros laterales cuando mejoren la exploración.
- Aprovechar espacio sin estirar excesivamente las líneas de texto.

## 11. Criterios de aceptación de la fase visual

- Todas las rutas principales se pueden navegar.
- El layout funciona en móvil, tablet y desktop.
- No hay overflow horizontal a 360px de ancho.
- Los controles tienen estados hover/focus/disabled cuando aplique.
- El teclado permite navegar formularios y menús.
- Las imágenes tienen alt text significativo.
- No hay errores de TypeScript, lint o build.
- Los datos ficticios están identificados en código y/o interfaz de demostración.
- No se presentan operaciones mock como persistidas.
- El visitante no puede guardar favoritos; el estado de miembro de demostración puede guardar favoritos localmente y por cuenta visual, sin sincronización real.
- Las búsquedas no se registran ni se almacenan.
- Componentes compartidos se reutilizan.
- La paleta respeta `DESIGN_SYSTEM.md`.
