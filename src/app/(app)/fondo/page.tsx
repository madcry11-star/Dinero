"use client";
import { useState } from "react";
import { useBudget } from "@/components/BudgetProvider";
import { Button, Card, Title } from "@/components/Ui";
import { money } from "@/lib/budget";

const SEGMENTS = 20;
const LEVELS = ["", "🌱 Nivel 1 · Aprendiz del ahorro", "🧭 Nivel 2 · Explorador del ahorro", "🛡️ Nivel 3 · Guardián del fondo", "👑 Nivel 4 · Héroe del fondo"];

export default function Fondo() {
  const { fund, depositSavings } = useBudget();
  const [amt, setAmt] = useState("50");
  const [busy, setBusy] = useState(false);
  if (!fund) return null;
  const lit = Math.floor((fund.pct / 100) * SEGMENTS);
  const nextMark = fund.pct >= 100 ? null : [25, 50, 100].find((m) => m > fund.pct)!;
  const eta = fund.eta && new Intl.DateTimeFormat("es", { month: "long", year: "numeric" }).format(fund.eta);

  return (
    <main className="flex flex-col gap-4">
      <Title>Fondo de emergencia</Title>
      <section className="rounded-4xl bg-tinta p-6 text-white shadow-md">
        <p className="font-bold text-sol">{LEVELS[fund.level]}</p>
        <p className="mt-2 font-display text-6xl font-semibold">{money(fund.saved)}</p>
        <p className="font-bold text-white/70">de {money(fund.goal)} · {Math.round(fund.pct)}% completado</p>
        <div className="mt-5 flex gap-1" role="progressbar" aria-valuenow={Math.round(fund.pct)} aria-valuemin={0} aria-valuemax={100}>
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <span key={i} className={`h-8 flex-1 rounded-md ${i < lit ? "bg-sol" : "bg-white/15"} ${i === lit - 1 ? "shadow-[0_0_12px_#FFC53D]" : ""}`} />
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs font-bold text-white/60"><span>🌱</span><span>25%</span><span>50%</span><span>👑</span></div>
        {nextMark && <p className="mt-4 text-sm font-bold">Siguiente medalla: {nextMark}% → faltan {money((fund.goal * nextMark) / 100 - fund.saved)}</p>}
      </section>

      <Card>
        <p className="font-bold text-tinta/60">Mes estimado para llegar a la meta</p>
        <p className="font-display text-3xl font-semibold capitalize">
          {fund.monthsLeft === 0 ? "¡Meta cumplida! 🏆" : eta ?? "Empieza a ahorrar para calcularlo"}
        </p>
        {fund.monthsLeft ? <p className="text-sm font-bold text-tinta/60">Unos {fund.monthsLeft} meses, si mantienes tu ritmo de ahorro.</p> : null}
      </Card>

      <Card>
        <p className="mb-2 font-display text-xl font-semibold">Sumar al fondo</p>
        <div className="flex gap-2">
          <input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))}
            className="min-w-0 flex-1 rounded-2xl border border-monte/20 px-4 py-3 text-lg font-extrabold" aria-label="Monto" />
          <Button disabled={busy || !(parseFloat(amt) > 0)} onClick={async () => { setBusy(true); try { await depositSavings(parseFloat(amt)); } finally { setBusy(false); } }}>Sumar</Button>
        </div>
        <p className="mt-2 text-xs text-tinta/60">Registra aquí cada vez que muevas dinero a tu cuenta de Ahorros.</p>
      </Card>
    </main>
  );
}
