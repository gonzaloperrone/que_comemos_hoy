# Instalación y prueba del CMS administrativo

## 1. Antes de aplicar el paquete

- Hacé una copia de seguridad local del repositorio o guardá los cambios actuales en un commit local.
- Confirmá que estás en la rama `feature/auth-supabase-real`.
- Verificá que `.env.local` apunta a `que_comemos_hoy_dev` (`clvftmundxmfzlrdrqmx`).
- No compartas `.env.local`, `.env.qa` ni claves.
- No ejecutes migraciones en el proyecto principal.

## 2. Aplicar el paquete de archivos

El ZIP de entrega es un **overlay**: contiene archivos nuevos y archivos completos que reemplazan sus versiones actuales. Extraé el contenido en la raíz de `que_comemos_hoy`, manteniendo las rutas y aceptando reemplazar los archivos cuando Windows lo solicite.

No borres carpetas existentes. El paquete no incluye `.env*`, `node_modules`, `.next`, `.git` ni `supabase/.temp`.

## 3. Instalar y validar localmente

Desde la carpeta del proyecto, en PowerShell:

```powershell
npm ci
npm run typecheck
npm run lint
npm run build
```

No continúes con migraciones si alguna de estas comprobaciones falla. Guardá los mensajes completos para diagnóstico.

## 4. Migración de enlaces y RPCs CMS

La migración nueva es:

`supabase/migrations/20261223190000_admin_cms_foundation.sql`

No fue aplicada remotamente. Revisala antes de ejecutar. Cuando la apruebes, aplicala únicamente en `que_comemos_hoy_dev` (`clvftmundxmfzlrdrqmx`), usando una CLI correctamente enlazada a Dev o el SQL Editor de Dev.

No la apliques en producción.

Esta migración crea la tabla `content_links` y RPCs limitadas para reserva de carga, auditoría, cola de limpieza y eliminación permanente de contenido archivado.

## 5. Fotografías: deliberadamente deshabilitadas

El endpoint de carga devuelve HTTP 503 mientras los límites de `app_private.runtime_limits` estén nulos. Es un comportamiento de seguridad, no un error de interfaz.

Antes de habilitar las cargas hay que aprobar y configurar:
- Tamaño máximo por archivo.
- Ancho y alto máximos.
- Máximo de fotos por contenido.
- Máximo de cargas por ventana temporal.
- Duración de la ventana.
- `file_size_limit` del bucket `catalog-staging` y `catalog-public`.
- MIME types permitidos.

El valor `max_photos_per_entity` también se utiliza en un trigger de PostgreSQL, por lo que no alcanza con cambiar únicamente el endpoint.

No se asignaron valores arbitrarios en la migración. La configuración debe realizarse únicamente en Dev y revisarse antes de habilitar el uploader.

## 6. Primera prueba de administración sin imágenes

1. Iniciar sesión con Luciana.
2. Abrir `/admin`.
3. Comprobar que aparecen conteos reales y enlaces del panel.
4. Abrir Restaurantes y crear un registro descartable como borrador.
5. Completar nombre, descripción y al menos una categoría principal.
6. Guardar y volver a abrir el registro.
7. Comprobar que se recuperaron los campos relacionados.
8. Crear una receta descartable con ingredientes y pasos consecutivos.
9. Guardar la receta y volver a editarla.
10. No publicar contenido real todavía: las páginas públicas continúan usando mocks hasta completar su integración.

## 7. Después de aplicar la migración y habilitar límites

- Probar una imagen JPEG, PNG y WebP.
- Probar un tipo no permitido.
- Probar un archivo por encima del tamaño permitido.
- Revisar preview, texto alternativo, procedencia y derechos.
- Aprobar una imagen y verificar que pasa de `catalog-staging` a `catalog-public`.
- Seleccionar portada y ordenar la galería.
- Probar la cola de limpieza.
- Pegar un enlace de Reel de Instagram y verificar que abre el enlace original.

## 8. Eliminación permanente de contenido

La eliminación permanente solo está disponible para registros archivados y sin dependencias protegidas. Probala exclusivamente con contenido descartable en Dev. Si hay favoritos, reseñas, recomendaciones, menú, productos, precios o fotografías asociados, la operación debe bloquearse o una FK debe impedirla.

Preferí archivar. No utilices esta función sobre registros reales antes de revisar dependencias.

## 9. Funcionalidades que siguen pendientes

- Integrar las páginas públicas para leer registros publicados de Supabase.
- Respuestas públicas a reseñas (no existe estructura en el esquema actual).
- Moderación detallada de fotos de reseñas.
- Selector de mapa/autocompletado geográfico.
- Editor avanzado de ingredientes/categorías/fotografías de platos.
- Fotografías individuales de productos (no existe `product_images`).
- Worker programado de limpieza de Storage; por ahora se ejecuta manualmente.
