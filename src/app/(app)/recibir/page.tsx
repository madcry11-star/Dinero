"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useBudget } from "@/components/BudgetProvider";
import { Button, Card, Title } from "@/components/Ui";
import { money, sum } from "@/lib/budget";

export default function Recibir() {
  const { dash, data, receivePaycheck } = useBudget();
  const router = useRouter();
  const [amt, setAmt] = useState(() => String((data?.profile.monthly_income ?? 995) / 2));
  const [saveNow, setSaveNow] = useState(true);
  const [busy, setBusy] = useState(false);
  if (!dash) return null;
  const income = parseFloat(amt) || 0;
  const billsTotal = sum(dash.bills.map((b) => b.bill.amount));
  const left = income - dash.plan.savings - billsTotal;

  return (
    <main className="flex flex-col gap-4">
      <Title>Llegó tu quincena 🎉</Title>
      <Card>
        <label className="font-bold text-tinta/60" htmlFor="amt">¿Cuánto te pagaron?</label>
        <input id="amt" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))}
          className="mt-1 w-full rounded-2xl border border-monte/20 px-4 py-3 font-display text-3xl" />
      </Card>

      <Card>
        <p className="mb-3 font-display text-xl font-semibold">Haz estas 2 transferencias</p>
        <ol className="flex flex-col gap-3">
          <li className="flex items-center justify-between rounded-2xl bg-fondo p-4"><span>🐷 A <b>Ahorros</b></span><b className="text-xl">{money(dash.plan.savings)}</b></li>
          <li className="flex items-center justify-between rounded-2xl bg-fondo p-4">
            <span>🧾 A <b>Pagos Fijos</b><br /><span className="text-xs text-tinta/60">{dash.bills.map((b) => b.bill.name).join(", ")}</span></span>
            <b className="text-xl">{money(billsTotal)}</b>
          </li>
        </ol>
        <p className="mt-3 text-sm text-tinta/70">
          Lo que queda en <b>Salario</b> ({money(left)}) es para el súper ({money(dash.plan.groceries)}), tus salidas con tu hija ({money(dash.plan.daughter)}) y el día a día ({money(dash.flexible)}).
        </p>
      </Card>

      <label className="flex items-center gap-3 rounded-2xl bg-white p-4 font-bold shadow-sm ring-1 ring-monte/10">
        <input type="checkbox" className="h-5 w-5 accent-[#1F8A5B]" checked={saveNow} onChange={(e) => setSaveNow(e.target.checked)} />
        Ya hice la transferencia a Ahorros
      </label>

      <Button className="py-4 text-lg" disabled={busy || income <= 0}
        onClick={async () => { setBusy(true); try { await receivePaycheck(income, saveNow); router.push("/"); } finally { setBusy(false); } }}>
        Registrar quincena
      </Button>
    </main>
  );
}
