import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { ExecutiveBackdrop } from "@/components/ui/executive-backdrop";
import { TactileClickListener } from "@/components/ui/tactile-click-listener";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Gestão PRR AGF — Programa de Reconhecimento e Recompensa",
  description:
    "Programa de Reconhecimento e Recompensa (PRR) da AGF Portas e Rodapés por portas líquidas, penalidade de horas extras e indicadores progressivos simétricos.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a2463",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
      style={{ colorScheme: "light" }}
    >
      <body className="antialiased min-h-screen custom-scrollbar bg-[#EEF3FB] text-[#0B1B3F] selection:bg-[#00D2FF]/25 selection:text-[#061438]">
        <ExecutiveBackdrop />
        <TactileClickListener />
        <div className="relative z-10 min-h-screen">{children}</div>
      </body>
    </html>
  );
}
