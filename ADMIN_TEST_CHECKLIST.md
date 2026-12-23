# Checklist de prueba del CMS en Dev

Utilizar exclusivamente `que_comemos_hoy_dev`. Crear contenido descartable, claramente identificado como QA. No usar información real de restaurantes ni publicar contenido comercial real en esta etapa.

## Acceso y navegación

- [ ] Visitante redirigido fuera de `/admin`.
- [ ] Usuario con rol `user` no entra a `/admin`.
- [ ] Luciana (rol `admin`) puede entrar.
- [ ] Drawer móvil abre, cierra con X, Escape y al elegir una ruta.
- [ ] Navegación desktop funciona.

## Restaurantes

- [ ] Crear borrador.
- [ ] Guardar y volver a editar.
- [ ] Categoría principal y adicionales.
- [ ] Etiquetas.
- [ ] Contactos y visibilidad pública.
- [ ] Horarios con más de una franja por día.
- [ ] Horario nocturno.
- [ ] Menú: asociar plato.
- [ ] Precio en borrador.
- [ ] Previsualización privada.
- [ ] Publicación mediante RPC.
- [ ] Archivar y restaurar como borrador.

## Recetas

- [ ] Crear borrador.
- [ ] Ingredientes numéricos.
- [ ] Ingredientes textuales (por ejemplo, “a gusto”).
- [ ] Evitar ingrediente duplicado.
- [ ] Agregar, quitar y reordenar pasos.
- [ ] Guardar y volver a editar.
- [ ] Previsualización privada.
- [ ] Publicación bloqueada si faltan pasos consecutivos/categoría principal.

## Mercados

- [ ] Crear borrador.
- [ ] Categorías y etiquetas.
- [ ] Contactos y horarios.
- [ ] Asociar producto.
- [ ] Configurar unidades de venta.
- [ ] Registrar precio borrador con cantidad, unidad, fecha y fuente.
- [ ] Publicar/retirar precio sin sobrescribir el historial.

## Multimedia (solo después de configurar límites en Dev)

- [ ] Carga de varios archivos JPEG/PNG/WebP.
- [ ] Tipo no permitido rechazado.
- [ ] Tamaño/dimensiones por encima del límite rechazados.
- [ ] Texto alternativo obligatorio.
- [ ] Procedencia y derechos requeridos cuando corresponda.
- [ ] Imagen queda pendiente en staging.
- [ ] Aprobar mueve la imagen a bucket público.
- [ ] Elegir portada.
- [ ] Reordenar.
- [ ] Eliminar y confirmar limpieza física.

## Reseñas

- [ ] Ver reseñas pendientes reales.
- [ ] Publicar.
- [ ] Rechazar con motivo.
- [ ] Retirar con motivo.
- [ ] Ver denuncias y resolverlas.
- [ ] Confirmar que no aparecen datos mock.

## Seguridad y ciclo de vida

- [ ] Usuario común no puede ejecutar Server Actions de administración.
- [ ] Las acciones derivan actor desde `auth.getUser()`.
- [ ] No se expone service key en cliente.
- [ ] Archivo conserva datos.
- [ ] Restauración devuelve a borrador.
- [ ] Borrado permanente exige slug exacto y solo funciona en archivados.
- [ ] Borrado permanente bloquea dependencias protegidas.
- [ ] Auditoría registra acciones realizadas.

## Después de las pruebas

- [ ] Confirmar que las páginas públicas siguen claramente identificadas como demo mientras usen mocks.
- [ ] No considerar el CMS listo para producción hasta integrar lectura pública y completar las pruebas en móvil/escritorio.
