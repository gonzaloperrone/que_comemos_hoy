# Informe de integración de Supabase

## Alcance implementado

- La sesión de la interfaz ya no se obtiene de `localStorage`: `ActivityProvider` escucha Supabase Auth, recupera el usuario actual y carga perfil, rol y favoritos mediante el cliente de navegador con la publishable key.
- El registro envía `first_name` y `last_name` a los metadatos de Auth y dirige el correo de confirmación a `/auth/callback`. La ruta intercambia el código PKCE por una sesión en cookies SSR y valida que la ruta de retorno sea local.
- Se conserva el inicio de sesión con correo y contraseña, el cierre real de sesión y los estados de confirmación/error. La recuperación usa `resetPasswordForEmail`; la actualización usa `updateUser` dentro de la sesión temporal.
- La cuenta lee y actualiza los campos propios de `profiles`. El rol se consulta en `user_roles`; el cliente no puede cambiarlo. El avatar acepta una URL HTTP(S) válida de `public_profiles` o metadatos de Auth.
- Favoritos se leen, agregan y quitan en `favorites`, con el UUID de contenido real y el usuario autenticado. No se copian favoritos anteriores de demostración. Un slug que solo exista en los mocks no se guarda.
- `/admin` comprueba la sesión y el rol desde un Server Component. Las acciones de catálogo vuelven a verificar ambos en servidor y usan el cliente SSR normal, por lo que RLS sigue siendo la barrera de base de datos.
- El panel puede listar, crear, editar y archivar restaurantes, recetas y mercados con los campos principales existentes. No elimina filas.

## Seguridad y límites

- No hay uso de `service_role` ni de secretos en el navegador.
- No se modificó ni ejecutó SQL, ni se hicieron peticiones de escritura o cambios de configuración en Supabase.
- Los formularios de CRUD solo admiten campos de las tablas actuales. Categorías, pasos/ingredientes editables, platos, productos, relaciones, horarios, contactos, geolocalización, precios e imágenes todavía no se conectaron.
- La web pública y sus fichas, portada, búsqueda y recomendaciones siguen usando datos mock. Están identificados como demostración en sus pantallas. Por ello, sus botones de favoritos muestran que el contenido no está en el catálogo real en vez de crear relaciones inventadas.
- Las reseñas y moderación siguen sin integración. Las operaciones de moderación disponibles en SQL están restringidas a servidor y no se expuso una clave privilegiada para llamarlas desde la app.
- La recuperación de contraseña depende de que Supabase Auth admita la URL de callback en sus Redirect URLs. No se probó el envío de correos ni el flujo contra el proyecto remoto durante esta implementación.

## Variables de entorno

Se requieren `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en `.env.local`. Este informe no incluye valores. No se requiere una clave secreta para los flujos implementados.

## Verificaciones

- `npm.cmd run lint`: correcto.
- `npm.cmd run typecheck`: correcto.
- `npm.cmd run build -- --webpack`: correcto; Next.js compiló y generó las rutas, incluidas `/auth/callback`, `/recuperar-contrasena`, `/restablecer-contrasena` y las rutas administrativas.
- No se crearon usuarios de prueba, no se probaron credenciales ni se escribieron datos en Remote. Los recorridos de correo, perfiles, favoritos y CRUD aún requieren validación manual con cuentas QA del proyecto de desarrollo.

## Configuración y prueba manual

1. En Supabase Auth, agregar `http://localhost:3000/auth/callback` a Redirect URLs (y el origen de desarrollo correspondiente). Mantener configurado el correo de confirmación.
2. Ejecutar `npm run dev` desde la carpeta de la aplicación.
3. Registrarse con una cuenta QA y confirmar el correo. El callback debe devolver a `/cuenta?seccion=perfil`; recargar debe conservar la sesión.
4. Iniciar sesión, actualizar nombre/apellido, cerrar sesión y comprobar que la cuenta se vacíe.
5. Para recuperación, solicitar el correo desde `/recuperar-contrasena`, abrir el enlace y guardar una nueva contraseña.
6. Para favoritos, se necesitan contenidos realmente publicados en Supabase; los datos de demostración actuales no se guardan.
7. El acceso a `/admin` requiere que la cuenta ya tenga `admin` asignado en `user_roles` por el procedimiento autorizado del backend. La app no autoasigna ese rol.

## Pendientes

- Cambiar las páginas públicas para leer el catálogo real, búsqueda transversal y fichas desde las relaciones existentes.
- Completar CRUD de categorías y relaciones, pasos/ingredientes, platos/productos, horarios, contactos, coordenadas, precios con auditoría y fotos/Storage respetando límites de carga.
- Integrar lectura y envío de reseñas únicamente mediante funciones de servidor ya aprobadas; completar moderación y pruebas RLS de usuarios QA.
- Generar tipos TypeScript desde el esquema validado y añadir pruebas automatizadas con identidades QA separadas.
- Confirmar configuración de correo, URLs de retorno y restricciones de Auth en el proyecto de desarrollo.

---

## Actualización posterior: panel administrativo CMS

El estado de esta sección reemplaza los límites de CRUD descritos en el informe inicial. Se agregó una implementación más amplia del panel administrativo, documentada con detalle en `ADMIN_IMPLEMENTATION_REPORT.md` y `ADMIN_SETUP.md`.

Incluye gestión de categorías, contactos, horarios, ingredientes y pasos, asociaciones de menú/productos y precios, recomendaciones editoriales, moderación real de reseñas, biblioteca multimedia, vista previa privada, archivo y eliminación permanente condicionada a dependencias.

La migración nueva `20261223190000_admin_cms_foundation.sql` agrega enlaces externos a contenido y controles privilegiados para reservar cargas multimedia. No fue aplicada remotamente. Los límites de Storage siguen deliberadamente sin configurar, por lo que la carga de imágenes falla de forma segura hasta que se aprueben los valores y se configuren los buckets en Dev.

Las páginas públicas todavía utilizan mocks. Publicar contenido en Supabase no hace que aparezca automáticamente en la web pública; esa integración es un bloque de trabajo separado.


## Actualización del CMS administrativo (paquete local preparado)

El overlay del CMS amplía el administrador con listados y formularios para restaurantes, recetas y mercados; categorías, etiquetas y unidades de venta; relaciones de menú/productos y precios; recomendaciones; lectura y moderación de reseñas/reportes; vista previa privada; biblioteca multimedia; navegación móvil tipo drawer; archivo y borrado permanente protegido. El detalle está en `ADMIN_IMPLEMENTATION_REPORT.md`, `ADMIN_SETUP.md` y `ADMIN_TEST_CHECKLIST.md`.

La migración `20261223190000_admin_cms_foundation.sql` incorpora `content_links` y RPCs restringidos para carga, auditoría, limpieza y borrado de contenido archivado. Sigue siendo local y no fue aplicada en Supabase.

Importante: el CRUD de metadatos del catálogo usa la sesión autenticada y RLS, ya que la migración 0009 no concede CRUD directo a `service_role` sobre esas tablas. El cliente administrativo server-only se reserva para operaciones de Storage y RPCs privilegiadas. Los límites de Storage permanecen nulos a propósito; la carga de imágenes seguirá deshabilitada hasta aprobarlos y configurarlos exclusivamente en Dev.

El catálogo público continúa utilizando mocks. La publicación desde el CMS actualiza Supabase, pero no hace que los registros aparezcan en las páginas públicas hasta implementar y probar la integración de lectura pública.
