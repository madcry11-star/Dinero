"use client";
import BottomNav from "@/components/BottomNav";
import { Splash, useBudget } from "@/components/BudgetProvider";
import { BADGES } from "@/lib/budget";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { ready, error, newBadge, dismissBadge, pendingCount } = useBudget();
  const badge = BADGES.find((b) => b.code === newBadge);
  if (error && !ready) return <Splash text={`No pudimos cargar tus datos: ${error}`} />;
  if (!ready) return <Splash />;
  return (
    <div className="min-h-dvh pb-28 md:pb-10">
      <div className="mx-auto max-w-xl px-4 pt-5 md:max-w-3xl">
        {pendingCount > 0 && (
          <p className="mb-4 rounded-2xl bg-sol-soft p-3 text-sm font-bold">
            📡 {pendingCount} gasto{pendingCount > 1 ? "s" : ""} guardado{pendingCount > 1 ? "s" : ""} en tu teléfono. Se enviará{pendingCount > 1 ? "n" : ""} solo cuando tengas internet.
          </p>
        )}
        {badge && (
          <button onClick={dismissBadge} className="mb-4 w-full rounded-3xl bg-sol p-4 text-left shadow-md">
            <p className="font-display text-xl font-semibold">{badge.emoji} ¡Nueva medalla!</p>
            <p className="font-bold">{badge.label}</p>
          </button>
        )}
        {children}
      </div>
      <BottomNav />
    </div>
  );
}
