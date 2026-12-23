# ARCHITECTURE.md — Arquitectura técnica

## 1. Stack

- Next.js App Router.
- React.
- TypeScript strict.
- Tailwind CSS.
- ESLint.
- Playwright para E2E en la etapa adecuada.

Supabase, PostgreSQL y Vercel quedan previstos para fases posteriores. No integrarlos en la fase visual.

## 2. Principios

- Server Components por defecto.
- Client Components solo para interacciones que requieren estado, eventos o APIs del navegador.
- Separar UI, datos mock y lógica de presentación.
- Componentes pequeños, cohesivos y reutilizables.
- No crear una capa genérica de servicios antes de tener un caso de uso real.
- No usar `any`; preferir tipos explícitos.
- Evitar dependencias adicionales si la plataforma ya resuelve la necesidad.
- No mezclar contenido de demostración con futura lógica de backend.
- No incluir secretos ni credenciales en el repositorio.

## 3. Estructura propuesta

```text
que-comemos-hoy/
├── public/
│   ├── images/
│   ├── icons/
│   └── brand/
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── page.tsx
│   │   │   ├── explorar/
│   │   │   ├── categorias/[slug]/
│   │   │   ├── restaurantes/[slug]/
│   │   │   └── recomendados/
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   └── registro/
│   │   ├── (account)/
│   │   │   └── mi-cuenta/
│   │   ├── admin/
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/
│   │   └── layout/
│   ├── features/
│   │   ├── restaurants/
│   │   ├── dishes/
│   │   ├── search/
│   │   ├── reviews/
│   │   ├── recommendations/
│   │   ├── auth/
│   │   └── admin/
│   ├── data/
│   │   └── mock/
│   ├── lib/
│   │   └── utils/
│   └── types/
├── tests/
│   └── e2e/
├── .env.example
├── AGENTS.md
├── ARCHITECTURE.md
├── DATABASE.md
├── DESIGN_SYSTEM.md
├── PROJECT_SPEC.md
└── README.md
```

### Convenciones

- `app/`: rutas, layouts y composición de páginas; evitar lógica de negocio extensa.
- `components/ui/`: componentes genéricos (Button, Input, Badge, Dialog, etc.).
- `components/layout/`: Header, Footer, navegación.
- `features/`: componentes y lógica específicos de cada dominio.
- `data/mock/`: datos ficticios centralizados para el prototipo.
- `lib/`: utilidades compartidas pequeñas y sin estado de UI.
- `types/`: tipos compartidos solo cuando realmente se reutilicen.
- `public/`: recursos estáticos de marca e imágenes.

No crear carpetas `html`, `css` y `js` separadas: Next.js utiliza componentes TSX y estilos organizados por Tailwind/CSS. No crear archivos vacíos para “completar” el árbol.

## 4. Componentes y límites

- Las páginas ensamblan secciones y componentes.
- Los componentes visuales no deben consultar datos directamente.
- Los datos mock se importan desde `data/mock`.
- Las interacciones cliente se mantienen cerca del componente que las necesita.
- Extraer componentes cuando se repitan o tengan una responsabilidad clara.
- No crear un componente para cada elemento HTML trivial.

## 5. Futuro acceso a datos

En fases posteriores, introducir una capa de acceso a datos para reemplazar los mocks. Evitar acoplar las páginas a Supabase directamente. Definir contratos/tipos y repositorios cuando se implemente el backend, no anticipar una arquitectura compleja ahora.

## 6. Futuro Supabase

Previsto:
- Auth: email/password y Google OAuth.
- PostgreSQL.
- Storage para fotos.
- RLS para proteger datos y roles.
- Validación del lado servidor.
- Roles: visitante, usuario y administrador.

No implementar ahora ni añadir claves de Supabase.

## 6.1 PWA administrativa futura

- La PWA administrativa reutilizará la misma aplicación Next.js y la misma base Supabase que la web pública; no se creará una aplicación independiente ni se duplicará el backend.
- Se instalará en Windows y abrirá en una ventana independiente. Su nombre será **Qué comemos hoy – Administración** y tendrá ícono y acceso directo propios.
- Su URL inicial llevará directamente a `/admin`. La web pública continuará accesible desde el navegador y no dependerá de instalar la PWA.
- Gonzalo y Luciana tendrán cuentas individuales. La sesión se mantendrá de forma segura entre aperturas mientras permanezca vigente; cuando caduque, se pedirá autenticación otra vez.
- La autorización de administrador se comprobará en el servidor para cada ruta y operación protegida, además de las políticas de base de datos. Ocultar enlaces en la interfaz no constituye autorización.
- El manifiesto de instalación, los íconos y el comportamiento de ventana corresponden a una etapa futura. No implementar PWA, sesión real ni conexión a Supabase durante la fase visual actual.

## 7. Calidad

Scripts esperados:
- `dev`
- `build`
- `start`
- `lint`
- `typecheck` (si se configura)

Antes de finalizar una tarea, ejecutar los checks relevantes y reportar cualquier fallo. No afirmar que una prueba pasó si no se ejecutó.

## 8. Accesibilidad y rendimiento

- HTML semántico.
- Labels asociados a inputs.
- Focus visible.
- Contraste suficiente.
- Alt en imágenes.
- Respetar `prefers-reduced-motion`.
- Imágenes optimizadas; usar `next/image` cuando corresponda.
- Evitar animaciones pesadas y dependencias de UI innecesarias.
