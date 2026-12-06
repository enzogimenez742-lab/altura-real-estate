# ALTURA — plataforma inmobiliaria

React + TypeScript + Vite + Tailwind CSS + Supabase (esquema listo).

## Inicio rápido
```bash
npm install
npm run dev        # http://localhost:5173
npm run build
```
Funciona sin configuración en **modo demo**: 24 propiedades ficticias (fotos de picsum.photos), estado guardado en `localStorage`.

**Cuentas demo:** `admin@altura.com / admin123` · `ana@altura.com / agent123` · `user@altura.com / user123`

## Qué incluye
- **Home:** buscador (comprar/alquilar/temporal), destacadas, categorías, agentes, estadísticas.
- **Explorador:** filtros combinados (ubicación, precio, tipo, habitaciones, superficie, antigüedad, amenities), orden, paginación, vista lista/mapa, guardar búsqueda con alerta.
- **Detalle:** carrusel y miniaturas, características, mapa OpenStreetMap (sin API key), agente, WhatsApp, consulta validada, favoritos, similares, calculadora de financiación, SEO (title, meta description, JSON-LD).
- **Usuarios:** registro/login, perfil editable, favoritas, consultas, búsquedas guardadas, historial.
- **Agentes:** crear/editar/eliminar, imágenes, estados, consultas y leads, visitas. Toda publicación nueva o editada queda **pendiente**.
- **Admin:** aprobar/rechazar, roles, eliminar usuarios, estadísticas, registro de actividad.
- **Extras:** comparador (hasta 3), alertas de nuevas coincidencias.

## Permisos
| Rol | Puede |
|---|---|
| Visitante | ver publicadas, consultar |
| Usuario | + favoritos, búsquedas, historial |
| Agente | + gestionar sus propiedades y leads |
| Admin | todo, incluida la moderación |

## Arquitectura
`src/types.ts` modelos · `src/data.ts` semillas · `src/store.tsx` estado + persistencia · `src/lib.ts` filtros, formato y cliente Supabase · `src/App.tsx` páginas.

## Conectar Supabase
1. Crear proyecto y ejecutar `supabase/schema.sql` (tablas, RLS, trigger de perfiles).
2. Crear bucket público `property-images`.
3. Copiar `.env.example` a `.env` con URL y anon key (`src/lib.ts` exporta `supabase`).
4. Reemplazar en `src/store.tsx` las mutaciones locales por llamadas a `supabase.from(...)` y `supabase.auth`. Las reglas de permisos ya están en las políticas RLS.

## Limitaciones del modo demo
- Las contraseñas se guardan en claro en localStorage: **solo demo**; en producción usar Supabase Auth.
- El mapa del explorador es un plano de pines proporcional; el detalle usa OpenStreetMap embebido. Para mapa real, integrar Leaflet o Google Maps.
- Imágenes por URL (no hay subida de archivos hasta conectar Storage).
