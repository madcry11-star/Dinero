# Mi Dinero Claro

App de finanzas personales para saber **cuánto puedes gastar hoy**. Next.js 14 + TypeScript + Tailwind + Supabase + Recharts, instalable como PWA.

## Puesta en marcha (≈15 min)

1. **Supabase** (gratis): crea un proyecto en supabase.com → *SQL Editor* → pega y ejecuta `supabase/migrations/001_init.sql`.
2. En Supabase → *Authentication → Providers*: deja **Email** activo. Para probar rápido, desactiva "Confirm email" (luego puedes volver a activarlo).
3. Copia `.env.example` a `.env.local` y pega la URL y la *anon key* (Supabase → *Project Settings → API*).
4. Instala y corre:
   ```bash
   npm install
   npm run dev      # http://localhost:3000
   npm run typecheck
   ```
5. Crea tu cuenta en la pantalla de entrada. Se crean solos tu plan y tus 7 facturas.

> El service worker solo se registra en producción (`npm run build && npm start`, o ya desplegado).

## Desplegar en Vercel (gratis)

1. Sube la carpeta a un repositorio de GitHub.
2. En vercel.com → *Add New Project* → importa el repo.
3. En *Environment Variables* agrega `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. *Deploy*. Vercel te da una dirección `https://….vercel.app` (HTTPS, requisito de las PWA).
5. En Supabase → *Authentication → URL Configuration*, pon esa dirección en **Site URL**.

## Instalarla en tu Android

1. Abre la dirección de Vercel en **Chrome**.
2. Entra a tu cuenta. Toca el botón **📲 Instalar app** (o menú ⋮ → *Instalar app* / *Agregar a la pantalla principal*).
3. Aparece el ícono 🪙 en tu pantalla de inicio y se abre a pantalla completa, sin barra del navegador.

No pasa por Play Store ni cuesta nada. En iPhone: Safari → Compartir → *Agregar a inicio*.

## Cómo calcula "Puedes gastar hoy"

```
disponible del día a día = quincena − ahorro − facturas − súper − salidas con hija − gastos diarios ya hechos
hoy = (disponible al empezar el día) ÷ (días que faltan para el próximo pago) − lo gastado hoy
```
Toda la lógica está en `src/lib/budget.ts` (sin React ni Supabase).

## Ajustes y modo sin conexión

- ⚙️ en Inicio: cambia sueldo, días de pago, meta del fondo, ahorro/súper/hija por quincena y tus facturas.
- Si registras un gasto sin internet, queda guardado en el teléfono y se envía solo al reconectar (cuenta de inmediato en tu "Puedes gastar hoy").

## Supuestos que puedes cambiar

- **Días de pago**: por defecto el 1 y el 15 (se cambian en ⚙️ Ajustes). La quincena 1 cubre del 1 al 14 (gimnasio día 5, luz día 14) y la 2 del 15 a fin de mes (agua 24, últimos días del mes). Si cobras otros días, cámbialos en la tabla `profiles`.
- **Gasto de emergencia** se descuenta del fondo, no del gasto diario.
- **Súper** tiene su propio botón (se descuenta de los $100 de cada quincena).
- La app **no mueve dinero en tu banco**: te dice cuánto transferir y tú lo confirmas. Para automatizarlo de verdad, configura transferencias programadas en tu banco con los mismos montos.

## Siguientes pasos sugeridos

- Notificaciones push de vencimientos.
- Pruebas automáticas de `budget.ts` (Vitest).
