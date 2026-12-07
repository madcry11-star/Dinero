import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import "./globals.css";
import BudgetProvider from "@/components/BudgetProvider";
import { PwaRegister } from "@/components/PwaRegister";

const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-fredoka" });
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito" });

export const metadata: Metadata = {
  title: "Mi Dinero Claro",
  description: "Sabe cuánto puedes gastar hoy, sin estrés.",
  manifest: "/manifest.webmanifest",
  applicationName: "Mi Dinero Claro",
  appleWebApp: { capable: true, title: "Mi Dinero Claro", statusBarStyle: "default" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
};
export const viewport: Viewport = { themeColor: "#1F8A5B", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${fredoka.variable} ${nunito.variable}`}>
      <body className="font-sans antialiased">
        <PwaRegister />
        <BudgetProvider>{children}</BudgetProvider>
      </body>
    </html>
  );
}
