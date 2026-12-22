# QuÃ© comemos hoy

GuÃ­a gastronÃ³mica para descubrir restaurantes, platos y experiencias en Uruguay.

## Estado del proyecto

**Fase actual: prototipo visual (frontend).**

El objetivo inmediato es construir una experiencia navegable y responsive, priorizando celulares y manteniendo una excelente adaptaciÃ³n a escritorio. En esta fase no se implementan backend, autenticaciÃ³n real, base de datos, reseÃ±as persistentes ni pagos.

## DirecciÃ³n del producto

QuÃ© comemos hoy combina:

1. **Explorar restaurantes:** catÃ¡logo curado, bÃºsqueda por restaurante o plato, categorÃ­as, barrio y precios informativos.
2. **Recomendados por QuÃ© comemos hoy:** selecciÃ³n editorial de lugares visitados y recomendados por la creadora.

La recomendaciÃ³n editorial no se compra. Cualquier contenido patrocinado futuro debe identificarse claramente.

## Stack previsto

- Next.js (App Router)
- React
- TypeScript con modo estricto
- Tailwind CSS
- ESLint
- Playwright para pruebas E2E cuando corresponda
- Supabase previsto para una fase posterior
- Vercel previsto para despliegue

Usar versiones estables compatibles entre sÃ­ al inicializar el proyecto. No instalar dependencias innecesarias.

## Fases

### Fase 1 â€” Prototipo visual
- Sistema visual y componentes.
- Inicio, exploraciÃ³n, resultados, categorÃ­as, ficha de restaurante, recomendados, acceso/registro visual, cuenta visual y administraciÃ³n visual.
- NavegaciÃ³n funcional entre pantallas.
- Datos mock centralizados.
- Responsive y estados visuales.
- Sin backend.

### Fase 2 â€” Backend y datos
- Supabase/PostgreSQL.
- Esquema, polÃ­ticas RLS, Storage y servicios de datos.
- Sustituir mocks por datos reales.

### Fase 3 â€” Cuentas y comunidad
- Email/contraseÃ±a y Google OAuth.
- Favoritos persistentes.
- ReseÃ±as, fotos, ediciÃ³n, denuncias y moderaciÃ³n.

### Fase 4 â€” AdministraciÃ³n y publicaciÃ³n
- CRUD real.
- Seguridad, pruebas, accesibilidad, rendimiento y despliegue.

## Identidad visual

La identidad debe conservar la marca existente: fondo crema, verde oliva, terracota, formas redondeadas, tipografÃ­a amigable y recursos gastronÃ³micos. No sustituirla por una paleta roja/negra/mostaza.

Los tonos documentados son aproximados hasta disponer del archivo original del logo. El logo debe ser reemplazable sin rehacer el header ni las pantallas.

## Desarrollo local

Una vez creado el proyecto:

```bash
npm install
npm run dev
```

Abrir la URL local que indique Next.js.

Comandos de calidad esperados (ajustar a `package.json`):
```bash
npm run lint
npm run build
```

## Principios

- Mobile First.
- Componentes reutilizables y con responsabilidad clara.
- TypeScript estricto.
- No duplicar componentes ni lÃ³gica.
- No crear abstracciones prematuras.
- Accesibilidad y semÃ¡ntica HTML.
- No inventar datos reales: el contenido de muestra debe identificarse como demo.
- Mantener documentaciÃ³n y decisiones actualizadas.
