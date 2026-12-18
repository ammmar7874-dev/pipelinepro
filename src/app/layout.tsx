import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Archivo, Instrument_Serif } from "next/font/google";
import { StoreProvider } from "@/lib/store";
import { Toaster } from "@/components/fx";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-archivo",
  display: "swap",
});

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["italic", "normal"],
  variable: "--font-instrument",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PipelinePro — Sales CRM",
  description: "PipelinePro is a sales CRM for small teams: deals pipeline, contacts, follow-ups and forecast in one place.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${instrument.variable}`}>
      <body>
        <StoreProvider>{children}</StoreProvider>
        <Toaster />
      </body>
    </html>
  );
}
