import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TVK Makkal Sevai | Tiruchengode Constituency (96)",
  description:
    "Constituency grievance & public service portal for Tiruchengode Assembly Constituency (96).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
