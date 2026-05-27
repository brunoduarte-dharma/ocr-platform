import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DharmaOCR Playground",
  description: "Teste o Smart OCR da Dharma AI com seus documentos.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
