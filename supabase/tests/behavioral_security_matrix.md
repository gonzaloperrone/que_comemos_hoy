# Matriz de pruebas de comportamiento de seguridad

Estas pruebas requieren un entorno aislado con las diez migraciones instaladas. No ejecutar en un entorno con datos que deban conservarse. Los UUID y contenidos deben pertenecer a cuentas de prueba ficticias, nunca a Gonzalo, Luciana ni usuarios reales.

## Requisitos previos

- Crear por Supabase Auth cuentas dedicadas: usuario A, usuario B y administrador de prueba. La cuenta visitante usa el rol `anon` sin sesión.
- Preparar restaurantes, recetas y mercados publicados y en borrador, un plato publicado, productos relacionados, dos observaciones históricas de precio y categorías válidas.
- Asignar el rol de administrador al usuario de prueba mediante el procedimiento controlado aprobado. No insertar roles desde una sesión común.
- Registrar los UUID de esos fixtures en un manifiesto local ignorado por Git. No guardar tokens, contraseñas ni claves en este archivo.
- Ejecutar el fixture SQL en una transacción explícita y confirmar que todo objeto escrito es transaccional. No subir archivos a Storage en una transacción SQL: las operaciones de Storage no se revierten con `ROLLBACK`.

## Matriz por identidad

| Identidad | Comprobaciones | Resultado esperado |
| --- | --- | --- |
| `anon` | Leer restaurantes, recetas y mercados publicados y las vistas públicas; consultar contenido en borrador por ID; leer tablas privadas; ejecutar RPC de escritura/moderación; acceder a Storage privado. | Solo contenido publicado y vistas autorizadas; cero filas privadas; permisos denegados en escritura, moderación y Storage privado. |
| Usuario A (`authenticated`) | Leer sus favoritos/reseñas pendientes; consultar favoritos/reseñas pendientes de B; intentar editar una reseña; asignar roles; moderar reseñas/fotos; leer una ruta privada de B. | Acceso solo a datos propios permitidos; las operaciones de edición, roles y moderación se deniegan; archivos de B inaccesibles. |
| Usuario B (`authenticated`) | Repetir las comprobaciones de A con propietario opuesto; crear un favorito propio y luego comprobar que A no lo ve. | Aislamiento en ambas direcciones, sin depender de un único caso. |
| Administrador de prueba (`authenticated`) | Crear/editar/publicar/archivar contenido de catálogo; registrar y retirar precio; aprobar/rechazar/publicar/retirar reseña y foto; consultar auditoría y denuncias. | Solo las operaciones administrativas documentadas se permiten; los invariantes de categorías, pasos, precio y moderación siguen aplicándose. |
| Servidor (`service_role`) | Ejecutar únicamente las RPC de servidor autorizadas con `actor_id` derivado del JWT validado; comprobar que no lee/escribe tablas del catálogo directamente. | RPC autorizadas ejecutables; acceso directo a catálogo y datos privados denegado por ACL. Nunca probar esta clave en navegador. |

## Casos transaccionales

Ejecutar en una base desechable o con cuentas/fixtures reservadas. Abrir `BEGIN`, sembrar fixtures ficticios, aplicar cada identidad con `SET LOCAL ROLE` y claims JWT de prueba, ejecutar la aserción y terminar siempre con `ROLLBACK`. La carga de datos inicial debe hacerse con el rol propietario en esa misma transacción; no usar `service_role` como sustituto del propietario para sembrar.

1. **Lectura y RLS:** bajo `anon`, consultar entidades publicadas y en borrador; debe aparecer solo lo publicado. Comprobar también contactos públicos, imágenes aprobadas, relaciones visibles y reseñas publicadas.
2. **Favoritos:** A inserta un favorito publicado. A lo ve; B y `anon` no. B no puede borrar el favorito de A. Todo el caso se revierte.
3. **Reseñas:** A puede ver su reseña pendiente y B no. `anon` no ve la pendiente. Ningún usuario común puede actualizarla, aprobarla ni ver el texto de una reseña eliminada. La eliminación lógica debe vaciar texto/calificación y liberar el índice parcial para una nueva reseña del mismo restaurante. Todo se revierte.
4. **Moderación:** usuario común intenta publicar/aprobar/rechazar reseña o foto y debe recibir denegación. El administrador de prueba puede recorrer estados válidos; fotos no verificadas no se publican.
5. **Precios:** con precio antiguo y precio más reciente publicados, las vistas devuelven el más reciente. Retirar ese precio debe dejar la vista sin fila para ese objeto, aunque exista una observación anterior. Revertir los cambios.
6. **Vistas públicas:** cada rol puede leer las tres vistas según sus grants; las vistas no devuelven borradores, contenido retirado ni columnas de autoría/auditoría.
7. **Storage:** validar rutas reservadas propias, ruta ajena, ruta no reservada y bucket privado mediante permisos/políticas. No hacer uploads en este test SQL. Para bytes, MIME, dimensiones y URLs firmadas, usar objetos sintéticos dedicados y borrado explícito por Storage API; esta parte requiere un entorno aislado separado porque no participa del rollback SQL.
8. **Administración:** sesión autenticada de administrador de prueba realiza cambios autorizados; usuario común intenta la misma operación y debe fallar. Verificar evento de auditoría y rollback.

## Separación de pruebas no ejecutables solo con SQL

- **Cuentas Auth:** hacen falta usuarios de prueba reales de Supabase Auth. No se deben crear ni usar identidades personales durante una auditoría.
- **JWT/RLS real:** claims `sub` y `role` deben ser JWT de prueba emitidos por Auth o configurarse en un entorno local descartable; cambiar claims manualmente no sustituye una prueba de autenticación real.
- **Storage:** upload, descarga firmada, MIME detectado desde bytes y limpieza necesitan Storage API y archivos sintéticos. No ejecutar remotamente sin un bucket/namespace de test acordado y limpieza verificada.
- **Bootstrap administrativo:** no repetir `assign_admin` con actor nulo en una auditoría. El rol de prueba debe prepararse mediante un procedimiento de bootstrap aislado y controlado.
- **Concurrencia y cuotas:** requieren sesiones paralelas y límites aprobados; no se prueban con una sola transacción secuencial.

## Evidencia a registrar

Guardar únicamente nombres de casos, rol de prueba, resultado y error sanitizado. No registrar JWT, cookies, credenciales, cuerpos de fotos ni datos personales. Anotar explícitamente si la prueba se ejecutó en local o en el proyecto de desarrollo.
