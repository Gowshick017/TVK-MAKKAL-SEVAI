import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Tamil } from "next/font/google";
import { LanguageProvider } from "@/components/LanguageContext";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const notoTamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-tamil",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-latin",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TVK Makkal Sevai | Tiruchengode Constituency (96)",
  description:
    "Bilingual citizen grievance, public needs, and ticket tracking portal for Tiruchengode Assembly Constituency (96).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ta" className={`${notoTamil.variable} ${inter.variable}`}>
      <body
        style={{ fontFamily: "var(--font-tamil), var(--font-latin), sans-serif" }}
        className="flex min-h-[100dvh] flex-col bg-[#F3F4F6] text-[#111827] antialiased"
      >
        <LanguageProvider>
          <PortalHeader />
          <div className="flex-1">{children}</div>
          <PortalFooter />
        </LanguageProvider>
      </body>
    </html>
  );
}
