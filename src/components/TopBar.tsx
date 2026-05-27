"use client";

import { usePathname } from "next/navigation";

const LABELS: Record<string, string> = {
  "/dashboard": "Home",
  "/ocr": "Testar OCR",
  "/api-keys": "API Keys",
};

export default function TopBar() {
  const pathname = usePathname();
  const label = LABELS[pathname] ?? "Home";
  return (
    <div className="top-bar">
      <span className="top-bar__label">{label}</span>
    </div>
  );
}
