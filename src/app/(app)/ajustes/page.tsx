"use client";
import { useState } from "react";
import { useBudget } from "@/components/BudgetProvider";
import { Button, Card, Title } from "@/components/Ui";
import { Bill, Quincena } from "@/lib/budget";

const field = "w-full rounded-xl border border-monte/20 bg-white px-3 py-2 font-bold";

/** Campo numérico que guarda al salir del campo (sin botón "guardar" por cada cosa). */
function Num({ label, value, onSave, step = "0.01" }: { label: string; value: number; onSave: (n: number) => Promise<void>; step?: string }) {
  const [v, setV] = useState(String(value));
  return (
    <label className="block text-sm font-bold text-tinta/70">
      {label}
      <input className={field} inputMode="decimal" value={v}
        onChange={(e) => setV(e.target.value.replace(/[^0-9.]/g, ""))}
        onBlur={() => { const n = parseFloat(v); if (!isNaN(n) && n !== value) void onSave(n); else setV(String(value)); }} step={step} />
    </label>
  );
}

function BillRow({ bill }: { bill: Bill }) {
  const { saveBill, deleteBill } = useBudget();
  const [name, setName] = useState(bill.name);
  return (
    <li className="rounded-2xl bg-fondo p-3">
      <div className="mb-2 flex gap-2">
        <input className={field} value={name} aria-label="Nombre" onChange={(e) => setName(e.target.value)}
          onBlur={() => name.trim() && name !== bill.name && saveBill({ ...bill, name: name.trim() })} />
        <button aria-label={`Borrar ${bill.name}`} className="px-2 text-coral" onClick={() => confirm(`¿Borrar ${bill.name}?`) && deleteBill(bill.id)}>🗑️</button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Num label="Monto" value={bill.amount} onSave={(n) => saveBill({ ...bill, amount: n })} />
        <Num label="Día (0 = último)" value={bill.due_day} step="1" onSave={(n) => saveBill({ ...bill, due_day: Math.min(31, Math.max(0, Math.round(n))) })} />
        <label className="block text-sm font-bold text-tinta/70">Quincena
          <select className={field} value={bill.quincena} onChange={(e) => saveBill({ ...bill, quincena: Number(e.target.value) as Quincena })}>
            <option value={1}>1ª</option><option value={2}>2ª</option>
          </select>
        </label>
      </div>
    </li>
  );
}

export default function Ajustes() {
  const { data, updateProfile, updatePlan, saveBill } = useBudget();
  if (!data) return null;
  const { profile } = data;
  const day = (n: number) => Math.min(28, Math.max(1, Math.round(n)));

  return (
    <main className="flex flex-col gap-4">
      <Title>Ajustes</Title>
      <p className="text-sm text-tinta/60">Los cambios se guardan solos al salir de cada campo.</p>

      <Card>
        <p className="mb-3 font-display text-xl font-semibold">Mi sueldo y mis metas</p>
        <div className="grid grid-cols-2 gap-3">
          <Num label="Sueldo mensual" value={profile.monthly_income} onSave={(n) => updateProfile({ monthly_income: n })} />
          <Num label="Meta fondo de emergencia" value={profile.emergency_goal} onSave={(n) => updateProfile({ emergency_goal: n })} />
          <Num label="Día de pago 1" value={profile.payday_1} step="1" onSave={(n) => updateProfile({ payday_1: day(n) })} />
          <Num label="Día de pago 2" value={profile.payday_2} step="1" onSave={(n) => updateProfile({ payday_2: day(n) })} />
        </div>
        <p className="mt-2 text-xs text-tinta/60">El día de pago 1 debe ser menor que el 2. Ejemplo: 1 y 15.</p>
      </Card>

      {data.plans.slice().sort((a, b) => a.quincena - b.quincena).map((p) => (
        <Card key={p.quincena}>
          <p className="mb-3 font-display text-xl font-semibold">Quincena {p.quincena}</p>
          <div className="grid grid-cols-3 gap-3">
            <Num label="Ahorro" value={p.savings} onSave={(n) => updatePlan(p.quincena, { savings: n })} />
            <Num label="Súper" value={p.groceries} onSave={(n) => updatePlan(p.quincena, { groceries: n })} />
            <Num label="Con mi hija" value={p.daughter} onSave={(n) => updatePlan(p.quincena, { daughter: n })} />
          </div>
        </Card>
      ))}

      <Card>
        <p className="mb-3 font-display text-xl font-semibold">Mis facturas</p>
        <ul className="flex flex-col gap-3">{data.bills.map((b) => <BillRow key={b.id + b.name + b.amount + b.due_day + b.quincena} bill={b} />)}</ul>
        <Button variant="soft" className="mt-3 w-full" onClick={() => saveBill({ name: "Nueva factura", amount: 10, due_day: 0, quincena: 2 })}>+ Agregar factura</Button>
      </Card>
    </main>
  );
}
