"use client";
import { useBudget } from "@/components/BudgetProvider";
import { Title } from "@/components/Ui";
import { BADGES } from "@/lib/budget";

export default function Logros() {
  const { data } = useBudget();
  if (!data) return null;
  const got = new Map(data.badges.map((b) => [b.code, b.earned_at]));
  return (
    <main className="flex flex-col gap-4">
      <Title>Tus medallas</Title>
      <p className="text-tinta/70">{got.size} de {BADGES.length} conseguidas. Cada una es una decisión que tomaste tú.</p>
      <ul className="grid grid-cols-2 gap-3">
        {BADGES.map((b) => {
          const on = got.has(b.code);
          return (
            <li key={b.code} className={`rounded-3xl p-4 text-center shadow-sm ring-1 ${on ? "bg-sol-soft ring-sol" : "bg-white ring-monte/10"}`}>
              <p className={`text-5xl ${on ? "" : "opacity-30 grayscale"}`}>{b.emoji}</p>
              <p className="mt-2 font-extrabold leading-tight">{b.label}</p>
              <p className="mt-1 text-xs text-tinta/60">{on ? `Conseguida el ${new Date(got.get(b.code)!).toLocaleDateString("es")}` : b.hint}</p>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
