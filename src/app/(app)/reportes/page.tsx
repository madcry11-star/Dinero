"use client";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useBudget } from "@/components/BudgetProvider";
import { Card, Title } from "@/components/Ui";
import { computeReports, money } from "@/lib/budget";

const Diff = ({ v, goodWhenUp }: { v: number; goodWhenUp: boolean }) => {
  if (Math.abs(v) < 0.005) return <span className="text-tinta/50">igual que el mes pasado</span>;
  const good = (v > 0) === goodWhenUp;
  return <span className={good ? "text-monte-dark" : "text-coral"}>{v > 0 ? "▲" : "▼"} {money(Math.abs(v))} vs. mes pasado</span>;
};

export default function Reportes() {
  const { data } = useBudget();
  const r = useMemo(() => (data ? computeReports(data) : null), [data]);
  if (!r) return null;
  return (
    <main className="flex flex-col gap-4">
      <Title>Tus reportes</Title>

      <Card>
        <p className="mb-3 font-display text-xl font-semibold">Últimos 7 días</p>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-fondo p-3"><p className="text-xs font-bold text-tinta/60">Gastado</p><p className="font-extrabold">{money(r.week.spent)}</p></div>
          <div className="rounded-2xl bg-fondo p-3"><p className="text-xs font-bold text-tinta/60">Ahorrado</p><p className="font-extrabold">{money(r.week.saved)}</p></div>
          <div className="rounded-2xl bg-fondo p-3"><p className="text-xs font-bold text-tinta/60">Más usada</p><p className="font-extrabold">{r.week.top ? `${r.week.top.emoji} ${r.week.top.name}` : "—"}</p></div>
        </div>
        <div className="mt-4 h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={r.byDay}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" tickLine={false} axisLine={false} />
              <YAxis width={32} tickLine={false} axisLine={false} />
              <Tooltip formatter={(v) => money(Number(v))} />
              <Bar dataKey="total" name="Gastado" fill="#1F8A5B" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <p className="mb-3 font-display text-xl font-semibold">Este mes</p>
        <dl className="divide-y divide-tinta/10">
          <div className="flex justify-between py-2"><dt>Ingreso</dt><dd className="font-extrabold">{money(r.month.income)}</dd></div>
          <div className="py-2"><div className="flex justify-between"><dt>Gastos (con facturas)</dt><dd className="font-extrabold">{money(r.month.spent)}</dd></div>
            <p className="text-right text-xs font-bold"><Diff v={r.month.spentDiff} goodWhenUp={false} /></p></div>
          <div className="py-2"><div className="flex justify-between"><dt>Ahorro</dt><dd className="font-extrabold">{money(r.month.saved)}</dd></div>
            <p className="text-right text-xs font-bold"><Diff v={r.month.savedDiff} goodWhenUp /></p></div>
        </dl>
      </Card>

      {r.byCat.length > 0 && (
        <Card>
          <p className="mb-2 font-display text-xl font-semibold">¿A dónde se fue esta semana?</p>
          <ul className="flex flex-col gap-2">
            {r.byCat.map((c) => (
              <li key={c.name} className="flex justify-between"><span>{c.emoji} {c.name}</span><span className="font-extrabold">{money(c.total)}</span></li>
            ))}
          </ul>
        </Card>
      )}
    </main>
  );
}
