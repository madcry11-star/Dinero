# Mi Dinero Claro · Arquitectura

## 1. Producto

**Para quién:** una persona con salario fijo ($995/mes, dos quincenas), poca educación financiera y estrés al ver muchas cifras.
**Trabajo principal:** responder una sola pregunta cada día: *¿cuánto puedo gastar hoy sin culpa?*

Principios de diseño:
1. Un número grande por pantalla; el resto, escondido o pequeño.
2. Registrar un gasto = 3 toques (categoría → monto → guardar).
3. Lenguaje de apoyo, nunca de regaño (alertas en amarillo antes que en rojo).
4. El dinero de la hija tiene su propio presupuesto: gastarlo no es culpa, es el plan.

## 2. Stack

| Capa | Tecnología | Por qué |
|---|---|---|
| UI | Next.js 14 (App Router) + TypeScript + Tailwind | Rápido, un solo proyecto, buen soporte PWA |
| Gráficas | Recharts | Barras simples y responsivas |
| Datos y auth | Supabase (PostgreSQL + Auth + RLS) | Sin servidor propio; cada fila protegida por usuario |
| Hosting | Vercel | HTTPS gratis (necesario para instalar la PWA) |
| PWA | `manifest.webmanifest` + `sw.js` | Instalable en Android sin tiendas |

```
 Android (PWA instalada)            Vercel                    Supabase
┌────────────────────────┐   ┌──────────────────┐   ┌─────────────────────────┐
│ React (client comps)   │──▶│ Next.js estático │   │ Auth (email+contraseña) │
│ BudgetProvider         │   │ + sw.js          │   │ PostgREST (API auto)    │
│  └ lib/budget.ts       │───┼──────────────────┼──▶│ PostgreSQL + RLS        │
│ Service worker (caché) │   └──────────────────┘   │ Trigger: alta de usuario│
└────────────────────────┘                          └─────────────────────────┘
```

Decisión: **no hay backend propio**. La lógica de cálculo corre en el navegador (`lib/budget.ts`) y la seguridad la da Row Level Security: cada tabla solo deja leer/escribir filas con `user_id = auth.uid()`.

## 3. Modelo de datos

```mermaid
erDiagram
  auth_users ||--|| profiles : tiene
  auth_users ||--o{ plans : define
  auth_users ||--o{ bills : tiene
  auth_users ||--o{ paychecks : recibe
  auth_users ||--o{ expenses : registra
  auth_users ||--o{ savings_deposits : ahorra
  auth_users ||--o{ user_badges : gana
  bills ||--o{ bill_payments : "se paga en"
  paychecks }o--|| plans : "usa quincena"

  profiles { uuid id PK; numeric monthly_income; int payday_1; int payday_2; numeric emergency_goal }
  plans { uuid user_id PK; smallint quincena PK; numeric savings; numeric groceries; numeric daughter }
  bills { uuid id PK; text name; numeric amount; int due_day; smallint quincena; bool is_variable }
  paychecks { uuid id PK; text period_key; smallint quincena; numeric amount; date received_on }
  expenses { uuid id PK; numeric amount; text category; text note; date spent_on }
  bill_payments { uuid id PK; uuid bill_id FK; text period_key; numeric amount; date paid_on }
  savings_deposits { uuid id PK; numeric amount; date made_on; text period_key }
  user_badges { uuid user_id PK; text code PK; timestamptz earned_at }
```

`period_key` = `AAAA-MM-q1` o `AAAA-MM-q2`. Une pagos, facturas pagadas y ahorros con su quincena.

## 4. API

No se escribió una API a mano: Supabase expone PostgREST sobre las tablas (todas con RLS). La app usa:

| Acción | Llamada | Pantalla |
|---|---|---|
| Cargar todo | `GET /rest/v1/{profiles,plans,bills,bill_payments,paychecks,expenses,savings_deposits,user_badges}` | Provider |
| Registrar gasto | `POST /rest/v1/expenses` | Gastar |
| Borrar gasto | `DELETE /rest/v1/expenses?id=eq.{id}` | Inicio |
| Registrar quincena | `POST /rest/v1/paychecks` (+ `POST savings_deposits`) | Recibir |
| Marcar factura pagada | `POST /rest/v1/bill_payments` | Inicio |
| Sumar al fondo | `POST /rest/v1/savings_deposits` | Fondo / Inicio |
| Dar medalla | `POST /rest/v1/user_badges` (upsert) | Provider |
| Entrar / salir | `/auth/v1/token`, `/auth/v1/signup`, `/auth/v1/logout` | Login |

`user_id` se llena solo con `default auth.uid()`; el cliente nunca lo envía.

## 5. Reglas de negocio (`src/lib/budget.ts`)

- **Plan por quincena** (editable en `plans` y `bills`):
  - Q1: ahorro $50 · luz $75 · gimnasio $35 · súper $100 · hija $40 → quedan **$197.50** para el día a día.
  - Q2: ahorro $50 · agua $35 · internet $40 · celular $20 · colegio $25 · gasto fijo $35 · súper $100 · hija $40 → quedan **$152.50**.
  - Entre las dos: **$350/mes ≈ $11.67 al día** (tu ejemplo). La app lo calcula por quincena, que sigue mejor cuándo entra el dinero.
- **Hoy puedes gastar** = (disponible al empezar el día ÷ días hasta el próximo pago) − lo gastado hoy.
  Verde si ≥ 70% del promedio de la quincena, amarillo si menos, coral si te pasaste.
- **Alertas:** diversión ≥ 80%, súper ≥ 90%, ritmo con déficit (tras 3 días), vas bien, factura en ≤ 3 días.
- **Fondo:** ahorros acumulados − gastos "Emergencia". Mes estimado = restante ÷ ahorro planeado mensual.
- **Medallas:** primer mes con ahorro, 30 días con gastos, fondo 25 / 50 / 100%.

## 6. Wireframes (móvil)

```
INICIO                         GASTAR (paso 1)          GASTAR (paso 2)
┌──────────────────────┐      ┌──────────────────┐     ┌──────────────────┐
│ lunes 7 dic    📲 Salir│     │ ¿En qué gastaste?│     │ ← Cambiar        │
│ Hola 👋              │      │ ┌─────┐ ┌─────┐  │     │   🍔 Comida      │
│┌────────────────────┐│      │ │🍔   │ │🏪   │  │     │      $4.50       │
││✅ Puedes gastar hoy││      │ └─────┘ └─────┘  │     │ [$1][$2][$5][$10]│
││      $14.19        ││      │ ┌─────┐ ┌─────┐  │     │ ┌──┬──┬──┐       │
││ 8 días al próximo  ││      │ │🚌   │ │🛒   │  │     │ │1 │2 │3 │ …     │
│└────────────────────┘│      │ └─────┘ └─────┘  │     │ └──┴──┴──┘       │
│ Te queda: $384.50    │      │ ┌─────┐ ┌─────┐  │     │ [ Guardar gasto ]│
│ 🧾$155 🐷$0 🍔$169   │      │ │👧   │ │🚨   │  │     └──────────────────┘
│ Próxima: Luz $75 [✓] │      │ └─────┘ └─────┘  │
│ 🛡️ Fondo ▓▓░░░ 5%    │      └──────────────────┘
│ 🎉 Vas bien…         │
│ Últimos gastos       │      FONDO                      LOGROS
│ 🏠 🛡️ ➕ 📊 🏅       │      ┌──────────────────┐      ┌────────────────┐
└──────────────────────┘      │ 🌱 Nivel 1       │      │ 🥇  📒         │
                              │ $50 de $1,000    │      │ 🌱  🛡️         │
                              │ ▓▓░░░░░░░░░░░░░░ │      │ 🏆 (en gris =  │
                              │ Meta: marzo 2027 │      │  por ganar)    │
                              └──────────────────┘      └────────────────┘
```

Escritorio: mismo contenido en una columna centrada (máx. 768 px) y la barra de navegación pasa arriba de las tarjetas.

## 7. Estructura del proyecto

```
mi-dinero-claro/
├─ supabase/migrations/001_init.sql    tablas, RLS y alta automática de usuario
├─ public/
│  ├─ manifest.webmanifest · sw.js · offline.html
│  └─ icons/ (192, 512, maskable)
├─ src/
│  ├─ lib/budget.ts                    reglas de dinero (puras)
│  ├─ lib/supabase.ts
│  ├─ components/ BudgetProvider · BottomNav · PwaRegister · Ui
│  └─ app/
│     ├─ layout.tsx · globals.css · login/
│     └─ (app)/ page (inicio) · gastar · fondo · reportes · logros · recibir
└─ docs/ARQUITECTURA.md
```
