"use client";
import Link from "next/link";
import { useState } from "react";
import { useBudget } from "@/components/BudgetProvider";
import { InstallButton } from "@/components/PwaRegister";
import { Bar, Button, Card } from "@/components/Ui";
import { catById, money } from "@/lib/budget";

const fmtDay = (d: Date) => new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "short" }).format(d);

export default function Inicio() {
  const { dash, data, fund, payBill, depositSavings, deleteExpense, signOut } = useBudget();
  const [busy, setBusy] = useState(false);
  if (!dash || !data || !fund) return null;
  const d = dash;
  const act = async (f: () => Promise<void>) => { setBusy(true); try { await f(); } finally { setBusy(false); } };

  const hero = d.mode === "ok"
    ? { bg: "bg-monte text-white", icon: "✅", label: "Puedes gastar hoy" }
    : d.mode === "tight"
      ? { bg: "bg-sol text-tinta", icon: "⚠️", label: "Hoy deberías limitarte a" }
      : { bg: "bg-coral text-white", icon: "🛑", label: "Hoy ya te pasaste por" };
  const heroAmount = d.mode === "over" ? Math.abs(d.leftToday) : Math.max(0, d.leftToday);
  const recent = data.expenses.slice(0, 5);

  return (
    <main className="flex flex-col gap-4">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm font-bold capitalize text-tinta/60">{fmtDay(new Date())}</p>
          <h1 className="font-display text-2xl font-semibold">Hola 👋</h1>
        </div>
        <div className="flex items-center gap-2">
          <InstallButton />
          <Link href="/ajustes" aria-label="Ajustes" className="rounded-full px-3 py-2 text-xl">⚙️</Link>
          <button onClick={signOut} className="rounded-full px-3 py-2 text-sm font-bold text-tinta/50">Salir</button>
        </div>
      </header>

      {!d.paycheck && (
        <Card className="bg-sol-soft ring-sol">
          <p className="font-display text-xl font-semibold">¿Ya te pagaron esta quincena?</p>
          <p className="mb-3 text-tinta/70">Te digo exactamente cuánto mover a cada cuenta.</p>
          <Link href="/recibir" className="inline-block rounded-2xl bg-monte px-5 py-3 font-extrabold text-white">Registrar mi quincena</Link>
        </Card>
      )}

      <section className={`rounded-4xl p-6 shadow-md ${hero.bg}`}>
        <p className="text-lg font-extrabold">{hero.icon} {hero.label}</p>
        <p className="font-display text-7xl font-semibold leading-tight">{money(heroAmount)}</p>
        <p className="mt-1 text-sm font-bold opacity-80">
          {d.period.daysLeft} día{d.period.daysLeft > 1 ? "s" : ""} para tu próximo pago · Te quedan {money(Math.max(0, d.dailyRemaining))} para el día a día
        </p>
      </section>

      <Card>
        <p className="font-bold text-tinta/60">De esta quincena todavía te queda</p>
        <p className="font-display text-4xl font-semibold text-monte-dark">{money(d.total)}</p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
          <div className="rounded-2xl bg-fondo p-3"><p>🧾</p><p className="font-extrabold">{money(d.reservedBills)}</p><p className="text-xs text-tinta/60">Facturas</p></div>
          <div className="rounded-2xl bg-fondo p-3"><p>🐷</p><p className="font-extrabold">{money(d.reservedSavings)}</p><p className="text-xs text-tinta/60">Ahorro</p></div>
          <div className="rounded-2xl bg-fondo p-3"><p>🍔</p><p className="font-extrabold">{money(Math.max(0, d.dailyRemaining))}</p><p className="text-xs text-tinta/60">Día a día</p></div>
        </div>
        {d.reservedSavings > 0 && d.paycheck && (
          <Button variant="soft" className="mt-3 w-full" disabled={busy} onClick={() => act(() => depositSavings(d.reservedSavings))}>
            Ya aparté mis {money(d.reservedSavings)} de ahorro
          </Button>
        )}
      </Card>

      {d.nextBill && (
        <Card>
          <p className="font-bold text-tinta/60">Próxima factura</p>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-display text-2xl font-semibold">{d.nextBill.bill.name} · {money(d.nextBill.bill.amount)}</p>
              <p className="text-sm font-bold text-tinta/60">
                {d.nextBill.days < 0 ? `Venció hace ${-d.nextBill.days} días` : d.nextBill.days === 0 ? "Vence hoy" : `Vence en ${d.nextBill.days} días`}
                {d.nextBill.bill.is_variable && " · monto variable"}
              </p>
            </div>
            <Button variant="soft" disabled={busy} onClick={() => act(() => payBill(d.nextBill!.bill.id, d.nextBill!.bill.amount))}>Pagada ✓</Button>
          </div>
        </Card>
      )}

      <Link href="/fondo">
        <Card>
          <div className="mb-2 flex items-center justify-between">
            <p className="font-display text-xl font-semibold">🛡️ Fondo de emergencia</p>
            <p className="font-extrabold text-monte-dark">{Math.round(fund.pct)}%</p>
          </div>
          <Bar pct={fund.pct} />
          <p className="mt-2 text-sm font-bold text-tinta/60">{money(fund.saved)} de {money(fund.goal)}</p>
        </Card>
      </Link>

      {d.alerts.map((a, i) => (
        <p key={i} className={`rounded-2xl p-4 font-bold ${a.level === "good" ? "bg-monte-soft text-monte-dark" : a.level === "warn" ? "bg-sol-soft" : "bg-coral-soft text-coral"}`}>
          {a.level === "good" ? "🎉" : a.level === "warn" ? "⚠️" : "🚨"} {a.text}
        </p>
      ))}

      {recent.length > 0 && (
        <Card>
          <p className="mb-2 font-display text-xl font-semibold">Últimos gastos</p>
          <ul className="divide-y divide-tinta/10">
            {recent.map((e) => (
              <li key={e.id} className="flex items-center justify-between py-2">
                <span>{catById(e.category).emoji} {catById(e.category).label}<span className="ml-2 text-xs text-tinta/50">{e.spent_on.slice(5)}</span></span>
                <span className="flex items-center gap-3 font-extrabold">
                  {money(e.amount)}
                  <button aria-label="Borrar gasto" className="text-tinta/30" onClick={() => act(() => deleteExpense(e.id))}>✕</button>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </main>
  );
}
