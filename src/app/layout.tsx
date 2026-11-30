import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WerkBon & Boeking | Afspraken & Offertes voor Vakmensen",
  description:
    "Multi-tenant afspraak- en offerteplatform voor lokale dienstverleners in Nederland.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="nl">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
