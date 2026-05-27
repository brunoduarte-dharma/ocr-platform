import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

function IconUpload() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function IconBook() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );
}

function IconKey() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="7.5" cy="15.5" r="5.5" />
      <path d="M21 2l-9.6 9.6" />
      <path d="M15.5 7.5l3 3L22 7l-3-3" />
    </svg>
  );
}

function IconSupport() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

const CARDS = [
  {
    href: "/ocr",
    Icon: IconUpload,
    title: "Testar OCR",
    desc: "Envie um documento e veja a extração em tempo real",
    external: false,
  },
  {
    href: "https://ocr-api.com-us-east-2.dharma-ai.com/redoc",
    Icon: IconBook,
    title: "Documentação",
    desc: "Guias de integração, referência da API e exemplos",
    external: true,
  },
  {
    href: "/api-keys",
    Icon: IconKey,
    title: "API Keys",
    desc: "Autentique suas requisições à API",
    external: false,
  },
  {
    href: "mailto:contato@dharma-ai.com",
    Icon: IconSupport,
    title: "Suporte",
    desc: "Fale com o time da Dharma AI",
    external: true,
  },
];

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const fullName = user.user_metadata?.full_name || user.email || "";
  const firstName = fullName.split(" ")[0];
  const initial = firstName.charAt(0).toUpperCase();

  return (
    <div className="dash-home">
      <div className="dash-header">
        <div className="dash-avatar">{initial}</div>
        <h1 className="dash-greeting">Olá, {firstName}</h1>
        <p className="dash-subtitle">
          Teste o DharmaOCR, gerencie suas chaves e monitore o uso da API.
        </p>
      </div>

      <div className="dash-cards">
        {CARDS.map(({ href, Icon, title, desc, external }) => (
          <Link
            key={href}
            href={href}
            className="dash-card"
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            <div className="dash-card__icon"><Icon /></div>
            <span className="dash-card__title">{title}</span>
            <span className="dash-card__desc">{desc}</span>
          </Link>
        ))}
      </div>

      <div className="dash-recent">
        <div className="dash-recent__header">
          <span className="dash-recent__title">Processamentos recentes</span>
        </div>
        <div className="dash-recent__empty">
          <p>Nenhum documento processado ainda.</p>
          <Link href="/ocr" className="dash-recent__cta">Testar agora →</Link>
        </div>
      </div>
    </div>
  );
}
