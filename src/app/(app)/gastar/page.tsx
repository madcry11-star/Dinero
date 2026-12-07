"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useBudget } from "@/components/BudgetProvider";
import { Button, Title } from "@/components/Ui";
import { CATEGORIES, CategoryId, catById, money } from "@/lib/budget";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"];

export default function Gastar() {
  const { addExpense, dash } = useBudget();
  const router = useRouter();
  const [cat, setCat] = useState<CategoryId | null>(null);
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const amount = parseFloat(raw || "0");

  const press = (k: string) => {
    if (k === "⌫") return setRaw((r) => r.slice(0, -1));
    if (k === "." && raw.includes(".")) return;
    if (raw.includes(".") && raw.split(".")[1].length >= 2) return;
    if (raw.length >= 7) return;
    setRaw((r) => (r === "0" && k !== "." ? k : r + k));
  };
  const save = async () => {
    if (!cat || !(amount > 0)) return;
    setBusy(true);
    try { await addExpense(amount, cat); router.push("/"); } finally { setBusy(false); }
  };

  if (!cat) {
    return (
      <main className="flex flex-col gap-5">
        <Title>¿En qué gastaste?</Title>
        <div className="grid grid-cols-2 gap-3">
          {CATEGORIES.map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)}
              className="flex flex-col items-center gap-1 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-monte/10 active:scale-95">
              <span className="text-4xl">{c.emoji}</span>
              <span className="font-extrabold">{c.label}</span>
            </button>
          ))}
        </div>
      </main>
    );
  }

  const c = catById(cat);
  return (
    <main className="flex flex-col gap-4">
      <button onClick={() => { setCat(null); setRaw(""); }} className="self-start text-sm font-bold text-monte-dark">← Cambiar categoría</button>
      <div className="rounded-3xl bg-white p-5 text-center shadow-sm ring-1 ring-monte/10">
        <p className="font-bold text-tinta/60">{c.emoji} {c.label}</p>
        <p className="font-display text-6xl font-semibold">{money(amount)}</p>
        {cat === "emergencia" && <p className="mt-2 text-sm font-bold text-coral">Esto se descuenta de tu fondo de emergencia, no de tu gasto diario.</p>}
        {cat !== "emergencia" && dash && c.pool === "diario" && amount > dash.leftToday && amount > 0 && (
          <p className="mt-2 text-sm font-bold text-tinta/60">Con esto pasas tu límite de hoy. Igual puedes guardarlo.</p>
        )}
      </div>
      <div className="flex justify-center gap-2">
        {[1, 2, 5, 10].map((v) => (
          <button key={v} onClick={() => setRaw(String(v))} className="rounded-full bg-monte-soft px-4 py-2 font-extrabold text-monte-dark active:scale-95">${v}</button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {KEYS.map((k) => (
          <button key={k} onClick={() => press(k)} className="rounded-2xl bg-white py-4 text-2xl font-extrabold shadow-sm ring-1 ring-monte/10 active:bg-monte-soft">{k}</button>
        ))}
      </div>
      <Button onClick={save} disabled={busy || !(amount > 0)} className="py-4 text-lg">Guardar gasto</Button>
    </main>
  );
}
