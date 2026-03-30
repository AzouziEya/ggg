import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CLOSING BRAIN — Assistant IA de Closing",
  description:
    "Votre cerveau de closing en temps réel. Transformez vos notes en ventes.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className="dark">
      <body className="h-screen overflow-hidden bg-[#07070e]">{children}</body>
    </html>
  );
}
