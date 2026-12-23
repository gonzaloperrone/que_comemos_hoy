# AGENTS.md — Instrucciones para Codex

## Misión

Construir Qué comemos hoy siguiendo estrictamente `PROJECT_SPEC.md`, `ARCHITECTURE.md`, `DESIGN_SYSTEM.md` y `DATABASE.md`.

## Antes de modificar código

1. Leer este archivo y los documentos del proyecto.
2. Inspeccionar el estado actual del repositorio y `package.json`.
3. No sobrescribir archivos existentes sin inspeccionarlos.
4. No asumir que el repositorio está vacío.
5. Proponer un plan breve y trabajar por tareas pequeñas.
6. Si falta una decisión que cambia la arquitectura o identidad, preguntar antes de improvisar.

## Alcance actual: SOLO PROTOTIPO VISUAL

- No conectar Supabase.
- No crear tablas.
- No implementar auth real ni OAuth.
- No añadir API keys ni secretos.
- No implementar persistencia real de reseñas o favoritos.
- No añadir pagos, reservas ni delivery.
- Usar datos mock centralizados y claramente ficticios.
- Las interacciones de demostración deben identificarse como tales y nunca fingir que guardaron información de forma persistente.
- Las decisiones futuras sobre Supabase y la PWA administrativa se documentan, pero no se implementan en la etapa visual actual.

## Identidad visual obligatoria

- Mantener crema, verde oliva y terracota.
- Usar los tonos aproximados de `DESIGN_SYSTEM.md` hasta recibir el logo original.
- No reintroducir la paleta roja/negra/mostaza.
- Logo temporal tipográfico, aislado en un componente para reemplazarlo fácilmente.
- Mobile First, cálido, gastronómico, amigable y con bordes redondeados.
- No inventar ni redibujar el logo original.

## Idioma obligatorio de la interfaz

- Toda la interfaz visible de Qué comemos hoy debe estar en español, con lenguaje claro y natural para Uruguay.
- Esto incluye el panel administrativo: menús, botones, formularios, campos, filtros, estados, validaciones, errores, confirmaciones, notificaciones, ayudas e instrucciones.
- No exigir conocimientos técnicos ni de inglés para completar tareas habituales desde el panel.
- Mantener en inglés los nombres técnicos internos de tablas, columnas, funciones, políticas y código cuando ayude a conservar convenciones consistentes. No mostrarlos como texto de interfaz salvo que se expliquen en español.

## Reglas de código

- TypeScript strict.
- No usar `any`.
- Server Components por defecto.
- Client Components solo para interactividad necesaria.
- Componentes pequeños, reutilizables y con responsabilidades claras.
- Evitar duplicación.
- No crear carpetas o abstracciones sin uso real.
- Mantener datos mock fuera de los componentes visuales.
- Usar nombres claros en inglés para código y español uruguayo para textos de interfaz.
- Accesibilidad: semántica, labels, focus visible, alt y teclado.
- No introducir dependencias sin justificar su necesidad.
- No hacer refactors no solicitados.

## Forma de trabajo

- Implementar una etapa/pantalla por vez.
- Antes de cambios grandes, informar plan y archivos que se modificarán.
- Al terminar, resumir archivos creados/modificados y decisiones.
- Ejecutar lint, typecheck y build disponibles.
- Corregir errores causados por los cambios.
- No afirmar que tests/checks pasaron si no se ejecutaron.
- Mantener documentación actualizada si cambia una decisión acordada.
- No hacer commit ni push sin autorización explícita del usuario.

## Prioridad de implementación visual

1. Configuración base y sistema visual.
2. Layout global, header y navegación móvil.
3. Inicio.
4. Explorar, búsqueda y filtros visuales.
5. Tarjetas y ficha de restaurante.
6. Categorías y recomendados.
7. Login/registro y cuenta como pantallas de demostración.
8. Panel administrativo de demostración.
9. Estados responsive, accesibilidad y revisión final.

## Datos y enlaces

- Todo restaurante, precio, rating, horario y reseña de muestra debe ser ficticio y claramente de demostración.
- No publicar datos de negocios reales inventados.
- No usar URLs inventadas para WhatsApp, Instagram o reservas.
- Si se usan imágenes remotas, configurar correctamente el origen permitido o usar recursos locales; no dejar URLs rotas.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
