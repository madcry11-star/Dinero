"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import {
  Bill, CategoryId, Dashboard, Expense, Fund, Plan, Profile, RawData, computeDashboard, computeFund, earnedBadges, iso,
} from "@/lib/budget";

interface Ctx {
  ready: boolean; error: string | null; data: RawData | null; dash: Dashboard | null; fund: Fund | null;
  newBadge: string | null; dismissBadge: () => void;
  addExpense: (amount: number, category: CategoryId, note?: string) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  receivePaycheck: (amount: number, saveNow: boolean) => Promise<void>;
  payBill: (billId: string, amount: number) => Promise<void>;
  depositSavings: (amount: number) => Promise<void>;
  signOut: () => Promise<void>;
  pendingCount: number;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  updatePlan: (quincena: 1 | 2, patch: Partial<Plan>) => Promise<void>;
  saveBill: (bill: Partial<Bill> & { name: string; amount: number; due_day: number; quincena: 1 | 2 }) => Promise<void>;
  deleteBill: (id: string) => Promise<void>;
}
const BudgetCtx = createContext<Ctx | null>(null);
export const useBudget = () => {
  const c = useContext(BudgetCtx);
  if (!c) throw new Error("useBudget fuera de BudgetProvider");
  return c;
};

const num = (x: unknown) => Number(x);
const QUEUE_KEY = "mdc-pending-expenses";
const readQueue = (): Expense[] => { try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]"); } catch { return []; } };
const writeQueue = (q: Expense[]) => { try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); } catch { /* sin espacio */ } };
const isNetworkError = (m: string) => !navigator.onLine || /fetch|network|failed/i.test(m);

export default function BudgetProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [session, setSession] = useState<Session | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [data, setData] = useState<RawData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newBadge, setNewBadge] = useState<string | null>(null);
  const tried = useRef(new Set<string>());
  const seeded = useRef(false);
  const [pending, setPending] = useState<Expense[]>([]);
  useEffect(() => { setPending(readQueue()); }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: d }) => { setSession(d.session); setAuthChecked(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!authChecked) return;
    if (!session && path !== "/login") router.replace("/login");
    if (session && path === "/login") router.replace("/");
  }, [authChecked, session, path, router]);

  const reload = useCallback(async (): Promise<void> => {
    // Envía primero los gastos que quedaron guardados sin conexión
    const queued = readQueue();
    if (queued.length && navigator.onLine) {
      const { error: qe } = await supabase.from("expenses").upsert(
        queued.map((x) => ({ id: x.id, amount: x.amount, category: x.category, note: x.note, spent_on: x.spent_on })),
        { onConflict: "id", ignoreDuplicates: true });
      if (!qe) { writeQueue([]); setPending([]); }
    }
    const since = iso(new Date(Date.now() - 75 * 86400000));
    const q = await Promise.all([
      supabase.from("profiles").select("*").single(),
      supabase.from("plans").select("*"),
      supabase.from("bills").select("*").order("sort"),
      supabase.from("bill_payments").select("*").gte("paid_on", since),
      supabase.from("paychecks").select("*").gte("received_on", since),
      supabase.from("expenses").select("*").gte("spent_on", since).order("created_at", { ascending: false }),
      supabase.from("savings_deposits").select("*"),
      supabase.from("user_badges").select("*"),
    ]);
    if (!q[0].data && !seeded.current && !q[0].error?.message.match(/fetch|network/i)) {
      seeded.current = true; // solo un intento, para no ciclar si falta la función SQL
      await supabase.rpc("ensure_setup");
      return reload();
    }
    const failed = q.find((r) => r.error);
    if (failed?.error) { setError(failed.error.message); return; }
    setError(null);
    const [profile, plans, bills, payments, paychecks, expenses, deposits, badges] = q.map((r) => r.data) as any[];
    setData({
      profile: { ...profile, monthly_income: num(profile.monthly_income), emergency_goal: num(profile.emergency_goal) },
      plans: plans.map((p: any) => ({ ...p, savings: num(p.savings), groceries: num(p.groceries), daughter: num(p.daughter) })),
      bills: bills.map((b: any) => ({ ...b, amount: num(b.amount) })),
      payments: payments.map((p: any) => ({ ...p, amount: num(p.amount) })),
      paychecks: paychecks.map((p: any) => ({ ...p, amount: num(p.amount) })),
      expenses: expenses.map((e: any) => ({ ...e, amount: num(e.amount) })),
      deposits: deposits.map((d: any) => ({ ...d, amount: num(d.amount) })),
      badges,
    });
  }, []);

  useEffect(() => { if (session) void reload(); }, [session, reload]);
  useEffect(() => {
    const on = () => { if (session) void reload(); };
    window.addEventListener("online", on);
    return () => window.removeEventListener("online", on);
  }, [session, reload]);

  // Los gastos pendientes cuentan de inmediato aunque aún no hayan subido
  const merged = useMemo(() => (data ? { ...data, expenses: [...pending, ...data.expenses] } : null), [data, pending]);
  const dash = useMemo(() => (merged ? computeDashboard(merged) : null), [merged]);
  const fund = useMemo(() => (merged && dash ? computeFund(merged, dash.plan.savings * 2) : null), [merged, dash]);

  // Otorga medallas nuevas (una sola vez por código)
  useEffect(() => {
    if (!data || !fund) return;
    const have = new Set(data.badges.map((b) => b.code));
    const fresh = earnedBadges(data, fund).filter((c) => !have.has(c) && !tried.current.has(c));
    if (!fresh.length) return;
    fresh.forEach((c) => tried.current.add(c));
    supabase.from("user_badges").upsert(fresh.map((code) => ({ code })), { onConflict: "user_id,code", ignoreDuplicates: true })
      .then(({ error: e }) => { if (!e) { setNewBadge(fresh[0]); void reload(); } });
  }, [data, fund, reload]);

  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => {
    const { error: e } = await p;
    if (e) { setError(e.message); throw new Error(e.message); }
    await reload();
  };

  const value: Ctx = {
    ready: !!data && !!dash && !!fund, error, data: merged, dash, fund, pendingCount: pending.length, newBadge, dismissBadge: () => setNewBadge(null),
    addExpense: async (amount, category, note) => {
      const row: Expense = { id: crypto.randomUUID(), amount, category, note: note || null, spent_on: iso(new Date()) };
      const { error: e } = await supabase.from("expenses").insert(row);
      if (!e) return reload();
      if (isNetworkError(e.message)) { const q = [row, ...readQueue()]; writeQueue(q); setPending(q); return; }
      setError(e.message); throw new Error(e.message);
    },
    updateProfile: (patch) => run(supabase.from("profiles").update(patch).eq("id", session!.user.id)),
    updatePlan: (quincena, patch) => run(supabase.from("plans").update(patch).eq("quincena", quincena)),
    saveBill: (bill) => run(bill.id ? supabase.from("bills").update(bill).eq("id", bill.id) : supabase.from("bills").insert({ ...bill, sort: 99 })),
    deleteBill: (id) => run(supabase.from("bills").delete().eq("id", id)),
    deleteExpense: (id) => run(supabase.from("expenses").delete().eq("id", id)),
    payBill: (billId, amount) => run(supabase.from("bill_payments").insert({ bill_id: billId, amount, period_key: dash!.period.key, paid_on: iso(new Date()) })),
    depositSavings: (amount) => run(supabase.from("savings_deposits").insert({ amount, period_key: dash!.period.key, made_on: iso(new Date()) })),
    receivePaycheck: async (amount, saveNow) => {
      await run(supabase.from("paychecks").insert({ amount, quincena: dash!.period.quincena, period_key: dash!.period.key, received_on: iso(new Date()) }));
      if (saveNow) await run(supabase.from("savings_deposits").insert({ amount: dash!.plan.savings, period_key: dash!.period.key, made_on: iso(new Date()) }));
    },
    signOut: async () => { await supabase.auth.signOut(); setData(null); },
  };

  if (!authChecked) return <Splash />;
  return <BudgetCtx.Provider value={value}>{children}</BudgetCtx.Provider>;
}

export function Splash({ text = "Cargando tu dinero…" }: { text?: string }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-fondo">
      <p className="font-display text-xl text-monte">{text}</p>
    </div>
  );
}
