import { ReactNode } from "react";

export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-3xl bg-white p-5 shadow-sm ring-1 ring-monte/10 ${className}`}>{children}</section>
);

export const Title = ({ children }: { children: ReactNode }) => (
  <h1 className="font-display text-3xl font-semibold text-tinta">{children}</h1>
);

export const Bar = ({ pct, tone = "monte" }: { pct: number; tone?: "monte" | "sol" | "coral" }) => (
  <div className="h-3 w-full overflow-hidden rounded-full bg-tinta/10" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
    <div
      className={`h-full rounded-full transition-[width] duration-500 ${tone === "monte" ? "bg-monte" : tone === "sol" ? "bg-sol" : "bg-coral"}`}
      style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
    />
  </div>
);

export const Button = ({ children, onClick, disabled, variant = "primary", className = "" }: {
  children: ReactNode; onClick?: () => void; disabled?: boolean; variant?: "primary" | "soft"; className?: string;
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`rounded-2xl px-5 py-3 text-base font-extrabold transition active:scale-95 disabled:opacity-40 ${
      variant === "primary" ? "bg-monte text-white shadow-sm hover:bg-monte-dark" : "bg-monte-soft text-monte-dark hover:bg-monte/20"
    } ${className}`}
  >
    {children}
  </button>
);
