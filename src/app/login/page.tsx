"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/Ui";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"in" | "up">("in");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true); setMsg(null);
    const { data, error } = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (error) setMsg(error.message);
    else if (mode === "up" && !data.session) setMsg("Te enviamos un correo. Confírmalo y vuelve a entrar.");
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-6">
      <div>
        <p className="text-5xl">🪙</p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-monte-dark">Mi Dinero Claro</h1>
        <p className="mt-1 text-lg text-tinta/70">Que tu dinero deje de desaparecer.</p>
      </div>
      <div className="flex flex-col gap-3">
        <input type="email" autoComplete="email" placeholder="Correo" value={email} onChange={(e) => setEmail(e.target.value)}
          className="rounded-2xl border border-monte/20 bg-white px-4 py-3" />
        <input type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} placeholder="Contraseña (mínimo 6)" value={password}
          onChange={(e) => setPassword(e.target.value)} className="rounded-2xl border border-monte/20 bg-white px-4 py-3" />
        <Button onClick={submit} disabled={busy || !email || password.length < 6}>{mode === "in" ? "Entrar" : "Crear mi cuenta"}</Button>
        {msg && <p className="rounded-xl bg-coral-soft p-3 text-sm font-semibold text-coral">{msg}</p>}
        <button className="text-sm font-bold text-monte-dark underline" onClick={() => setMode(mode === "in" ? "up" : "in")}>
          {mode === "in" ? "Soy nueva: crear cuenta" : "Ya tengo cuenta: entrar"}
        </button>
      </div>
    </main>
  );
}
