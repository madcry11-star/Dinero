"use client";
import { useEffect, useState } from "react";

export function PwaRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}

/** Botón "Instalar app" (Android/Chrome). En iPhone se instala desde Compartir → Agregar a inicio. */
export function InstallButton() {
  const [evt, setEvt] = useState<any>(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e); };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);
  if (!evt || installed) return null;
  return (
    <button
      onClick={async () => { await evt.prompt(); setEvt(null); }}
      className="rounded-full bg-sol px-4 py-2 text-sm font-extrabold text-tinta shadow-sm active:scale-95"
    >
      📲 Instalar app
    </button>
  );
}
