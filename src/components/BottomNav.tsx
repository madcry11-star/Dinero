"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Inicio", icon: "🏠" },
  { href: "/fondo", label: "Fondo", icon: "🛡️" },
  { href: "/gastar", label: "Gastar", icon: "➕", main: true },
  { href: "/reportes", label: "Reportes", icon: "📊" },
  { href: "/logros", label: "Logros", icon: "🏅" },
];

export default function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-monte/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:static md:border-0 md:bg-transparent md:pb-0">
      <ul className="mx-auto flex max-w-xl items-end justify-around px-2 md:max-w-3xl md:justify-center md:gap-3 md:py-3">
        {TABS.map((t) => {
          const active = path === t.href;
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                className={
                  t.main
                    ? "-mt-6 flex h-16 w-16 flex-col items-center justify-center rounded-full bg-monte text-white shadow-lg ring-4 ring-white active:scale-95 md:mt-0 md:h-auto md:w-auto md:rounded-full md:px-5 md:py-2"
                    : `flex flex-col items-center px-3 py-2 text-xs font-bold md:flex-row md:gap-2 md:rounded-full md:text-sm ${active ? "text-monte md:bg-monte-soft" : "text-tinta/50"}`
                }
              >
                <span className={t.main ? "text-2xl leading-none md:text-lg" : "text-xl"}>{t.icon}</span>
                <span className={t.main ? "text-[10px] font-extrabold md:text-sm" : ""}>{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
