# Supabase: migraciones y operación segura

`migrations/` es la fuente oficial de SQL. Las nueve migraciones base y la corrección de vistas `20261222120000_public_views_security_invoker.sql` se aplicaron previamente en `que_comemos_hoy_dev`; la migración de protección de baja `20261223100000_account_deletion_guard.sql` es nueva en este checkout y **no está aplicada**. No se ejecutó ningún SQL remoto en esta etapa.

## Orden y alcance

1. `20261222090001_extensions_and_schema.sql`: PostGIS en `extensions` y esquema privado `app_private`.
2. `20261222090002_identity_and_shared_catalogs.sql`: perfiles, roles y catálogos compartidos.
3. `20261222090003_primary_content.sql`: restaurantes, recetas, mercados y ubicación PostGIS.
4. `20261222090004_content_relations.sql`: relaciones, categorías, etiquetas, ingredientes y `recipe_steps`.
5. `20261222090005_business_details_and_media.sql`: horarios, contactos, imágenes y buckets.
6. `20261222090006_prices_and_editorial.sql`: observaciones de precios, vistas vigentes y recomendaciones.
7. `20261222090007_reviews_favorites_and_audit.sql`: reseñas, fotos, favoritos, auditoría y controles internos.
8. `20261222090008_private_functions_and_search.sql`: validaciones, operaciones de servidor y búsqueda transversal.
9. `20261222090009_rls_grants_and_storage_policies.sql`: RLS, permisos explícitos y Storage.
10. `20261222120000_public_views_security_invoker.sql`: vistas públicas con invocador y columnas/grants mínimos.
11. `20261223100000_account_deletion_guard.sql`: trigger transaccional para limpiar datos de cuenta durante `auth.admin.deleteUser` y bloquear la baja de la última administradora activa.

Las migraciones no agregan datos de administradores. `handle_new_auth_user` solo crea el perfil y el rol común. La promoción de Gonzalo y Luciana se hace después de crear cada usuario Auth, mediante `assign_admin` desde servidor con `service_role`; nunca se habilita autoasignación.

La baja de cuentas se mantiene deshabilitada por defecto. El endpoint solo queda habilitado cuando `ACCOUNT_DELETION_ENABLED=true` se configura en el entorno de servidor **después** de aplicar y verificar la migración 11. El servidor requiere una reautenticación reciente y obtiene la identidad exclusivamente de la cookie validada; no acepta `user_id` del cliente. La clave administrativa permanece server-side.

## Límites aún sin valor aprobado

`DATABASE.md` exige topes numéricos para archivos, cantidades de fotos, longitud de texto y frecuencia de reseñas, denuncias y cargas, pero todavía no fija sus valores. La fila de `app_private.runtime_limits` queda con valores `NULL`, y las RPC que dependen de ellos fallan cerradas. La política de Storage para `review-media` también exige que `storage.buckets.file_size_limit` esté configurado; su límite debe coincidir con `max_upload_bytes`. Las subidas de catálogo deben permanecer deshabilitadas en el servidor hasta que se acuerden límites y se valide MIME real, dimensiones, conteo y autorización. No llenar esos valores con defaults arbitrarios.

El catálogo `market_sale_units` también empieza vacío. Hasta que se apruebe una lista de unidades, no se puede publicar un precio de producto de mercado. Los nombres técnicos de estados permanecen en inglés; la interfaz debe presentarlos en español según la decisión de producto.

## Operaciones de Storage

- `catalog-staging` y `review-media` son privados. No existe política de lectura pública ni de escritura directa para el catálogo.
- `catalog-public` es público para descarga por ruta conocida; no se concede listado ni modificación directa a visitantes. El servidor debe validar que la fila de imagen del catálogo está aprobada y que el objeto se copió/movió al bucket público antes de publicar su ruta.
- Para fotos de reseñas, `request_review_photo_upload` reserva una ruta privada con formato `user_id/review_id/photo_id.ext`. El servidor valida la sesión y entrega una URL firmada de subida de corta duración para esa ruta. Storage RLS restringe la carga al titular y a la reserva pendiente.
- `approve_review_photo`, `reject_review_photo`, `publish_review_photo` y `withdraw_review_photo` son operaciones administrativas. Para lectura pública, solo `published_review_photo_path` devuelve la ruta de una foto publicada de una reseña publicada. El servidor genera entonces una URL firmada de lectura de corta duración; nunca firma ni entrega rutas pendientes/rechazadas.
- La limpieza física se realiza con Storage API desde un worker de servidor usando `storage_cleanup_jobs`. El worker elimina el objeto y marca el trabajo completado; los errores se guardan sanitizados. No usar URLs firmadas como registros permanentes.
- La API de Storage no participa en la transacción PostgreSQL: si falla una copia o un borrado, conservar la cola y reintentar de forma idempotente. No marcar una foto pública hasta verificar la existencia de su objeto final.

Las RPC privilegiadas reciben `actor_id`, pero solo se conceden a `service_role`. El backend debe derivar `actor_id` del JWT ya validado y no aceptar ese identificador desde campos controlados por el cliente. El CRUD del catálogo se hace con la sesión autenticada del administrador y las políticas `is_admin()`; `service_role` no recibe acceso directo a esas tablas. Nunca enviar la clave `service_role` al navegador.

Los permisos son explícitos por objeto. `0008` revoca el `EXECUTE` predeterminado solo en las 44 funciones creadas por este proyecto; no cambia ACLs de otras funciones en `public` ni de extensiones. `0009` revoca/grants de tabla solo sobre las tablas y vistas propias enumeradas, activa RLS solo en las 47 tablas propias, y no toca secuencias de Supabase ni de extensiones. `anon`/`authenticated` reciben solo las lecturas y escrituras protegidas por sus políticas; `service_role` obtiene las 18 operaciones de servidor enumeradas y acceso directo mínimo a `app_private.runtime_limits` (SELECT/UPDATE) y `storage_cleanup_jobs` (SELECT/UPDATE). No se otorga `EXECUTE` sobre funciones internas de `app_private` ni acceso directo de `service_role` al catálogo/reseñas. La RPC geográfica es `SECURITY DEFINER` para encapsular PostGIS sin otorgar `USAGE` en `extensions`; por eso devuelve exclusivamente restaurantes/mercados publicados y sus distancias, y la prueba de invariantes comprueba ese filtro. Recibe longitud/latitud como números y construye el punto PostGIS internamente.

## Validación antes de aplicar

No aplicar a producción directamente. En una fase autorizada:

1. Crear un proyecto Supabase de desarrollo aislado y verificar que la extensión PostGIS está disponible. Confirmar que el bucket no se comparte con otros productos.
2. Revisar `DATABASE.md`, las nueve migraciones y las políticas con el equipo; fijar límites numéricos, lista de unidades, retención y protocolo de moderación.
3. Guardar un backup/snapshot. Aplicar las migraciones en orden en el entorno local/de desarrollo con la herramienta Supabase CLI compatible con la versión elegida. No ejecutar `db reset` contra un proyecto que contenga datos a conservar.
4. Ejecutar `tests/security_and_invariants.sql` con `psql` conectado al proyecto de desarrollo y completar la matriz de roles descrita abajo usando cuentas de prueba separadas.
5. Revisar errores, `EXPLAIN` de búsquedas geográficas y consultas de búsqueda, y probar cargas reales con tamaños máximos aprobados.
6. Solo después de aprobación explícita, conectar la aplicación y planificar el despliegue al proyecto remoto. No usar `db push` hasta tener revisado el diff de migraciones y confirmado el destino.

Comandos orientativos para una futura revisión local (no se ejecutaron en esta tarea): `supabase start`, `supabase migration list` y, en una instancia local desechable, aplicar migraciones con el flujo documentado por la versión instalada de Supabase CLI. `supabase db reset` recrea la base local y puede borrar datos; reservarlo a una instancia descartable. Para remoto, hacer backup, revisar el diff y obtener aprobación antes de `supabase db push`.

### Controles adicionales de esta revisión

- La carga de fotos solo se habilita si `review-media` es privado, su `file_size_limit` coincide exactamente con `app_private.runtime_limits.max_upload_bytes` y `allowed_mime_types` contiene exactamente `image/jpeg`, `image/png` e `image/webp`.
- Los datos enviados por el navegador (MIME, tamaño y dimensiones) sirven únicamente para un rechazo preliminar. Después de la subida, un backend/worker confiable debe inspeccionar el objeto real: leer sus bytes, detectar el MIME mediante firma/formato, decodificarlo, medir dimensiones y tamaño, y comprobar extensión y límites. No debe confiar en `Content-Type` ni en metadatos declarados por el cliente. Solo entonces puede llamar `verify_review_photo_upload`; ante fallo debe llamar `reject_unverified_review_photo` para encolar el borrado. Ambas RPC son exclusivas de servidor.
- `search_nearby_public_catalog` permanece cerrada hasta que se configure `max_search_radius_meters` con un valor aprobado. La función rechaza radios mayores a ese máximo; no se define aquí un valor por defecto.
- El bootstrap inicial de `assign_admin` con `actor_user_id = NULL` solo puede ejecutarse desde un procedimiento único y controlado en servidor, tras confirmar la cuenta Auth objetivo. Nunca se debe exponer al cliente ni incluir un `service_role` en el navegador.

## Pruebas funcionales pendientes en entorno aislado

Crear por el flujo de Auth cuentas separadas para visitante anónimo, usuario A, usuario B y dos administradores de prueba (no usar datos personales de Gonzalo o Luciana). Con la sesión de cada persona, comprobar:

- Visitante y usuarios comunes no pueden editar catálogo, roles, reseñas ajenas, precios ni moderación; no pueden ejecutar RPC administrativas ni leer buckets privados.
- A solo ve/borra sus favoritos y sus reseñas pendientes; B no puede leer ni eliminar archivos pendientes de A. Usuario común no puede editar una reseña. Eliminar una reseña debe limpiar texto/calificación/asociaciones, liberar la restricción parcial y permitir crear otra para el mismo restaurante.
- Una reseña y cada imagen pasan por moderación independiente; rechazar o retirar encola el archivo. Solo la pareja reseña/foto publicada obtiene URL firmada de lectura.
- Una foto pendiente no obtiene URL de lectura pública. Una publicación nueva de precio sustituye a la anterior; retirar la más reciente deja vacío el precio vigente incluso si hay una anterior publicada.
- Probar horas cerradas, franjas múltiples, cruce de medianoche y solapamiento; probar publicación sin/con categoría primaria y pasos de receta consecutivos.
- Probar búsqueda por cada tipo y por relaciones confirmadas. Un ingrediente conduce a restaurantes o mercados solo mediante enlaces explícitos; no se deben inferir relaciones por nombres.
- Probar búsquedas de radio PostGIS con coordenadas WGS84 conocidas, SRID 4326, longitud/latitud y revisar el plan para confirmar GiST.
- Probar tipos MIME reales, cargas grandes, dimensiones, concurrencia, cuotas y frecuencia una vez configurados los límites aprobados.

## Rollback

No existe rollback automático seguro para datos o Storage. En una instancia autorizada, detener primero escritura y workers; respaldar/inventariar filas y objetos. Retirar grants/policies y funciones de `0009`/`0008`; vaciar los objetos de los tres buckets mediante Storage API mientras la tabla de cola todavía existe; confirmar cero objetos; borrar políticas `storage.objects` y buckets. Si algún borrado falla, detener el rollback y conservar las tablas/cola para reintentar.

Después, retirar dependencias SQL en orden inverso (`0008`, `0007`, `0006`, `0005`, `0004`, `0003`, `0002`, `0001`), quitando triggers, funciones y vistas antes de tablas que referencian. No borrar `auth.users`, PostGIS o el esquema `extensions` si son compartidos. Comprobar explícitamente que no queden policies, grants específicos, funciones, triggers, vistas, tablas, índices propios ni objetos/buckets. Para cambios destructivos, preferir una migración correctiva hacia adelante o restaurar backup; Storage no se restaura con DDL.

La migración `0001` no elimina extensiones en rollback porque PostGIS puede ser compartido. Se deben inventariar objetos ajenos antes de retirar `app_private`.
