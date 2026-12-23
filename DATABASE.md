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
- El rol `admin` de Gonzalo y Luciana solo se asignará después de que existan sus cuentas individuales en Supabase Auth, mediante una operación privilegiada restringida y auditada. Nunca se habilitará autoasignación ni se confiará en metadatos editables por usuarios.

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
- `is_primary` (boolean obligatorio), sort_order
- PK `(restaurant_id, category_id)` y un índice único parcial que permita como máximo una categoría primaria por restaurante. Todo restaurante publicable debe tener exactamente una; comprobarlo al publicar.

### dish_categories
- dish_id (FK a dishes, ON DELETE CASCADE)
- category_id (FK a categories, ON DELETE RESTRICT; scope `dish`)
- scope (valor fijo `dish`, para FK compuesta)
- `is_primary` (boolean obligatorio), sort_order
- PK `(dish_id, category_id)` y un índice único parcial que permita como máximo una categoría primaria por plato. Todo plato publicable debe tener exactamente una; comprobarlo al publicar.

### recipe_categories
- recipe_id (FK a recipes, ON DELETE CASCADE)
- category_id (FK a categories, ON DELETE RESTRICT; scope `recipe`)
- scope (valor fijo `recipe`, para FK compuesta)
- `is_primary` (boolean obligatorio), sort_order
- PK `(recipe_id, category_id)` y un índice único parcial que permita como máximo una categoría primaria por receta. Toda receta publicable debe tener exactamente una; comprobarlo al publicar.

### market_categories
- market_id (FK a markets, ON DELETE CASCADE)
- category_id (FK a categories, ON DELETE RESTRICT; scope `market`)
- scope (valor fijo `market`, para FK compuesta)
- `is_primary` (boolean obligatorio), sort_order
- PK `(market_id, category_id)` y un índice único parcial que permita como máximo una categoría primaria por mercado. Todo mercado publicable debe tener exactamente una; comprobarlo al publicar.

### product_categories
- product_id (FK a products, ON DELETE CASCADE)
- category_id (FK a categories, ON DELETE RESTRICT; scope `product`)
- scope (valor fijo `product`, para FK compuesta)
- `is_primary` (boolean obligatorio), sort_order
- PK `(product_id, category_id)` y un índice único parcial que permita como máximo una categoría primaria por producto. Todo producto publicable debe tener exactamente una; comprobarlo al publicar.

`categories` debe tener clave única `(id, scope)`. Cada puente agrega un CHECK que fija su `scope` y una FK compuesta `(category_id, scope)`; así PostgreSQL impide asignar una categoría de recetas a un mercado, por ejemplo.

### dishes
- id (UUID, PK)
- name (obligatorio)
- slug (obligatorio, único)
- description (opcional)
- status (`draft`, `published`, `archived`)

### restaurant_dishes
- id (UUID, PK)
- restaurant_id (FK a restaurants, ON DELETE CASCADE)
- dish_id (FK a dishes, ON DELETE RESTRICT)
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
- dish_id (FK a dishes, ON DELETE RESTRICT)
- relation_type / sort_order (opcionales)
- PK `(recipe_id, dish_id)`.

Crear esta relación solo cuando la receta y el plato de catálogo sean realmente equivalentes; no inferirla por nombres parecidos.

### restaurant_hours
- id (UUID, PK), restaurant_id (FK a restaurants, ON DELETE CASCADE), weekday (0–6), is_closed
- opens_at / closes_at (opcionales cuando está cerrado), sort_order
- CHECK: cerrado no tiene franjas; abierto tiene ambas horas y no pueden ser iguales.
- Permitir varias franjas por día para horarios cortados. Una franja puede cruzar medianoche (`closes_at < opens_at`) y pertenece al día en que abre. Validar en servidor que no se solape con otra franja del mismo local, incluyendo el tramo que continúa al día siguiente.

### restaurant_contacts
- id, restaurant_id (FK, ON DELETE CASCADE), kind (`phone`, `whatsapp`, `instagram`, `website`, `directions`), value, is_public, verified_at (opcional), sort_order
- Validar formato/host de URLs en servidor; unique compuesto para evitar duplicar el mismo contacto.

### restaurant_images
- id
- restaurant_id (FK a restaurants, ON DELETE CASCADE)
- storage_path
- alt_text
- origin_type (obligatorio: propia, licenciada u otra procedencia documentada)
- source_url (opcional según el origen)
- credit (opcional según licencia/acuerdo)
- rights_reference (obligatorio si la imagen no es propia)
- moderation_status (`pending`, `approved`, `rejected`)
- moderated_by / moderated_at (opcionales)
- is_cover (boolean, default false), sort_order

### restaurant_dish_images
- id
- restaurant_dish_id (FK a restaurant_dishes, ON DELETE CASCADE)
- storage_path
- alt_text
- origin_type, source_url, credit, rights_reference
- moderation_status (`pending`, `approved`, `rejected`)
- moderated_by / moderated_at (opcionales)
- is_cover (boolean, default false), sort_order

### recipes
- id (UUID, PK)
- name (obligatorio)
- slug (obligatorio, único)
- description (obligatorio)
- prep_minutes (opcional)
- cook_minutes (opcional)
- difficulty (opcional)
- servings (opcional)
- status (`draft`, `published`, `archived`), created_at, updated_at

### ingredients
- id
- name (obligatorio)
- normalized_name (obligatorio para búsqueda y deduplicación)
- description (opcional)

### recipe_ingredients
- id
- recipe_id (FK a recipes, ON DELETE CASCADE)
- ingredient_id (FK a ingredients, ON DELETE RESTRICT)
- quantity_value (opcional)
- quantity_text (opcional; usar para cantidades no numéricas)
- unit (opcional)
- sort_order (obligatorio)
- Cuando exista cantidad, guardar valor o texto, no ambos.

### recipe_steps
- id (UUID, PK)
- recipe_id (FK a recipes, ON DELETE CASCADE)
- step_number (entero positivo, obligatorio)
- instruction (texto obligatorio)
- UNIQUE `(recipe_id, step_number)`; cada receta define el orden explícito y continuo de sus pasos, validado al guardar/publicar.

### tags
- id, name, normalized_slug (único), is_active.

### restaurant_tags / recipe_tags / market_tags
- Tablas puente específicas con FK al contenido y a `tags`, PK compuesta y `sort_order` opcional.
- Evitar una tabla genérica `content_tags` con ID polimórfico porque no puede garantizar una FK al tipo de contenido.

### recipe_images
- id
- recipe_id (FK a recipes, ON DELETE CASCADE)
- storage_path
- alt_text
- origin_type (obligatorio)
- source_url (opcional según el origen)
- credit (opcional según licencia/acuerdo)
- rights_reference (obligatorio si la imagen no es propia)
- moderation_status (`pending`, `approved`, `rejected`)
- moderated_by / moderated_at (opcionales)
- is_cover (boolean, default false), sort_order

### markets
- id (UUID, PK)
- name (obligatorio)
- slug (obligatorio, único)
- description (obligatorio)
- address / neighborhood / city / department (opcionales hasta verificar)
- location (opcional; coordenada geográfica validada)
- status (`draft`, `published`, `archived`), created_at, updated_at

Solo administradores pueden crear, editar, publicar y archivar mercados.

### market_hours
- id (UUID, PK), market_id (FK a markets, ON DELETE CASCADE), weekday (0–6), is_closed
- opens_at / closes_at (opcionales cuando está cerrado), sort_order
- CHECK equivalente a `restaurant_hours`; varias franjas por día, permite cruce de medianoche y valida solapamientos con el tramo del día siguiente.

### market_contacts
- id, market_id (FK, ON DELETE CASCADE), kind, value, is_public, verified_at (opcional), sort_order
- Validar formato/host de URLs en servidor.

### products
- id
- name (obligatorio)
- slug (obligatorio, único)
- description (opcional)

### market_products
- id (UUID, PK)
- market_id (FK a markets, ON DELETE CASCADE)
- product_id (FK a products, ON DELETE RESTRICT)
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
- recorded_by (FK nullable a profiles, ON DELETE SET NULL; obligatorio al registrar/publicar y se valida rol admin)
- status (`draft`, `published`, `withdrawn`), recorded_at, published_at (nulo mientras sea borrador), withdrawn_at / withdrawn_by (opcionales; `withdrawn_by` FK nullable a profiles, ON DELETE SET NULL)
- CHECK coherente: `draft` no tiene `published_at`; `published` lo requiere y no tiene `withdrawn_at`; `withdrawn` requiere ambos tiempos.
- `sale_quantity` y `sale_unit` son obligatorios para publicar cualquier precio de producto de mercado; cantidad mayor que cero y unidad de un catálogo controlado.
- Conservar cada observación. Una corrección agrega otra observación; no se sobrescriben importe, moneda, fecha ni fuente.
- Una observación publicada conserva `published_at` aunque luego se retire. Para cada producto, identificar primero la observación con `published_at` más reciente; mostrarla solo si su estado actual es `published`. Si esa observación se retira (`withdrawn`), el precio vigente queda vacío, sin volver a una publicación anterior. Los borradores no participan.
- Transiciones permitidas: `draft → published → withdrawn`. Una observación publicada no se edita ni se vuelve a publicar; una corrección o restitución requiere una observación nueva con nueva fecha de publicación.

### restaurant_dish_prices
- id
- restaurant_dish_id (FK a restaurant_dishes, ON DELETE RESTRICT)
- amount (obligatorio, decimal no negativo)
- currency (obligatorio, código ISO 4217; `UYU` si corresponde)
- observed_at (fecha de observación, obligatoria)
- source_label / source_url (opcionales; solo fuente apta para mostrar públicamente y no inventada)
- recorded_by (FK nullable a profiles, ON DELETE SET NULL; obligatorio al registrar/publicar y se valida rol admin)
- status (`draft`, `published`, `withdrawn`), recorded_at, published_at (nulo mientras sea borrador), withdrawn_at / withdrawn_by (opcionales; `withdrawn_by` FK nullable a profiles, ON DELETE SET NULL)
- CHECK coherente: `draft` no tiene `published_at`; `published` lo requiere y no tiene `withdrawn_at`; `withdrawn` requiere ambos tiempos.
- `unit` opcional.
- Conservar cada observación; se aplica la misma regla: tomar la de `published_at` más reciente y mostrarla solo si su estado actual es `published`. Una retirada deja el precio vigente vacío, sin fallback histórico.
- Transiciones permitidas: `draft → published → withdrawn`; correcciones y nuevas publicaciones son filas nuevas.

### market_images
- id
- market_id (FK a markets, ON DELETE CASCADE)
- storage_path
- alt_text
- origin_type (obligatorio)
- source_url (opcional según el origen)
- credit (opcional según licencia/acuerdo)
- rights_reference (obligatorio si la imagen no es propia)
- moderation_status (`pending`, `approved`, `rejected`)
- moderated_by / moderated_at (opcionales)
- is_cover (boolean, default false), sort_order

### recommendations
- id
- restaurant_id (FK a restaurants, ON DELETE RESTRICT)
- title
- editorial_text
- visited_at (opcional)
- published_at
- status (`draft`, `published`, `withdrawn`)
- Solo el administrador puede crear/publicar recomendaciones editoriales.

### admin_audit_log (recomendado)
- id, actor_id (FK nullable a profiles, ON DELETE SET NULL), action, entity_type, entity_id, occurred_at
- details JSONB limitado a cambios no sensibles; no guardar contraseñas, tokens ni copias innecesarias de datos personales.
- Solo backend agrega eventos; administradores pueden consultarlos. No editar ni borrar desde cliente.
- `entity_id` es referencia informativa porque el registro puede referir a diferentes tablas; no usar para relaciones operativas.

### reviews
- id
- restaurant_id (FK a restaurants, ON DELETE RESTRICT)
- user_id (FK nullable a profiles, ON DELETE SET NULL tras anonimización de cuenta)
- rating (1–5; CHECK; se anonimiza al borrar la reseña)
- body (se elimina al borrar la reseña)
- status (`pending`, `published`, `rejected`, `hidden`)
- created_at
- moderated_by (FK nullable a profiles, ON DELETE SET NULL) / moderated_at (opcionales; solo admin)
- deleted_at / deleted_by (FK nullable a profiles, ON DELETE SET NULL; el actor queda nulo para borrado propio o anonimización y puede registrar administrador para retirada administrativa)
- Índice `UNIQUE (user_id, restaurant_id) WHERE deleted_at IS NULL`, para que el borrado lógico libere la combinación y permita una nueva reseña al mismo restaurante.
- Las personas pueden crear y eliminar sus reseñas, pero no editarlas. Para cambiar una reseña deben eliminarla y crear otra.
- La inserción del usuario siempre inicia como `pending`; el cliente no puede asignar ni cambiar `status`.
- Solo un administrador puede aprobar o rechazar. Una reseña `published` no se consulta públicamente si `deleted_at` no es NULL.
- `hidden` representa una reseña retirada temporalmente de la vista pública por moderación; `rejected` no se publica.
- El usuario no recibe permiso UPDATE directo sobre `reviews`. `delete_own_review(review_id)` es una operación de servidor restringida que verifica `auth.uid()`, pone `deleted_at`, pone `user_id` y `deleted_by` en NULL, limpia `rating` y `body`, pasa a `hidden` y elimina vínculos con platos e imágenes; no permite editar los campos de una reseña activa. La restricción única parcial libera inmediatamente esa persona/restaurante para una reseña nueva.
- Al eliminar una reseña se eliminan texto, calificación, vínculos con platos, identidad pública y archivos fotográficos; se conserva únicamente auditoría mínima justificada (identificador seudónimo, fechas y acción/causa, con actor si sigue disponible). Una retención excepcional de archivos requiere incidencia documentada, acceso restringido y plazo de revisión. El contenido y la identidad no se exponen públicamente.

### review_dishes
- id
- review_id (FK a reviews, ON DELETE RESTRICT)
- restaurant_dish_id (FK a restaurant_dishes, ON DELETE RESTRICT)
- Unique `(review_id, restaurant_dish_id)`.

### review_images
- id
- review_id (FK a reviews, ON DELETE RESTRICT)
- storage_path (nullable al borrar/eliminar el archivo)
- alt_text
- origin_type (obligatorio)
- source_url (opcional según el origen)
- credit (opcional según licencia/acuerdo)
- rights_reference (obligatorio si la imagen no es propia)
- moderation_status (`pending`, `approved`, `published`, `rejected`, `withdrawn`)
- moderated_by (FK nullable a profiles, ON DELETE SET NULL) / moderated_at (opcionales; solo admin)
- deleted_at (opcional), deleted_by (opcional)
- retention_reason (solo si existe una excepción de retención documentada)
- sort_order
- Las imágenes se moderan de manera independiente. Una reseña y cada fotografía deben estar aprobadas antes de mostrarse.
- Los archivos de imágenes pendientes permanecen en un bucket privado. No generar URL pública para archivos pendientes.
- Al eliminar la reseña, borrar los objetos fotográficos salvo excepción por incidencia documentada, poner `storage_path` en NULL y limpiar alt text, origen, fuente, crédito y derechos vinculados al archivo; conservar solo el ID de metadatos, estado/fechas de moderación y auditoría mínima.
- Al rechazar una foto, borrar el objeto y poner `storage_path` en NULL. Los campos descriptivos/de procedencia pueden quedar nulos tras eliminación o rechazo definitivo.

### storage_cleanup_jobs (interna)
- id, bucket, storage_path, reason, queued_at, attempts, last_error (sanitizado), completed_at
- Cola privada para reintentar borrados físicos de Storage si falla la operación externa. Solo el servidor/worker puede leer o actualizarla; borrar/anonimizar la ruta al completar. No almacenar tokens ni contenido de archivos.

### review_reports
- id
- review_id (FK a reviews, ON DELETE RESTRICT)
- reporter_user_id (FK nullable a profiles, ON DELETE SET NULL en anonimización de cuenta)
- reason
- details
- status
- created_at
- reviewed_by / reviewed_at / resolution (opcionales; solo admin)

### favorites
- id
- user_id (FK a profiles, ON DELETE CASCADE)
- restaurant_id (FK opcional a restaurants)
- recipe_id (FK opcional a recipes)
- market_id (FK opcional a markets)
- created_at
- CHECK que exige exactamente una de las tres FK de contenido; las FK de contenido usan `ON DELETE CASCADE` al retirar una entidad no publicada.
- Índices únicos parciales para `(user_id, restaurant_id)`, `(user_id, recipe_id)` y `(user_id, market_id)`.
- Una persona autenticada solo gestiona sus propios favoritos; visitantes no tienen acceso.

## Alta de comercios

No crear `restaurant_requests` ni formularios públicos de solicitud. Solo administradores pueden crear, editar, publicar y archivar restaurantes, recetas y mercados.

## Reglas importantes

- Cada observación de precio incluye importe, moneda, fecha observada y administrador que la registró; la fuente es opcional.
- Conservar todas las observaciones. La vista vigente elige primero la observación cuyo `published_at` sea más reciente y devuelve un precio solo si ese registro sigue en estado `published`; si está `withdrawn`, devuelve cero filas para ese producto/plato y nunca recurre a observaciones anteriores. Los borradores no participan.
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
| `profiles` | Sin lectura pública | SELECT y UPDATE solo de la propia fila. No cambiar rol ni `user_id`; eliminación solo mediante flujo controlado de baja y anonimización. | No acceso general a campos privados salvo necesidad aprobada; ejecutar baja controlada y auditarla. |
| `public_profiles` | SELECT de campos públicamente mostrables | INSERT/UPDATE de la propia fila | Administrar solo si es necesario para soporte. |
| `user_roles` | Sin acceso anónimo | SELECT solo del propio rol; sin INSERT/UPDATE/DELETE | Asignación mediante backend restringido, no desde el navegador. |
| `categories`, `tags` y tablas puente de contenido | SELECT de categorías/tags activos asociados a contenido publicado | Sin escrituras | SELECT/INSERT/UPDATE; desactivar en vez de borrar si hay referencias. |
| `restaurants`, `dishes`, `restaurant_dishes`, `restaurant_dish_ingredients` y `restaurant_categories` | SELECT solo de restaurante publicado y platos disponibles | Sin escrituras | SELECT/INSERT/UPDATE; archivar en vez de borrar contenido publicado. |
| `recipes`, `recipe_steps`, `recipe_ingredients`, `recipe_dishes`, `recipe_categories`, `ingredients` | SELECT solo de recetas publicadas y relaciones/pasos visibles | Sin escrituras | SELECT/INSERT/UPDATE; archivo lógico si corresponde. |
| `markets`, `market_products`, `market_categories`, `products`, `product_categories`, `product_ingredients` | SELECT de mercados publicados, productos disponibles y correspondencias aprobadas | Sin escrituras | SELECT/INSERT/UPDATE; archivar en vez de borrar. |
| `restaurant_hours`, `market_hours` | SELECT solo cuando el padre está publicado | Sin escrituras | SELECT/INSERT/UPDATE/DELETE. |
| `restaurant_contacts`, `market_contacts` | SELECT solo con `is_public = true` y padre publicado | Sin escrituras | SELECT/INSERT/UPDATE/DELETE. |
| `restaurant_dish_prices`, `market_product_prices` | SELECT del precio vigente calculado según la regla de retirada, solo para padre publicado/disponible; usar vistas seguras que no expongan `recorded_by` | Sin escrituras | INSERT con `recorded_by = auth.uid()` y rol admin; cambio controlado de estado, sin sobrescribir datos históricos. |
| `restaurant_images`, `restaurant_dish_images`, `recipe_images`, `market_images` | SELECT solo de imágenes aprobadas de contenido publicado | Sin escrituras | SELECT/INSERT/UPDATE/DELETE según el flujo de archivos. |
| `recommendations` | SELECT solo `published` | Sin escrituras | SELECT/INSERT/UPDATE; solo admins publican o retiran. |
| `reviews` | SELECT solo `published` y no eliminadas | INSERT propia en `pending`; SELECT de las propias en cualquier estado; sin UPDATE. Borrado propio solo como borrado lógico controlado. | SELECT de todas; INSERT/UPDATE de moderación, incluyendo aprobar/rechazar; acceso explícito por operación. |
| `review_dishes` | SELECT solo si la reseña padre está publicada y no eliminada | INSERT solo para reseña propia pendiente; sin modificar vínculos tras enviar | SELECT/INSERT/UPDATE/DELETE durante moderación. |
| `review_images` | SELECT solo si la reseña y la imagen están `published` y no eliminadas | INSERT solo en reseña propia pendiente con estado inicial `pending`; sin aprobación, publicación ni reemplazo de archivo | SELECT y moderar; aprobar/rechazar/publicar/retirar imágenes. |
| `review_reports` | Sin lectura pública | INSERT con `reporter_user_id = auth.uid()`; SELECT solo propios; sin actualizar ni borrar. En baja, anonimizar la referencia de autor cuando corresponda. | SELECT de reportes y UPDATE de resolución. |
| `favorites` | Sin acceso | SELECT/INSERT/DELETE solo donde `user_id = auth.uid()`; sin actualizar dueño o contenido | Sin acceso general necesario. |
| `admin_audit_log` (si se incorpora) | Sin acceso | Sin acceso | SELECT de auditoría; escritura solo por backend/función restringida; sin edición ni borrado desde cliente. |
| `storage_cleanup_jobs` | Sin acceso | Sin acceso | Sin acceso directo desde panel; solo worker/función servidor con permisos mínimos. |

Los roles comunes no tienen INSERT/UPDATE/DELETE en tablas de catálogo, categorías, relaciones, precios, roles o moderación. La política de INSERT de reseñas solo acepta `user_id = auth.uid()` y estado inicial `pending`; no hay UPDATE para autor común. Las operaciones mutables de servidor (incluyendo reseñas propias, moderación, precios, roles, limpieza de Storage y baja) se revocan a `PUBLIC`, `anon` y `authenticated`; solo la identidad de servicio del servidor puede ejecutarlas y cada función vuelve a validar el sujeto autenticado y su titularidad/rol admin. La clave `service_role` nunca llega al navegador. La única excepción de función ejecutable desde RLS es un predicado de solo lectura `is_admin()` que devuelve únicamente si el usuario autenticado actual es admin; no acepta ID arbitrario ni puede mutar o devolver datos de otras cuentas. La búsqueda es `SECURITY INVOKER`, no privilegiada.

La comprobación de rol admin debe leer `user_roles` mediante una función privada no expuesta, con `search_path` fijado y ejecución restringida, o mediante una alternativa equivalente probada. Nunca confiar en un rol enviado por el navegador o en metadatos editables por el usuario. Supabase recomienda habilitar RLS y conceder solo los privilegios necesarios además de las políticas; una política por sí sola no retira grants existentes. [Guía RLS de Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security)

RLS filtra filas, no columnas. Para filas con campos internos (por ejemplo `recorded_by`, datos de moderación o auditoría), revocar SELECT amplio a roles públicos y exponer solo columnas autorizadas mediante grants de columna o vistas seguras. Nunca incluir datos internos en las respuestas públicas por conveniencia del cliente.

### Políticas de Storage

- `catalog-staging` (privado): escritura y lectura para administradores; sirve para contenido no publicado.
- `catalog-public` (público): solo contiene imágenes de contenido editorial publicado; el público puede descargar el archivo por URL. Administradores pueden cargar, reemplazar y retirar; no habilitar listado público.
- `review-media` (siempre privado): una persona solo puede cargar/consultar sus propios adjuntos pendientes, y la política verifica que el primer segmento de la ruta coincida exactamente con `auth.uid()`; no puede listar ni leer los archivos de otra persona. El acceso administrativo se realiza desde el servidor después de verificar el rol.
- Flujo de servidor para imágenes de reseña: (1) emitir carga firmada de corta duración solo para reseña propia pendiente y tras validar cuota/formato; (2) inspeccionar archivo y registrar metadatos como `pending`; (3) administrador aprueba o rechaza mediante operación protegida; al rechazar se elimina el objeto; (4) una vez publicada la reseña, `publish_review_photo` cambia una foto aprobada a `published`; (5) retirar una foto cambia su estado a `withdrawn` y elimina el objeto para invalidar URLs firmadas anteriores. Borrar reseña también elimina objetos y limpia `storage_path`, salvo incidencia documentada. Como Storage y PostgreSQL no comparten una transacción atómica, primero se suprime la elegibilidad para nuevas URLs y se registra una tarea idempotente en `storage_cleanup_jobs`; se reintenta el borrado físico hasta completarlo y luego se limpia la ruta.
- Solo el servidor emite URLs firmadas de lectura de corta duración si la foto y la reseña están `published` y no eliminadas. Una URL firmada existente puede seguir vigente hasta su expiración si no se elimina el objeto; por eso la retirada normal también borra el objeto. Nunca se exponen URLs para fotos pendientes, solo aprobadas, rechazadas o retiradas ni credenciales privilegiadas.
- Las políticas de `storage.objects` se restringen por bucket, operación, autor/propietario y estado del contenido; no habilitar `SELECT` amplio que permita listar objetos. Los archivos pendientes nunca se copian al bucket público.

Las operaciones conceptuales son `request_review_photo_upload`, `approve_review_photo`, `reject_review_photo`, `publish_review_photo`, `publish_review`, `reject_review`, `withdraw_review`, `withdraw_review_photo` y `delete_own_review`. Moderación/publicación/retiro requieren admin; `delete_own_review` comprueba titularidad. Retirar una reseña publicada también elimina sus objetos fotográficos para invalidar URLs firmadas ya emitidas. No son SQL aprobado: cada una debe implementarse como RPC/servidor restringido y probarse contra RLS antes de producción.

Supabase sirve los objetos de buckets públicos sin aplicar RLS al descargar por URL; las políticas sí gobiernan otras operaciones como listar, escribir o borrar. Las URLs firmadas de objetos privados caducan y no se revocan individualmente, pero retirar el objeto invalida su acceso. [Control de acceso de Storage](https://supabase.com/docs/guides/storage/security/access-control), [Buckets públicos y privados](https://supabase.com/docs/guides/storage/buckets/fundamentals), [Descargas y URLs firmadas](https://supabase.com/docs/guides/storage/serving/downloads)

## Índices y restricciones recomendados

- PK UUID en entidades; slugs únicos por tabla. `categories`: unique `(scope, slug)` y unique `(id, scope)` para FKs compuestas.
- Índices en todas las FKs usadas en joins o políticas RLS. Para tablas puente, además de la PK, indexar la FK inversa (`category_id`, `tag_id`, `ingredient_id`, `dish_id`, `product_id`).
- Índices únicos parciales para como máximo una categoría primaria por elemento, una portada por entidad, favoritos por usuario/target y reseña no eliminada por usuario/restaurante. La publicación debe comprobar transaccionalmente que cada entidad tenga exactamente una primaria.
- B-tree para `status`, `category_id`, `department/neighborhood`, y claves/fechas de relación. Índice `(restaurant_id, created_at DESC)` parcial para reseñas publicadas; `(user_id, created_at DESC)` para historial propio.
- Historial de precios: índices `(parent_id, published_at DESC, recorded_at DESC, id DESC)` donde `published_at IS NOT NULL`. La vista segura debe elegir primero esa fila aunque esté `withdrawn` y solo después decidir si expone el importe; filtrar además por padre publicado/disponible.
- Checks de rating 1–5 cuando no sea nulo, importe no negativo, código de moneda de tres letras y horarios coherentes. En una reseña eliminada, texto, rating y `user_id` deben quedar nulos, `deleted_at` debe quedar definido y las asociaciones deben retirarse; `deleted_by` puede ser nulo. La hora de fin igual a la de inicio no es válida.
- No permitir borrar físicamente restaurantes, recetas, mercados, platos o productos publicados; archivar contenido. Definir con cuidado `ON DELETE CASCADE` solo para dependencias privadas de ciclo de vida claro, como puentes y favoritos.

Para ubicación se habilitará PostGIS en el esquema `extensions`. Restaurantes y mercados usan `location extensions.geography(Point, 4326) NULL` y un índice `USING GIST (location)` cada uno. La consulta de radio usa `extensions.ST_DWithin(location, punto_consulta::extensions.geography, radio_metros)`; la ordenación exacta usa distancia geográfica en metros. Tanto el dato guardado como el punto de consulta deben usar SRID 4326 y el orden de coordenadas longitud/latitud. La interfaz podrá convertir coordenadas ingresadas a punto; si no están confirmadas, `location` queda nulo. [Geo-consultas de Supabase](https://supabase.com/docs/guides/database/extensions/postgis)

## Búsqueda transversal

- La búsqueda pública se implementa con la función `search_public_catalog(query, content_type)` de tipo `SECURITY INVOKER`, compartible con `anon`/`authenticated` mediante `EXECUTE` explícito. No tiene privilegios elevados, usa las tablas/vistas permitidas por RLS y devuelve tipo, ID/slug, nombre, extracto, imagen aprobada y relevancia; no devuelve filas internas ni archivos privados.
- Añadir columnas `tsvector` generadas y almacenadas a restaurantes, platos, descripciones de `restaurant_dishes`, recetas, pasos, ingredientes, mercados, productos, categorías y etiquetas. Se construyen con configuración española a partir de sus propios nombres/descripciones/instrucciones. Un GIN por vector permite búsqueda textual indexada. Al ser columnas generadas, cambiar el texto de origen actualiza el vector automáticamente; no requiere sincronización manual.
- Los campos relacionados no se copian a vectores de padres: `search_public_catalog` consulta las relaciones normalizadas en tiempo de lectura. Por ello, altas/cambios de `recipe_ingredients`, `recipe_steps`, `restaurant_dish_ingredients`, `product_ingredients`, menús, inventario, categorías o etiquetas se reflejan al instante y no requieren refrescar una vista materializada ni mantener vectores desnormalizados. Crear B-tree en las FKs de estas uniones.
- Las coincidencias directas consultan nombres/descripciones de restaurantes, platos, recetas, ingredientes, mercados y productos. Para términos en pasos, enlazar `recipe_steps → recipes`; para ingredientes: recetas mediante `recipe_ingredients`, restaurantes/platos mediante `restaurant_dish_ingredients → restaurant_dishes → dishes`, y mercados mediante `product_ingredients` con `status = verified → products → market_products → markets`.
- Incluir categorías y etiquetas únicamente mediante sus puentes específicos. Una coincidencia con ingrediente solo se propaga por relaciones explícitas y visibles. No crear relación por similitud de nombres, etiquetas libres ni comparación aproximada entre entidades distintas. La relación receta/plato o producto/ingrediente solo se usa si está almacenada y confirmada.
- Cada rama de búsqueda aplica estado público a entidad y padre: no devuelve borradores/archivados, inventario no disponible, reseñas no publicadas ni fotos no aprobadas. Las descripciones hijas que aportan términos no permiten leer filas privadas.
- `search_public_catalog` debe ser una función SQL estable y de solo lectura, con consultas parametrizadas, `SECURITY INVOKER`, `search_path` fijo y `EXECUTE` concedido solo a `anon` y `authenticated`; no puede elevar privilegios. La tolerancia a errores/fragmentos y relevancia se prueba con vocabulario culinario local antes de agregar extensiones adicionales.

## Protección de archivos y abuso

- Todo archivo debe validarse en servidor por MIME real, extensión permitida, tamaño y límites de dimensiones antes de quedar disponible. Usar nombres/rutas generados por el sistema, nunca confiar en metadatos enviados por el navegador.
- Mantener una lista permitida explícita de formatos raster aptos para web (JPEG, PNG y WebP); rechazar SVG, ejecutables y formatos no aprobados. El formato HEIC/HEIF requiere conversión y revisión antes de aceptarse.
- Definir límites obligatorios de bytes y cantidad de fotografías por ficha, receta y reseña; las cargas pendientes y rechazadas no pueden superar la cuota por usuario. Aplicar límites tanto en la aplicación/servidor como en las restricciones del bucket.
- Limitar frecuencia de creación de reseñas y denuncias por cuenta y ventana temporal, validar repetición y aplicar medidas anti-spam en servidor. RLS protege acceso a filas pero no reemplaza límites de frecuencia.
- Los valores numéricos concretos (bytes, dimensiones, número de fotos, frecuencia y ventana) se fijarán antes de habilitar cargas reales; no se permite habilitar carga sin esos topes definidos y probados.

## Baja y anonimización de cuentas

- La baja se ejecuta mediante un flujo servidor restringido y auditable antes de eliminar la identidad de Auth, no mediante DELETE directo del cliente. La secuencia primero limpia datos y objetos dependientes, después anonimiza perfil/referencias y por último elimina la cuenta Auth.
- La operación de Auth debe entrar por `auth.admin.deleteUser` desde el servidor. Un trigger `BEFORE DELETE` en `auth.users` ejecuta `prepare_account_deletion` dentro de la misma transacción; si la limpieza o la eliminación de Auth falla, ambas revierten. No llamar a la función de preparación como paso independiente desde la UI.
- Si la cuenta tiene rol `admin`, el trigger serializa bajas administrativas con un advisory lock y exige que quede al menos otra cuenta administradora confirmada, activa y no eliminada. La última administradora no se puede borrar. La comprobación se repite dentro de la transacción aunque el servidor haga una validación previa para UX.
- Anonimizar datos personales del perfil y del perfil público; borrar favoritos; retirar de publicación las reseñas y fotografías asociadas, limpiar texto/calificación/autor de las reseñas y borrar los objetos fotográficos, excepto retención temporal por incidencia documentada.
- Conservar solo metadatos mínimos justificados para auditoría, seguridad o atención de incidencias, sin correo, nombre, texto de reseña ni archivos fotográficos. Las referencias de autor de reseñas y reportes se vuelven nulas/seudónimas; limpiar el texto libre de denuncias y conservar solo motivo/estado/fechas cuando sean necesarios. No impedir la baja por una FK restrictiva a datos personales.
- Mantener el historial interno de acciones con actor seudonimizado cuando la cuenta se elimine; limitar acceso y retención. El detalle exacto de plazos de conservación y el tratamiento legal deben definirse antes de producción.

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
- Las coordenadas se guardan como `extensions.geography(Point, 4326)`; si no se conocen, la geometría queda nula. Una dirección debe separar calle/número, barrio, ciudad y departamento solo cuando esos datos hayan sido confirmados.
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

- Antes de habilitar cargas reales, definir y probar valores numéricos concretos para tamaño máximo, dimensiones, fotos por tipo de contenido y límites de reseñas/denuncias por período. Los controles anti-spam y límites server-side son obligatorios desde el primer día.
- Definir plazos de retención de auditoría y el proceso, responsable y vencimiento de las excepciones justificadas que retengan temporalmente fotos eliminadas.
- Definir lista de unidades de venta permitidas y reglas de conversión/normalización; unidad y cantidad son obligatorias para publicar precios de productos de mercados.
- Confirmar los identificadores de las cuentas individuales de Gonzalo y Luciana al crearlas en Supabase Auth; el diseño de asignación admin restringida y sin autoasignación ya está aprobado.
- Revisar obligaciones legales locales de privacidad y conservación antes de producción; la baja debe anonimizar datos personales, retirar reseñas/fotos públicas y eliminar favoritos.

## Propuesta de migraciones SQL

La secuencia siguiente es un plan, no SQL listo para ejecutar. Cada archivo se numerará con prefijo incremental, se ejecutará en una transacción cuando PostgreSQL lo permita y tendrá revisión de dependencias/RLS antes de conectar la aplicación.

1. **`20261222090001_extensions_and_schema.sql`** — crear/confirmar esquema `extensions`, habilitar PostGIS allí y preparar el esquema privado para funciones internas. No instalar extensiones adicionales hasta justificar su uso.
2. **`20261222090002_identity_and_shared_catalogs.sql`** — `profiles`, `public_profiles`, `user_roles`, `categories`, `tags`, `ingredients`, `dishes`, `products`. Supabase Auth (`auth.users`) ya debe existir; establecer FKs, checks, unicidad y `ON DELETE`.
3. **`20261222090003_primary_content.sql`** — `restaurants`, `recipes`, `markets` con `location extensions.geography(Point,4326)`, y sus campos/estados. Crear GiST para las dos columnas geográficas. Depende de las tablas compartidas y Auth/perfiles para relaciones de auditoría futuras.
4. **`20261222090004_content_relations.sql`** — `restaurant_dishes`, `market_products`, `recipe_ingredients`, `recipe_steps`, `restaurant_dish_ingredients`, `recipe_dishes`, `product_ingredients`; después las cinco tablas puente de categorías y las de etiquetas (`restaurant_tags`, `recipe_tags`, `market_tags`). Incluye constraints de scope y los índices únicos parciales de categoría principal.
5. **`20261222090005_business_details_and_media.sql`** — `restaurant_hours`, `market_hours`, contactos, `restaurant_images`, `restaurant_dish_images`, `recipe_images`, `market_images`, buckets iniciales `catalog-staging`/`catalog-public`, y referencias de derechos. Validar horarios, incluida la franja nocturna y no solapamientos en servidor.
6. **`20261222090006_prices_and_editorial.sql`** — `market_product_prices`, `restaurant_dish_prices`, `recommendations`, estados/transiciones de precio, índices históricos y vistas seguras de precio vigente. La vista selecciona la fila con `published_at` máximo (desempate por `recorded_at DESC, id DESC`) incluso si está `withdrawn`; solo devuelve importe si esa fila sigue `published`. Una retirada produce cero filas, nunca fallback.
7. **`20261222090007_reviews_favorites_and_audit.sql`** — `reviews`, `review_dishes`, `review_images`, `review_reports`, `favorites`, `admin_audit_log` y cola interna `storage_cleanup_jobs`; checks y FKs/indexes, incluyendo unicidad parcial de reseña solo donde `deleted_at IS NULL`.
8. **`20261222090008_private_functions_and_search.sql`** — columnas `tsvector` generadas y almacenadas, sus índices GIN, trigger `handle_new_auth_user` que crea perfil y rol común `user` al crear una cuenta (nunca `admin`), función restringida de asignación admin posterior, funciones privadas de autorización (`is_admin`), validación de publicación/categoría primaria, alta y baja de reseña, moderación de contenido/fotos, URLs firmadas, anonimización/baja de cuenta, `search_public_catalog` y consultas PostGIS. Agregar triggers de modificación de perfil si se necesitan para timestamps. Toda función `SECURITY DEFINER` fija `search_path`; las operaciones mutables tienen `EXECUTE` revocado a `PUBLIC`, `anon` y `authenticated` y solo permiso para el rol de servidor, con validación interna del usuario/administrador y auditoría. `is_admin()` es una excepción read-only de alcance propio necesaria para políticas RLS. `search_public_catalog` es `SECURITY INVOKER`, solo lectura y expresamente concedida a `anon`/`authenticated`; no se considera función privilegiada.
9. **`20261222090009_rls_grants_and_storage_policies.sql`** — activar RLS en todas las tablas expuestas, revocar grants amplios, crear políticas separadas por operación y rol, configurar políticas `storage.objects` por bucket/propietario/acción y hacer pruebas de denegación. No conceder lectura anónima del bucket privado.
10. **`20261222120000_public_views_security_invoker.sql`** — conservar las tres vistas públicas con `security_barrier` y `security_invoker`, columnas de precio explícitas y grants mínimos.
11. **`20261223100000_account_deletion_guard.sql`** — instalar el trigger transaccional de baja Auth, la serialización/protección de última administradora y reutilizar la limpieza de cuenta existente. Esta migración no se ejecuta como parte del trabajo local.

### Rollback y despliegue

- Aplicar primero en proyecto Supabase de desarrollo con backup/snapshot y registro de versión. Ejecutar cada migración por separado y detener el despliegue ante el primer fallo.
- Para rollback, detener primero escrituras y jobs. Retirar políticas/grants de 0009; eliminar triggers, funciones y vistas dependientes (0008 y vistas de 0006); inventariar/exportar y eliminar todos los objetos dentro de cada bucket por Storage API mientras aún existe su metadata; comprobar cero objetos, borrar las políticas de `storage.objects` y recién entonces borrar los buckets de 0005. Si la eliminación de un objeto/bucket falla, detener el rollback: no borrar tablas/colas que todavía permiten identificar y reintentar esos objetos.
- Tras vaciar Storage, eliminar tablas en orden inverso de dependencias (0007 → 0006 → 0005 → 0004 → 0003 → 0002), retirando índices/policies asociados antes de cada tabla. Los índices de tablas se eliminan con sus tablas; las políticas y funciones no, por eso se retiran explícitamente. Borrar el esquema privado del proyecto solo cuando quede vacío. No borrar `auth.users` ni PostGIS/esquema `extensions` si lo comparten otros objetos o proyectos.
- Las migraciones que alteren/eliminen datos no tendrán rollback destructivo automático: usar migración correctiva hacia adelante y restaurar backup si hace falta. La eliminación de objetos Storage no es reversible por DDL; validar el inventario y respaldo antes de borrar. Un rollback solo se considera completo tras verificar ausencia de políticas, buckets, objetos, funciones, triggers, vistas, tablas e índices propios del proyecto.
- Antes de producción: revisar plan de bloqueo/tiempo de índices, respaldar datos, ejecutar migraciones aditivas y comprobar compatibilidad. No habilitar UI contra el esquema hasta completar las pruebas de seguridad.

### Pruebas de seguridad y consistencia requeridas

- Probar como `anon`, usuario A, usuario B, Gonzalo admin y Luciana admin: usuarios comunes no pueden insertar/editar/archivar catálogo, tocar roles, moderar reseñas/precios ni invocar funciones admin; nadie puede elevar su rol mediante perfil, metadata Auth o RPC.
- Para cada función `SECURITY DEFINER` de mutación, verificar grants efectivos (solo `service_role`/servidor) y que llamadas RPC directas desde `anon` o `authenticated` fallen. Confirmar que el servidor rechaza usuario no autenticado, usuario común y admin no autorizado cuando corresponda. Verificar por separado que `is_admin()` solo revela el rol del sujeto actual y que `search_public_catalog` respeta RLS como invocador.
- Confirmar aislamiento de perfiles/favoritos/reseñas/reportes. Usuario A no lee ni elimina archivos pendientes de B. Ninguna carga pendiente/rechazada produce URL pública o firmada de lectura; aprobación y publicación admin habilitan solo fotos aprobadas; retirar/eliminar borra el objeto y la URL deja de servir.
- Crear reseña, eliminarla, verificar nulidad de texto/calificación y limpieza de asociaciones/fotos, y luego crear una nueva reseña para mismo usuario/restaurante. Confirmar que la fila eliminada sigue solo como metadato interno y no aparece en consultas públicas.
- Probar precio publicado, borrador, segunda publicación, retirada de la publicación más reciente y retirada de una antigua: solo la última publicación vigente puede mostrarse, y retirar esa última debe producir resultado vacío.
- Probar búsqueda por nombres, descripciones, platos e ingredientes con enlaces confirmados; verificar que un ingrediente solo conduce a restaurantes/mercados por sus relaciones explícitas y que no encuentra vínculos inferidos. Verificar filtro por cada tipo y permisos públicos.
- Editar un nombre/descripción/instrucción, agregar/eliminar un paso o ingrediente y modificar un vínculo; confirmar que el vector generado se actualiza automáticamente y que cambios en tablas puente aparecen sin refresco manual.
- Probar horarios cerrados, dos franjas, cierre después de medianoche, franja igual de inicio/fin y solapamiento entre días. Validar que solo los casos coherentes pasan.
- Con puntos conocidos de Uruguay, probar radio en metros, orden por distancia y caso sin ubicación. Revisar `EXPLAIN` para confirmar uso del índice GiST en consultas de cercanía.
- Probar límites de archivo, MIME real, dimensión, cuota, frecuencia de reseñas/denuncias, reportes repetidos y cargas concurrentes; no basta con pruebas de interfaz.

## Fuera de alcance inicial

- Pagos y suscripciones.
- Reservas internas.
- Pedidos/delivery.
- Chat entre usuarios y restaurantes.
- Sistema de puntos o gamificación.
