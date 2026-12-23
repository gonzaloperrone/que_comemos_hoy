# Informe de implementación del panel administrativo

Fecha de preparación: 23/12/2026
Proyecto objetivo: Qué comemos hoy
Entorno objetivo: `que_comemos_hoy_dev` (`clvftmundxmfzlrdrqmx`)

## Resumen ejecutivo

Se preparó un primer CMS interno conectado a las tablas, relaciones, funciones y políticas RLS existentes. El alcance incluye administración básica de restaurantes, recetas y mercados; catálogos auxiliares; recomendaciones; moderación de reseñas; previsualización privada; ciclo de vida del contenido y una base de biblioteca multimedia.

No se ejecutaron migraciones remotas, no se modificó producción, no se modificaron usuarios/roles y no se realizaron escrituras remotas durante la preparación de este paquete.

**Esto no significa que el CMS esté listo para producción.** La carga de fotografías queda bloqueada hasta configurar los límites de Storage en Dev; los enlaces a Reels necesitan aplicar la migración nueva en Dev; el catálogo público todavía utiliza mocks; y varias operaciones relacionales se guardan secuencialmente, no en una sola transacción.

## Funcionalidades incluidas

### Estructura y navegación
- Sidebar compacta en escritorio.
- Drawer lateral en móvil, con cierre por Escape, botón de cierre y selección de ruta.
- Resumen con conteos reales de restaurantes, recetas, mercados, reseñas y denuncias.
- Listados con búsqueda y filtro por estado.
- Acceso a recomendaciones, biblioteca, categorías, unidades de venta e historial.

### Restaurantes
- Nombre, slug, descripción, dirección, barrio, ciudad, departamento y nivel de precios.
- Categoría principal, categorías adicionales y etiquetas.
- Contactos y redes (teléfono, WhatsApp, Instagram, web y cómo llegar), con indicador público/privado.
- Horarios por día y múltiples franjas.
- Asociación de platos existentes o creación de platos nuevos.
- Registro de precios como observaciones históricas en borrador.
- Enlace individual a Reel de Instagram mediante `content_links`, condicionado a aplicar la migración incluida.

### Recetas
- Nombre, slug, descripción, categorías, etiquetas, dificultad, porciones y tiempos.
- Ingredientes con cantidad numérica o textual y unidad.
- Reutilización/creación de ingredientes por nombre normalizado.
- Pasos reordenables y numeración consecutiva al guardar.
- Enlace a Reel de Instagram mediante `content_links`, condicionado a aplicar la migración.

### Mercados
- Datos principales y ubicación textual.
- Categorías, etiquetas, contactos y horarios.
- Asociación de productos.
- Registro de precios con cantidad y unidad de venta.
- Gestión de unidades de venta desde Categorías y catálogos.

### Publicación y ciclo de vida
- Guardado de borradores.
- Previsualización privada dentro de `/admin`.
- Publicación mediante `public.publish_catalog_content`, llamada exclusivamente desde servidor con el actor derivado de la sesión.
- Archivo y restauración como borrador.
- Eliminación permanente separada, disponible solo para elementos archivados y protegida por una función transaccional que bloquea dependencias protegidas.

### Recomendaciones editoriales
- Gestión de `public.recommendations`.
- Borrador, publicación y retiro.
- La publicación exige que el restaurante asociado ya esté publicado.

### Reseñas y denuncias
- La sección consulta `public.reviews` y `public.review_reports`, no los mocks.
- Aprobar, rechazar, ocultar/retirar y resolver denuncias usando las funciones protegidas existentes.
- Rechazo y retiro requieren motivo.
- No se implementaron respuestas públicas del administrador porque el esquema actual no tiene una tabla/campo para ellas.
- La moderación detallada de fotografías de reseñas queda pendiente de una interfaz específica.

### Biblioteca multimedia
- Listado de fotografías de restaurantes, recetas y mercados.
- URLs públicas para imágenes aprobadas y URLs firmadas de corta duración para imágenes temporales.
- Carga múltiple preparada, selección de portada, orden, aprobación y eliminación.
- Metadatos de texto alternativo, procedencia, fuente, crédito y referencia de derechos.
- Recorte automático centrado a 4:3 o cuadrado en navegador; no es un recortador manual con control de punto focal.
- Cola de limpieza física de Storage con ejecución manual desde Biblioteca.

## Modelo de permisos y uso de claves

Las migraciones existentes (`20261222090009_rls_grants_and_storage_policies.sql`) revocan permisos amplios de las tablas del catálogo, incluso a `service_role`, y conceden operaciones de catálogo a `authenticated` con RLS de administrador.

Por eso, esta implementación diferencia cuidadosamente:

- **CRUD de metadatos del catálogo e imágenes:** cliente SSR de la sesión autenticada de Luciana, sujeto a RLS.
- **Operaciones privilegiadas de Storage:** cliente administrativo server-only.
- **Publicación, auditoría, cola de limpieza y eliminación permanente:** RPCs `SECURITY DEFINER` restringidas a `service_role`, que verifican internamente el actor administrador.

No se hacen escrituras directas con service role sobre las tablas de catálogo ni sobre las tablas de metadatos de imágenes. `SUPABASE_SECRET_KEY` no se importa en componentes cliente.

## Migración local incluida

Archivo: `supabase/migrations/20261223190000_admin_cms_foundation.sql`

Agrega:
- `public.content_links` para vincular un Reel/video/URL externa con un restaurante, receta o mercado.
- `app_private.catalog_upload_events` para limitación de frecuencia de cargas.
- `public.get_catalog_upload_limits()` y `public.reserve_catalog_photo_upload()` para leer límites y reservar una carga.
- `public.record_admin_audit()` como escritor de auditoría estrechamente limitado.
- `public.enqueue_catalog_storage_cleanup()` como escritor de cola de limpieza limitado.
- `public.admin_delete_archived_catalog_content()` para eliminación permanente transaccional de contenido archivado, con comprobación de dependencias protegidas.

La migración **no** configura valores en `app_private.runtime_limits` ni cambia los límites de `storage.buckets`. La carga multimedia falla de forma segura mientras esos valores sigan nulos.

La migración no ha sido probada en un motor PostgreSQL real en este entorno y no se aplicó en Supabase. Debe revisarse y aplicarse exclusivamente en Dev después de validarla.

## Límites conocidos / pendientes

1. **Storage:** la carga de imágenes está preparada pero deshabilitada hasta aprobar tamaño máximo, ancho/alto máximo, cantidad por contenido, frecuencia, ventana y `file_size_limit` de los buckets.
2. **Recorte:** el editor ofrece recorte automático centrado a 4:3 o cuadrado; no incluye un editor visual para mover libremente el área de recorte.
3. **Reels:** requieren aplicar la migración `content_links` en Dev. El enlace abre Instagram; no se descarga ni incrusta el video.
4. **Catálogo público:** las páginas públicas principales todavía usan datos de demostración. Publicar en Supabase no hace que el contenido aparezca ya en la web pública; la integración de lectura pública es una etapa aparte.
5. **Operaciones relacionales:** categorías, etiquetas, contactos, horarios, ingredientes y pasos se guardan mediante varias operaciones secuenciales. Hay validaciones previas y se evita sobrescribir relaciones si no se pudieron cargar, pero un fallo de red/DB a mitad de secuencia puede dejar una actualización parcial. Para producción conviene mover el guardado agregado a una función transaccional.
6. **Menú de restaurantes:** se permite asociar platos y precios; faltan algunos detalles avanzados como editor completo de ingredientes/categorías e imágenes por plato.
7. **Mercados:** no existe `product_images`; no se inventó esa tabla. Las fotografías son del mercado.
8. **Unidades de venta:** `market_sale_units` está vacía en el esquema inicial. Luciana debe crear las unidades reales que utilice el catálogo antes de registrar precios de mercado.
9. **Reseñas:** no hay soporte de respuestas públicas de administración en el esquema actual.
10. **Borrado permanente:** solo se admite en registros archivados y sin dependencias detectadas. Las FKs son la última barrera para dependencias futuras. Probar exclusivamente con contenido descartable en Dev.
11. **Limpieza Storage:** el proceso se ejecuta manualmente desde Biblioteca; no hay un worker programado.
12. **Geolocalización:** se guardan los campos textuales de ubicación, pero no hay selector de mapa ni autocompletado geográfico integrado.
13. **Moderación de fotos de reseñas:** queda una pantalla específica pendiente; no confundirla con la biblioteca de fotos del catálogo.

## Verificaciones realizadas durante la preparación

- Se inspeccionaron las migraciones y las relaciones del esquema compartido.
- Se revisó el modelo ACL/RLS de la migración 0009 para no utilizar service role en CRUD de tablas que no le conceden ese permiso.
- Se revisó la protección de layout, Server Actions y Route Handlers.
- Parseo sintáctico TypeScript de 96 archivos `.ts`/`.tsx`: sin diagnósticos de sintaxis.
- `tsc --noEmit` no pudo completar porque en esta copia no están instalados los paquetes de Next.js, React, Supabase ni sus tipos. Los errores reportados son principalmente módulos ausentes/JSX types; no equivalen a una validación de tipos del proyecto con dependencias instaladas.
- No se pudieron ejecutar lint ni build en esta copia incompleta.
- No se ejecutó una migración ni se realizaron pruebas contra Supabase remoto.

## Próximos pasos seguros

1. Aplicar el overlay en una copia/branch del repositorio y revisar el diff.
2. Instalar dependencias (`npm ci`) y ejecutar typecheck, lint y build localmente.
3. Revisar la migración CMS en PostgreSQL y aplicarla exclusivamente en Dev.
4. Aprobar límites exactos de Storage, configurarlos en Dev y probar carga con archivos descartables.
5. Probar el CMS con un restaurante y una receta de prueba.
6. Integrar posteriormente el catálogo público con los registros publicados de Supabase.
