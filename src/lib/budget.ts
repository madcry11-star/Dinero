// Toda la lógica de dinero vive aquí, sin React ni Supabase, para poder probarla fácil.

export type Quincena = 1 | 2;

export const CATEGORIES = [
  { id: "comida", label: "Comida", emoji: "🍔", pool: "diario" },
  { id: "tienda", label: "Tienda", emoji: "🏪", pool: "diario" },
  { id: "transporte", label: "Transporte", emoji: "🚌", pool: "diario" },
  { id: "super", label: "Súper", emoji: "🛒", pool: "super" },
  { id: "hija", label: "Salida con mi hija", emoji: "👧", pool: "hija" },
  { id: "emergencia", label: "Emergencia", emoji: "🚨", pool: "emergencia" },
  { id: "otros", label: "Otros", emoji: "✨", pool: "diario" },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]["id"];
export const catById = (id: string) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[6];

export interface Profile { monthly_income: number; payday_1: number; payday_2: number; emergency_goal: number }
export interface Plan { quincena: Quincena; savings: number; groceries: number; daughter: number }
export interface Bill { id: string; name: string; amount: number; due_day: number; quincena: Quincena; is_variable: boolean }
export interface Paycheck { id: string; period_key: string; quincena: Quincena; amount: number; received_on: string }
export interface Expense { id: string; amount: number; category: CategoryId; note: string | null; spent_on: string }
export interface BillPayment { bill_id: string; period_key: string; amount: number; paid_on: string }
export interface Deposit { id: string; amount: number; made_on: string; period_key: string | null }
export interface RawData {
  profile: Profile; plans: Plan[]; bills: Bill[]; payments: BillPayment[];
  paychecks: Paycheck[]; expenses: Expense[]; deposits: Deposit[]; badges: { code: string; earned_at: string }[];
}

// ---------- fechas (siempre en hora local, nunca UTC) ----------
const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const mk = (y: number, m: number, day: number) => {
  const base = new Date(y, m, 1); // normaliza meses fuera de rango (-1, 12)
  const last = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  return new Date(base.getFullYear(), base.getMonth(), Math.min(day, last));
};
export const dayDiff = (a: Date, b: Date) =>
  Math.round((+new Date(b.getFullYear(), b.getMonth(), b.getDate()) - +new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
export const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Math.round(n * 100) / 100);
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export interface Period { quincena: Quincena; start: Date; next: Date; key: string; length: number; daysLeft: number }
/** Quincena 1 = del día payday_1 al día anterior a payday_2. Quincena 2 = de payday_2 al día anterior al siguiente payday_1. */
export function getPeriod(today: Date, p1: number, p2: number): Period {
  const y = today.getFullYear(), m = today.getMonth(), d = today.getDate();
  let quincena: Quincena, start: Date, next: Date;
  if (d >= p2) { quincena = 2; start = mk(y, m, p2); next = mk(y, m + 1, p1); }
  else if (d >= p1) { quincena = 1; start = mk(y, m, p1); next = mk(y, m, p2); }
  else { quincena = 2; start = mk(y, m - 1, p2); next = mk(y, m, p1); }
  const key = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-q${quincena}`;
  return { quincena, start, next, key, length: dayDiff(start, next), daysLeft: Math.max(1, dayDiff(today, next)) };
}

export function billDueDate(bill: Bill, period: Period): Date {
  return mk(period.start.getFullYear(), period.start.getMonth(), bill.due_day === 0 ? 31 : bill.due_day);
}

// ---------- tablero ----------
export interface Alert { level: "good" | "warn" | "bad"; text: string }
export interface Dashboard {
  period: Period; plan: Plan; paycheck?: Paycheck; income: number;
  bills: { bill: Bill; due: Date; paid: boolean }[];
  flexible: number; dailyRemaining: number; baseline: number;
  leftToday: number; todayBudget: number; mode: "ok" | "tight" | "over";
  reservedBills: number; reservedSavings: number; groceriesLeft: number; daughterLeft: number;
  daughterPct: number; groceriesPct: number; total: number;
  nextBill?: { bill: Bill; due: Date; days: number };
  projectedSpend: number; monthlySavingEstimate: number; alerts: Alert[];
  spentDaily: number; daysElapsed: number;
}

const POOL: Record<string, string> = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.pool]));

export function computeDashboard(raw: RawData, today = new Date()): Dashboard {
  const period = getPeriod(today, raw.profile.payday_1, raw.profile.payday_2);
  const plan = raw.plans.find((p) => p.quincena === period.quincena) ?? { quincena: period.quincena, savings: 50, groceries: 100, daughter: 40 };
  const paycheck = raw.paychecks.find((p) => p.period_key === period.key);
  const income = paycheck?.amount ?? raw.profile.monthly_income / 2;

  const paidIds = new Set(raw.payments.filter((p) => p.period_key === period.key).map((p) => p.bill_id));
  const bills = raw.bills
    .filter((b) => b.quincena === period.quincena)
    .map((bill) => ({ bill, due: billDueDate(bill, period), paid: paidIds.has(bill.id) }))
    .sort((a, b) => +a.due - +b.due);
  const billsTotal = sum(bills.map((b) => b.bill.amount));

  const s = iso(period.start), e = iso(period.next), t = iso(today);
  const inPeriod = raw.expenses.filter((x) => x.spent_on >= s && x.spent_on < e);
  const spentIn = (pool: string, filter = (_x: Expense) => true) =>
    sum(inPeriod.filter((x) => POOL[x.category] === pool && filter(x)).map((x) => x.amount));

  const flexible = income - plan.savings - billsTotal - plan.groceries - plan.daughter;
  const spentDaily = spentIn("diario");
  const spentToday = spentIn("diario", (x) => x.spent_on === t);
  const spentBefore = spentDaily - spentToday;
  const dailyRemaining = flexible - spentDaily;
  const todayBudget = (flexible - spentBefore) / period.daysLeft;
  const leftToday = todayBudget - spentToday;
  const baseline = flexible / period.length;
  const mode = leftToday < 0 ? "over" : leftToday < baseline * 0.7 ? "tight" : "ok";

  const spentSuper = spentIn("super"), spentHija = spentIn("hija");
  const depositsHere = sum(raw.deposits.filter((d) => d.period_key === period.key).map((d) => d.amount));
  const reservedBills = sum(bills.filter((b) => !b.paid).map((b) => b.bill.amount));
  const reservedSavings = Math.max(0, plan.savings - depositsHere);
  const groceriesLeft = Math.max(0, plan.groceries - spentSuper);
  const daughterLeft = Math.max(0, plan.daughter - spentHija);
  const total = reservedBills + reservedSavings + groceriesLeft + daughterLeft + Math.max(0, dailyRemaining);

  const nb = bills.find((b) => !b.paid);
  const nextBill = nb ? { bill: nb.bill, due: nb.due, days: dayDiff(today, nb.due) } : undefined;

  const daysElapsed = Math.max(1, period.length - period.daysLeft + 1);
  const projectedSpend = (spentDaily / daysElapsed) * period.length;
  const leftover = Math.max(0, flexible - projectedSpend);
  const monthlySavingEstimate = (plan.savings + leftover) * 2;

  const daughterPct = plan.daughter ? spentHija / plan.daughter : 0;
  const groceriesPct = plan.groceries ? spentSuper / plan.groceries : 0;
  const alerts: Alert[] = [];
  if (daughterPct >= 1) alerts.push({ level: "bad", text: "Ya usaste todo el presupuesto de salidas con tu hija esta quincena." });
  else if (daughterPct >= 0.8) alerts.push({ level: "warn", text: `Has gastado el ${Math.round(daughterPct * 100)}% de tu presupuesto de diversión.` });
  if (groceriesPct >= 0.9) alerts.push({ level: "warn", text: `Ya usaste el ${Math.round(groceriesPct * 100)}% del presupuesto del súper.` });
  if (daysElapsed >= 3 && paycheck) {
    if (projectedSpend > flexible * 1.05) {
      alerts.push({ level: "bad", text: `Si sigues a este ritmo, la quincena cerrará con unos ${money(projectedSpend - flexible)} de déficit.` });
    } else {
      alerts.push({ level: "good", text: `Vas bien. Este mes ahorrarás aproximadamente ${money(monthlySavingEstimate)}.` });
    }
  }
  if (nextBill && nextBill.days >= 0 && nextBill.days <= 3) {
    alerts.push({ level: "warn", text: `${nextBill.bill.name} vence ${nextBill.days === 0 ? "hoy" : `en ${nextBill.days} día${nextBill.days > 1 ? "s" : ""}`}: ${money(nextBill.bill.amount)}.` });
  }

  return { period, plan, paycheck, income, bills, flexible, dailyRemaining, baseline, leftToday, todayBudget, mode,
    reservedBills, reservedSavings, groceriesLeft, daughterLeft, daughterPct, groceriesPct, total, nextBill,
    projectedSpend, monthlySavingEstimate, alerts, spentDaily, daysElapsed };
}

// ---------- fondo de emergencia ----------
export interface Fund { saved: number; goal: number; pct: number; remaining: number; monthsLeft: number | null; eta: Date | null; level: number; levelName: string }
export function computeFund(raw: RawData, monthlySaving: number, today = new Date()): Fund {
  const goal = raw.profile.emergency_goal;
  const used = sum(raw.expenses.filter((x) => x.category === "emergencia").map((x) => x.amount));
  const saved = Math.max(0, sum(raw.deposits.map((d) => d.amount)) - used);
  const pct = Math.min(100, (saved / goal) * 100);
  const remaining = Math.max(0, goal - saved);
  const monthsLeft = remaining === 0 ? 0 : monthlySaving > 0 ? Math.ceil(remaining / monthlySaving) : null;
  const eta = monthsLeft === null ? null : new Date(today.getFullYear(), today.getMonth() + monthsLeft, 1);
  const level = pct >= 100 ? 4 : pct >= 50 ? 3 : pct >= 25 ? 2 : 1;
  const levelName = ["", "Aprendiz del ahorro", "Exploradora del ahorro", "Guardián del fondo", "Héroe del fondo"][level].replace("Exploradora", "Explorador");
  return { saved, goal, pct, remaining, monthsLeft, eta, level, levelName };
}

// ---------- medallas ----------
export const BADGES = [
  { code: "first_saving_month", emoji: "🥇", label: "Primer mes con ahorro", hint: "Completa un mes con tus dos quincenas y tus dos ahorros." },
  { code: "tracked_30", emoji: "📒", label: "30 días registrando gastos", hint: "Registra gastos en 30 días distintos." },
  { code: "fund_25", emoji: "🌱", label: "Fondo de emergencia al 25%", hint: "Llega a $250 en tu fondo." },
  { code: "fund_50", emoji: "🛡️", label: "Fondo de emergencia al 50%", hint: "Llega a $500 en tu fondo." },
  { code: "fund_100", emoji: "🏆", label: "Fondo de emergencia completado", hint: "Llega a $1,000. ¡Meta cumplida!" },
] as const;

export function earnedBadges(raw: RawData, fund: Fund): string[] {
  const out: string[] = [];
  const months = new Map<string, Set<string>>();
  for (const p of raw.paychecks) {
    const ym = p.period_key.slice(0, 7);
    months.set(ym, (months.get(ym) ?? new Set()).add(p.period_key));
  }
  const saved = new Set(raw.deposits.map((d) => d.period_key));
  for (const [ym, keys] of months) {
    if (keys.has(`${ym}-q1`) && keys.has(`${ym}-q2`) && saved.has(`${ym}-q1`) && saved.has(`${ym}-q2`)) { out.push("first_saving_month"); break; }
  }
  if (new Set(raw.expenses.map((e) => e.spent_on)).size >= 30) out.push("tracked_30");
  if (fund.pct >= 25) out.push("fund_25");
  if (fund.pct >= 50) out.push("fund_50");
  if (fund.pct >= 100) out.push("fund_100");
  return out;
}

// ---------- reportes ----------
export function computeReports(raw: RawData, today = new Date()) {
  const t = iso(today);
  const weekStart = iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6));
  const wk = raw.expenses.filter((e) => e.spent_on >= weekStart && e.spent_on <= t);
  const byCat = CATEGORIES.map((c) => ({ name: c.label, emoji: c.emoji, total: sum(wk.filter((e) => e.category === c.id).map((e) => e.amount)) }))
    .filter((c) => c.total > 0).sort((a, b) => b.total - a.total);
  const byDay = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + i);
    return { day: new Intl.DateTimeFormat("es", { weekday: "short" }).format(d), total: sum(wk.filter((e) => e.spent_on === iso(d)).map((e) => e.amount)) };
  });
  const week = {
    spent: sum(wk.map((e) => e.amount)),
    saved: sum(raw.deposits.filter((d) => d.made_on >= weekStart && d.made_on <= t).map((d) => d.amount)),
    top: byCat[0],
  };
  const monthStats = (y: number, m: number) => {
    const p = `${y}-${pad(m + 1)}`;
    const spent = sum(raw.expenses.filter((e) => e.spent_on.startsWith(p) && e.category !== "emergencia").map((e) => e.amount))
      + sum(raw.payments.filter((b) => b.paid_on.startsWith(p)).map((b) => b.amount));
    return {
      income: sum(raw.paychecks.filter((x) => x.received_on.startsWith(p)).map((x) => x.amount)),
      spent,
      saved: sum(raw.deposits.filter((d) => d.made_on.startsWith(p)).map((d) => d.amount)),
    };
  };
  const cur = monthStats(today.getFullYear(), today.getMonth());
  const prevDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const prev = monthStats(prevDate.getFullYear(), prevDate.getMonth());
  return { week, byCat, byDay, month: { ...cur, prev, savedDiff: cur.saved - prev.saved, spentDiff: cur.spent - prev.spent } };
}
