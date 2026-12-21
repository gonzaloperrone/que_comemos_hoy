# DATABASE.md — Modelo de datos previsto

Este documento define el modelo conceptual futuro. **No crear tablas ni conectar Supabase durante la fase visual.**

## Entidades

### profiles
- id (UUID, referencia a auth.users)
- first_name (obligatorio)
- last_name (obligatorio)
- created_at
- updated_at

No guardar el rol en una fila editable del perfil. El correo y los credenciales siguen en `auth.users`.

### public_profiles
- user_id (PK/FK a profiles.id y auth.users.id, ON DELETE CASCADE)
- display_name (nombre que la persona acepta mostrar en público)
- avatar_path (opcional, Storage)
- created_at / updated_at

Contiene solo campos aprobados para exposición pública; no guardar aquí correo ni nombre legal por defecto.

### user_roles
- user_id (PK/FK a profiles.id, ON DELETE CASCADE)
- role (`user`, `admin`)
- granted_at, granted_by (opcional para la asignación inicial controlada)
- Los usuarios no pueden asignarse ni cambiar este rol desde el cliente.

### restaurants
- id (obligatorio)
- name (obligatorio)
- slug (obligatorio, único)
- description (obligatorio)
- address (opcional hasta verificar)
- neighborhood (opcional)
- city / department (opcional hasta verificar)
- location (opcional; coordenada geográfica validada)
- price_level (opcional)
- status (`draft`, `published`, `archived`)
- created_at
- updated_at

La escritura, edición, publicación y archivo son exclusivas de administradores. Las categorías y contactos se relacionan en tablas independientes.

### categories
- id (UUID, PK)
- scope (`restaurant`, `dish`, `recipe`, `market`, `product`)
- name (obligatorio)
- slug (obligatorio)
- description / image_path (opcionales)
- is_active, sort_order
- Unique `(scope, slug)`.

Un contenido puede tener varias categorías. Usar tablas puente explícitas con FK reales, no una columna polimórfica:

### restaurant_categories
- restaurant_id (FK a restaurants, ON DELETE CASCADE)
- category_id (FK a categories, ON DELETE RESTRICT; scope debe ser `restaurant`)
- scope (valor fijo `restaurant`, para poder validar categoría y entidad con FK compuesta)
- sort_order, is_primary (opcional)
- PK `(restaurant_id, category_id)`; índice único parcial para una categoría primaria por restaurante.

### dish_categories
- dish_id (FK a dishes, ON DELETE CASCADE)
- category_id (FK a categories, ON DELETE RESTRICT; scope `dish`)
- scope (valor fijo `dish`, para FK compuesta)
- sort_order, is_primary (opcional)
- PK `(dish_id, category_id)`; índice único parcial para una categoría primaria por plato.

### recipe_categories
- recipe_id (FK a recipes, ON DELETE CASCADE)
- category_id (FK a categories, ON DELETE RESTRICT; scope `recipe`)
- scope (valor fijo `recipe`, para FK compuesta)
- sort_order, is_primary (opcional)
- PK `(recipe_id, category_id)`; índice único parcial para una categoría primaria por receta.

### market_categories
- market_id (FK a markets, ON DELETE CASCADE)
- category_id (FK a categories, ON DELETE RESTRICT; scope `market`)
- scope (valor fijo `market`, para FK compuesta)
- sort_order, is_primary (opcional)
- PK `(market_id, category_id)`; índice único parcial para una categoría primaria por mercado.

### product_categories
- product_id (FK a products, ON DELETE CASCADE)
- category_id (FK a categories, ON DELETE RESTRICT; scope `product`)
- scope (valor fijo `product`, para FK compuesta)
- sort_order, is_primary (opcional)
- PK `(product_id, category_id)`; índice único parcial para una categoría primaria por producto.

`categories` debe tener clave única `(id, scope)`. Cada puente agrega un CHECK que fija su `scope` y una FK compuesta `(category_id, scope)`; así PostgreSQL impide asignar una categoría de recetas a un mercado, por ejemplo.

### dishes
- id
- name
- slug
- description
- status (si el catálogo canónico requiere borrador/archivo)

### restaurant_dishes
- id
- restaurant_id
- dish_id
- description
- is_available (opcional)
- sort_order
- Unique `(restaurant_id, dish_id)` mientras no se definan variantes del mismo plato.

### restaurant_dish_ingredients
- restaurant_dish_id (FK a restaurant_dishes, ON DELETE CASCADE)
- ingredient_id (FK a ingredients, ON DELETE RESTRICT)
- sort_order
- PK `(restaurant_dish_id, ingredient_id)`.

### recipe_dishes
- recipe_id (FK a recipes, ON DELETE CASCADE)
- dish_id (FK a dishes, ON DELETE CASCADE)
- relation_type / sort_order (opcionales)
- PK `(recipe_id, dish_id)`.

Crear esta relación solo cuando la receta y el plato de catálogo sean realmente equivalentes; no inferirla por nombres parecidos.

### restaurant_hours
- id, restaurant_id (FK, ON DELETE CASCADE), weekday (0–6), is_closed
- opens_at / closes_at (opcionales cuando está cerrado), sort_order
- CHECK: cerrado no tiene franjas; abierto tiene ambas horas.
- Permitir varias franjas por día para horarios cortados.

### restaurant_contacts
- id, restaurant_id (FK, ON DELETE CASCADE), kind (`phone`, `whatsapp`, `instagram`, `website`, `directions`), value, is_public, verified_at (opcional), sort_order
- Validar formato/host de URLs en servidor; unique compuesto para evitar duplicar el mismo contacto.

### restaurant_images
- id
- restaurant_id
- storage_path
- alt_text
- origin_type (obligatorio: propia, licenciada u otra procedencia documentada)
- source_url (opcional según el origen)
- credit (opcional según licencia/acuerdo)
- rights_reference (obligatorio si la imagen no es propia)
- moderation_status (`pending`, `approved`, `rejected`)
- moderated_by / moderated_at (opcionales)
- sort_order

### restaurant_dish_images
- id
- restaurant_dish_id
- storage_path
- alt_text
- origin_type, source_url, credit, rights_reference
- moderation_status (`pending`, `approved`, `rejected`)
- moderated_by / moderated_at (opcionales)
- sort_order

### recipes
- id
- name (obligatorio)
- slug (obligatorio, único)
- description (obligatorio)
- prep_minutes (opcional)
- cook_minutes (opcional)
- difficulty (opcional)
- servings (opcional)
- status, created_at, updated_at

### ingredients
- id
- name (obligatorio)
- normalized_name (obligatorio para búsqueda y deduplicación)
- description (opcional)

### recipe_ingredients
- id
- recipe_id
- ingredient_id
- quantity_value (opcional)
- quantity_text (opcional; usar para cantidades no numéricas)
- unit (opcional)
- sort_order (obligatorio)
- Cuando exista cantidad, guardar valor o texto, no ambos.

### tags
- id, name, normalized_slug (único), is_active.

### restaurant_tags / recipe_tags / market_tags
- Tablas puente específicas con FK al contenido y a `tags`, PK compuesta y `sort_order` opcional.
- Evitar una tabla genérica `content_tags` con ID polimórfico porque no puede garantizar una FK al tipo de contenido.

### recipe_images
- id
- recipe_id
- storage_path
- alt_text
- origin_type (obligatorio)
- source_url (opcional según el origen)
- credit (opcional según licencia/acuerdo)
- rights_reference (obligatorio si la imagen no es propia)
- moderation_status (`pending`, `approved`, `rejected`)
- moderated_by / moderated_at (opcionales)
- sort_order

### markets
- id
- name (obligatorio)
- slug (obligatorio, único)
- description (obligatorio)
- address / neighborhood / city / department (opcionales hasta verificar)
- location (opcional; coordenada geográfica validada)
- status, created_at, updated_at

Solo administradores pueden crear, editar, publicar y archivar mercados.

### market_hours
- id, market_id (FK, ON DELETE CASCADE), weekday (0–6), is_closed
- opens_at / closes_at (opcionales cuando está cerrado), sort_order
- CHECK equivalente a `restaurant_hours`; varias franjas por día.

### market_contacts
- id, market_id (FK, ON DELETE CASCADE), kind, value, is_public, verified_at (opcional), sort_order
- Validar formato/host de URLs en servidor.

### products
- id
- name (obligatorio)
- slug (obligatorio, único)
- description (opcional)

### market_products
- id
- market_id
- product_id
- availability (opcional)
- created_at / updated_at

### product_ingredients
- product_id (FK a products, ON DELETE CASCADE)
- ingredient_id (FK a ingredients, ON DELETE RESTRICT)
- match_type / status (`pending`, `verified`) / verified_by / verified_at
- PK `(product_id, ingredient_id)`.
- Es una correspondencia editorial explícita que habilita la relación receta→ingrediente→producto→mercado; no se genera automáticamente por comparación de cadenas.

### market_product_prices
- id
- market_product_id
- amount (obligatorio, decimal no negativo)
- currency (obligatorio, código ISO 4217; `UYU` si corresponde)
- observed_at (fecha de observación, obligatoria)
- source_label / source_url (opcionales; solo fuente apta para mostrar públicamente y no inventada)
- recorded_by (FK obligatoria a profiles; al insertar debe comprobar rol admin)
- status (`draft`, `published`, `withdrawn`), recorded_at
- Conservar cada observación. Una corrección agrega otra observación; no se sobrescriben importe, moneda, fecha ni fuente.
- El precio vigente se obtiene de la observación `published` más reciente por `observed_at DESC, recorded_at DESC`.
- Para productos, incluir cantidad y unidad de venta (opcionales solo si el dato no se conoce; obligatorios para publicar cuando el precio dependa de ellos).

### restaurant_dish_prices
- id
- restaurant_dish_id (FK a restaurant_dishes, ON DELETE RESTRICT)
- amount (obligatorio, decimal no negativo)
- currency (obligatorio, código ISO 4217; `UYU` si corresponde)
- observed_at (fecha de observación, obligatoria)
- source_label / source_url (opcionales; solo fuente apta para mostrar públicamente y no inventada)
- recorded_by (FK obligatoria a profiles; al insertar debe comprobar rol admin)
- status (`draft`, `published`, `withdrawn`), recorded_at
- Conservar cada observación; el precio vigente es la observación publicada más reciente con el orden definido arriba.

### market_images
- id
- market_id
- storage_path
- alt_text
- origin_type (obligatorio)
- source_url (opcional según el origen)
- credit (opcional según licencia/acuerdo)
- rights_reference (obligatorio si la imagen no es propia)
- moderation_status (`pending`, `approved`, `rejected`)
- moderated_by / moderated_at (opcionales)
- sort_order

### recommendations
- id
- restaurant_id
- title
- editorial_text
- visited_at (opcional)
- published_at
- status
- Solo el administrador puede crear/publicar recomendaciones editoriales.

### admin_audit_log (recomendado)
- id, actor_id (FK a profiles), action, entity_type, entity_id, occurred_at
- details JSONB limitado a cambios no sensibles; no guardar contraseñas, tokens ni copias innecesarias de datos personales.
- Solo backend agrega eventos; administradores pueden consultarlos. No editar ni borrar desde cliente.
- `entity_id` es referencia informativa porque el registro puede referir a diferentes tablas; no usar para relaciones operativas.

### reviews
- id
- restaurant_id (FK a restaurants, ON DELETE RESTRICT)
- user_id (FK a profiles, ON DELETE RESTRICT)
- rating (1–5; CHECK)
- body
- status (`pending`, `published`, `rejected`, `hidden`)
- created_at
- moderated_by / moderated_at (opcionales; solo admin)
- deleted_at / deleted_by (opcionales; borrado lógico)
- Unique parcial `(user_id, restaurant_id)` para reseñas no eliminadas.
- Las personas pueden crear y eliminar sus reseñas, pero no editarlas. Para cambiar una reseña deben eliminarla y crear otra.
- La inserción del usuario siempre inicia como `pending`; el cliente no puede asignar ni cambiar `status`.
- Solo un administrador puede aprobar o rechazar. Una reseña `published` no se consulta públicamente si `deleted_at` no es NULL.
- `hidden` representa una reseña retirada temporalmente de la vista pública por moderación; `rejected` no se publica.
- El usuario no recibe permiso UPDATE directo sobre `reviews`. La acción de eliminar se expone mediante una operación de servidor/función restringida que solo establece `deleted_at` y `deleted_by` para la propia reseña; no permite editar rating, texto o estado.

### review_dishes
- id
- review_id (FK a reviews, ON DELETE RESTRICT)
- restaurant_dish_id (FK a restaurant_dishes, ON DELETE RESTRICT)
- Unique `(review_id, restaurant_dish_id)`.

### review_images
- id
- review_id (FK a reviews, ON DELETE RESTRICT)
- storage_path
- alt_text
- origin_type (obligatorio)
- source_url (opcional según el origen)
- credit (opcional según licencia/acuerdo)
- rights_reference (obligatorio si la imagen no es propia)
- moderation_status (`pending`, `approved`, `rejected`)
- moderated_by / moderated_at (opcionales; solo admin)
- deleted_at (opcional)
- sort_order
- Las imágenes se moderan de manera independiente. Una reseña y cada fotografía deben estar aprobadas antes de mostrarse.
- Los archivos de imágenes pendientes permanecen en un bucket privado. No generar URL pública para archivos pendientes.

### review_reports
- id
- review_id (FK a reviews, ON DELETE RESTRICT)
- reporter_user_id (FK a profiles, ON DELETE RESTRICT)
- reason
- details
- status
- created_at
- reviewed_by / reviewed_at / resolution (opcionales; solo admin)

### favorites
- id
- user_id
- restaurant_id (FK opcional a restaurants)
- recipe_id (FK opcional a recipes)
- market_id (FK opcional a markets)
- created_at
- CHECK que exige exactamente una de las tres FK de contenido.
- Índices únicos parciales para `(user_id, restaurant_id)`, `(user_id, recipe_id)` y `(user_id, market_id)`.
- Una persona autenticada solo gestiona sus propios favoritos; visitantes no tienen acceso.

## Alta de comercios

No crear `restaurant_requests` ni formularios públicos de solicitud. Solo administradores pueden crear, editar, publicar y archivar restaurantes, recetas y mercados.

## Reglas importantes

- Cada observación de precio incluye importe, moneda, fecha observada y administrador que la registró; la fuente es opcional.
- El precio vigente se consulta desde la última observación publicada; conservar todas las observaciones históricas.
- No afirmar que la visita fue verificada sin mecanismo real.
- No permitir que restaurantes editen o borren reseñas.
- Las recomendaciones editoriales son controladas por administradores.
- Crear reseñas requiere usuario autenticado; cada reseña y cada foto requieren moderación administrativa antes de aparecer públicamente.
- El usuario puede borrar su propia reseña con borrado lógico, pero no editarla ni alterar el estado de moderación.
- Solo administradores pueden crear, editar, publicar o archivar restaurantes, recetas y mercados.
- Las fotos se almacenan en Storage, no como blobs en PostgreSQL.
- Habilitar RLS y definir privilegios y políticas explícitas para cada tabla del esquema expuesto; validar también en el servidor. Las políticas por operación (SELECT/INSERT/UPDATE/DELETE) deben ser separadas y limitar el rol destinatario. Indexar columnas usadas por las políticas.
- No almacenar datos personales innecesarios.

## Políticas RLS previstas

Las siguientes reglas son obligatorias para la implementación; se especificarán y probarán en migraciones antes de habilitar acceso desde la aplicación.

| Tablas | Lectura pública (`anon`/`authenticated`) | Escritura autenticada | Administradores |
|---|---|---|---|
| `profiles` | Sin lectura pública | SELECT y UPDATE solo de la propia fila. No cambiar rol ni `user_id`; DELETE no permitido por cliente. | No acceso general a campos privados salvo necesidad aprobada. |
| `public_profiles` | SELECT de campos públicamente mostrables | INSERT/UPDATE de la propia fila | Administrar solo si es necesario para soporte. |
| `user_roles` | Sin acceso anónimo | SELECT solo del propio rol; sin INSERT/UPDATE/DELETE | Asignación mediante backend restringido, no desde el navegador. |
| `categories`, `tags` y tablas puente de contenido | SELECT de categorías/tags activos asociados a contenido publicado | Sin escrituras | SELECT/INSERT/UPDATE; desactivar en vez de borrar si hay referencias. |
| `restaurants`, `dishes`, `restaurant_dishes`, `restaurant_dish_ingredients` y `restaurant_categories` | SELECT solo de restaurante publicado y platos disponibles | Sin escrituras | SELECT/INSERT/UPDATE; archivar en vez de borrar contenido publicado. |
| `recipes`, `recipe_ingredients`, `recipe_dishes`, `recipe_categories`, `ingredients` | SELECT solo de recetas publicadas y relaciones visibles | Sin escrituras | SELECT/INSERT/UPDATE; archivo lógico si corresponde. |
| `markets`, `market_products`, `market_categories`, `products`, `product_categories`, `product_ingredients` | SELECT de mercados publicados, productos disponibles y correspondencias aprobadas | Sin escrituras | SELECT/INSERT/UPDATE; archivar en vez de borrar. |
| `restaurant_hours`, `restaurant_contacts`, `market_hours`, `market_contacts` | SELECT de registros con `is_public` y padre publicado | Sin escrituras | SELECT/INSERT/UPDATE/DELETE. |
| `restaurant_dish_prices`, `market_product_prices` | SELECT de observaciones `published` cuyo padre esté publicado/disponible, usando vistas o privilegios de columna que no expongan `recorded_by` | Sin escrituras | INSERT con `recorded_by = auth.uid()` y rol admin; cambio controlado de estado, sin sobrescribir datos históricos. |
| `restaurant_images`, `restaurant_dish_images`, `recipe_images`, `market_images` | SELECT solo de imágenes aprobadas de contenido publicado | Sin escrituras | SELECT/INSERT/UPDATE/DELETE según el flujo de archivos. |
| `recommendations` | SELECT solo `published` | Sin escrituras | SELECT/INSERT/UPDATE; solo admins publican o retiran. |
| `reviews` | SELECT solo `published` y no eliminadas | INSERT propia en `pending`; SELECT de las propias en cualquier estado; sin UPDATE. Borrado propio solo como borrado lógico controlado. | SELECT de todas; INSERT/UPDATE de moderación, incluyendo aprobar/rechazar; acceso explícito por operación. |
| `review_dishes` | SELECT solo si la reseña padre está publicada y no eliminada | INSERT solo para reseña propia pendiente; sin modificar vínculos tras enviar | SELECT/INSERT/UPDATE/DELETE durante moderación. |
| `review_images` | SELECT solo si la reseña y la imagen están aprobadas y publicadas | INSERT solo en reseña propia pendiente; sin aprobación ni reemplazo de archivo | SELECT y moderar; aprobar/rechazar imágenes. |
| `review_reports` | Sin lectura pública | INSERT con `reporter_user_id = auth.uid()`; SELECT solo propios; sin actualizar ni borrar | SELECT de reportes y UPDATE de resolución. |
| `favorites` | Sin acceso | SELECT/INSERT/DELETE solo donde `user_id = auth.uid()`; sin actualizar dueño o contenido | Sin acceso general necesario. |
| `admin_audit_log` (si se incorpora) | Sin acceso | Sin acceso | SELECT de auditoría; escritura solo por backend/función restringida; sin edición ni borrado desde cliente. |

La comprobación de rol admin debe leer `user_roles` mediante una función privada no expuesta, con `search_path` fijado y ejecución restringida, o mediante una alternativa equivalente probada. Nunca confiar en un rol enviado por el navegador o en metadatos editables por el usuario. Supabase recomienda habilitar RLS y conceder solo los privilegios necesarios además de las políticas; una política por sí sola no retira grants existentes. [Guía RLS de Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security)

RLS filtra filas, no columnas. Para filas con campos internos (por ejemplo `recorded_by`, datos de moderación o auditoría), revocar SELECT amplio a roles públicos y exponer solo columnas autorizadas mediante grants de columna o vistas seguras. Nunca incluir datos internos en las respuestas públicas por conveniencia del cliente.

### Políticas de Storage

- `catalog-staging` (privado): escritura y lectura para administradores; sirve para contenido no publicado.
- `catalog-public` (público): solo contiene imágenes de contenido editorial publicado; el público puede descargar el archivo por URL. Administradores pueden cargar, reemplazar y retirar; no habilitar listado público.
- `review-media` (privado): la persona autenticada puede cargar solo bajo su carpeta/identidad y ver sus adjuntos pendientes; administradores pueden acceder para moderar. El público no lista ni descarga objetos directamente.
- El servidor solo genera URLs firmadas de corta duración para imágenes de reseñas con estado `approved`, cuya reseña esté `published` y no eliminada. Al borrar lógicamente una reseña, retirar también sus objetos para invalidar URLs firmadas previas, conservando las filas de metadatos y moderación.
- Las políticas de `storage.objects` se restringen por bucket, operación, autor/propietario y estado del contenido; no habilitar `SELECT` amplio que permita listar objetos. Los archivos pendientes nunca se copian al bucket público.

Supabase sirve los objetos de buckets públicos sin aplicar RLS al descargar por URL; las políticas sí gobiernan otras operaciones como listar, escribir o borrar. Las URLs firmadas de objetos privados caducan y no se revocan individualmente, pero retirar el objeto invalida su acceso. [Control de acceso de Storage](https://supabase.com/docs/guides/storage/security/access-control), [Buckets públicos y privados](https://supabase.com/docs/guides/storage/buckets/fundamentals), [Descargas y URLs firmadas](https://supabase.com/docs/guides/storage/serving/downloads)

## Índices y restricciones recomendados

- PK UUID en entidades; slugs únicos por tabla. `categories`: unique `(scope, slug)` y unique `(id, scope)` para FKs compuestas.
- Índices en todas las FKs usadas en joins o políticas RLS. Para tablas puente, además de la PK, indexar la FK inversa (`category_id`, `tag_id`, `ingredient_id`, `dish_id`, `product_id`).
- Índices únicos parciales para una categoría primaria por elemento, una portada por entidad, favoritos por usuario/target y reseña no eliminada por usuario/restaurante.
- B-tree para `status`, `category_id`, `department/neighborhood`, y claves/fechas de relación. Índice `(restaurant_id, created_at DESC)` parcial para reseñas publicadas; `(user_id, created_at DESC)` para historial propio.
- Historial de precios: `(restaurant_dish_id, observed_at DESC, recorded_at DESC)` y `(market_product_id, observed_at DESC, recorded_at DESC)`; filtrar vistas públicas por `status = 'published'` y padre publicado/disponible.
- Checks de rating 1–5, importe no negativo, código de moneda de tres letras, coordenadas dentro de rango y horarios coherentes. CHECK de reseña: `deleted_at` y `deleted_by` deben quedar juntos o ambos nulos.
- No permitir borrar físicamente restaurantes, recetas, mercados, platos o productos publicados; archivar contenido. Definir con cuidado `ON DELETE CASCADE` solo para dependencias privadas de ciclo de vida claro, como puentes y favoritos.

Para ubicación, decidir entre `extensions.geography(Point, 4326)` con índice GiST y lecturas derivadas de latitud/longitud, o dos columnas numéricas con CHECK de rango. Si se habilita PostGIS en Supabase, instalarlo en el esquema `extensions`; el índice GiST permite consultas espaciales indexadas. [Geo-consultas de Supabase](https://supabase.com/docs/guides/database/extensions/postgis)

## Privacidad y acceso futuro

- En el prototipo, solo el estado visual de miembro puede guardar favoritos localmente, separados por el correo ingresado en esa demostración. Visitantes no escriben favoritos en `localStorage`; no se guarda historial de búsquedas.
- El estado de sesión visual puede guardar nombre, correo y fecha de registro demostrativa en el navegador. Nunca guardar contraseñas. Este estado no autentica usuarios y debe reemplazarse completamente por Supabase Auth cuando se implemente la integración real.
- En una fase futura, los favoritos de un usuario autenticado se asociarán a `auth.uid()` en Supabase y RLS limitará lectura, inserción y borrado a ese propietario. No se necesita UPDATE para una fila de favorito. La sincronización entre dispositivos ocurrirá tras definir el flujo real de cuenta.
- Nunca confiar en un rol enviado por el cliente. Asignar el rol `admin` mediante una operación de servidor restringida y auditada; impedir que un usuario se promueva a sí mismo. Verificar el rol en servidor para cada ruta y mutación administrativa, además de RLS en la base.
- Cada administrador debe tener su propia cuenta nominativa; no compartir contraseñas ni usar una identidad de administración común.
- Los prototipos `/admin` y sus formularios actuales son accesibles directamente y no tienen autorización. La cuenta muestra el enlace administrativo solo si recibe un rol `admin` confiable en el futuro; el prototipo no ofrece un mecanismo cliente para asignarlo. No ingresar información real ni reutilizar su interfaz como control de seguridad.

## Reglas de integridad para datos reales

- No publicar un registro si falta su nombre o slug estable, o si no tiene al menos una referencia válida a una categoría del scope correspondiente.
- Campos de texto descriptivos, tiempos, cantidades, disponibilidad, coordenadas, contactos, fotos, horarios y precios son opcionales cuando no hay una fuente confiable. No completar vacíos con suposiciones.
- Las coordenadas de latitud y longitud se guardan juntas, con rango validado. Una dirección debe separar calle/número, barrio, ciudad y departamento solo cuando esos datos hayan sido confirmados.
- Cada precio publicado incluye importe no negativo, moneda y fecha de actualización. La fuente se conserva como etiqueta y/o URL cuando se conoce; no inventar un origen. Las nuevas observaciones agregan historial.
- Las fotografías se asocian a su entidad mediante una FK específica (`restaurant_id`, `recipe_id`, `market_id`, `restaurant_dish_id` o `review_id`). Guardar ruta de Storage, texto alternativo y procedencia. Si es de terceros, registrar referencia de derechos/licencia y crédito cuando lo exija.
- Los contactos y horarios son opcionales. Validar protocolos/hosts de URLs y teléfono; almacenar horarios estructurados por día, franjas y zona horaria, con estado de cerrado cuando corresponda.
- Los ingredientes se normalizan para búsqueda, mientras que cada receta conserva cantidad, unidad y orden propios. Los productos de mercado se normalizan y se vinculan al comercio mediante `market_products`.
- Mantener separado el contenido editorial, los datos de comercios, los precios y las reseñas. No convertir contenido de demostración en dato real sin verificación y procedencia.

## Cuentas administrativas futuras

- Habrá dos cuentas administrativas personales: Gonzalo y Luciana. No son cuentas compartidas y todavía no se crean usuarios ni credenciales.
- Ambas recibirán el mismo rol y los mismos permisos administrativos cuando se conecte Supabase. La asignación se hará desde una operación restringida del backend, nunca desde un formulario o valor controlado por el navegador.
- No guardar correos ni identificadores hasta que las personas definan las cuentas reales que usarán.

## Decisiones técnicas pendientes

- Confirmar si cada contenido necesita obligatoriamente una categoría primaria, además de poder tener categorías secundarias.
- Definir qué ocurre si se retira el precio publicado más reciente: si se muestra el precio anterior publicado o se deja el precio vigente sin valor.
- Definir unidades de venta para productos variables (peso, volumen, paquete, unidad) y si se permitirá publicar precio cuando esa unidad no esté confirmada.
- Aprobar el uso de PostGIS o mantener inicialmente latitud/longitud numéricas.
- Definir si los administradores conservarán acceso a fotos eliminadas de reseñas para auditoría; la propuesta conserva metadatos pero retira el archivo para invalidar URLs firmadas.
- Acordar conservación o anonimización de reseñas cuando una persona elimina su cuenta.
- Asignar a Gonzalo y Luciana después de que confirmen las cuentas individuales que usarán en Supabase Auth.
- Definir límites de archivos, MIME, tamaño, retención de borradores y frecuencia de carga para reseñas; además de controles antiabuso para reseñas y denuncias.

## Fuera de alcance inicial

- Pagos y suscripciones.
- Reservas internas.
- Pedidos/delivery.
- Chat entre usuarios y restaurantes.
- Sistema de puntos o gamificación.
