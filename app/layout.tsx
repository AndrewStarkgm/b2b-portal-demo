import type { Metadata, Viewport } from "next";
import { Golos_Text } from "next/font/google";
import Tour from "@/components/Tour";
import "./globals.css";
import "./portal.css";
import "./look.css";
import "./phone.css";
const sans = Golos_Text({ subsets: ["cyrillic", "latin"], variable: "--sans", display: "swap" });
export const metadata: Metadata = { title: "ИнструментОпт — демо оптового портала", description: "Демо B2B-портала goodmg. Цены, остатки и компании вымышленные.", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="ru" className={sans.variable}><body>{children}<Tour /></body></html>;
}
