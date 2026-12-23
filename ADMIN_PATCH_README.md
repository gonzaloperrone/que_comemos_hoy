# Paquete de cambios del panel administrativo

Este ZIP es un overlay para el repositorio existente `que_comemos_hoy`; no es una copia completa del proyecto.

## Aplicación

1. Cerrá el servidor local de Next (`Ctrl+C`).
2. Hacé una copia local de la carpeta o asegurate de poder volver a la rama/commit anterior.
3. Extraé el contenido del ZIP directamente en la raíz del repositorio `que_comemos_hoy`.
4. Aceptá reemplazar archivos cuando Windows lo solicite.
5. No borres otros archivos o carpetas del proyecto.
6. Abrí PowerShell en la raíz del repositorio y ejecutá `npm ci`, `npm run typecheck`, `npm run lint` y `npm run build`.

## Seguridad

- El paquete no contiene `.env.local`, `.env.qa`, claves, `node_modules`, `.next`, `.git` ni metadatos locales de Supabase CLI.
- No se ejecutó ninguna migración remota.
- No se modificó el proyecto principal.
- La migración `20261223190000_admin_cms_foundation.sql` debe revisarse y aplicarse exclusivamente en `que_comemos_hoy_dev` después de validar el SQL.
- La carga de fotografías permanece deshabilitada hasta configurar límites aprobados en `app_private.runtime_limits` y `storage.buckets` del proyecto Dev.

## Alcance y límites

Leer `ADMIN_IMPLEMENTATION_REPORT.md`, `ADMIN_SETUP.md` y `ADMIN_TEST_CHECKLIST.md` antes de usar el panel. El paquete implementa un primer CMS conectado al esquema actual, pero no significa que todos los módulos estén terminados para producción. En particular, el catálogo público sigue usando mocks hasta desarrollar su integración de lectura con Supabase.
