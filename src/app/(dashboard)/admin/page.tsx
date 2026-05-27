import { getAdminStats } from "@/app/admin/actions";
import Link from "next/link";

export default async function AdminPage() {
  const stats = await getAdminStats();

  return (
    <div className="page-content">
      <h1 className="page-title">Admin</h1>
      <p className="page-sub">Gerencie acessos e API keys do Playground.</p>

      <div className="admin-stats">
        <div className="admin-stat">
          <span className="admin-stat__value">{stats.totalUsers}</span>
          <span className="admin-stat__label">Usuários</span>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__value">{stats.totalKeys}</span>
          <span className="admin-stat__label">API Keys geradas</span>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__value">{stats.activeKeys}</span>
          <span className="admin-stat__label">Keys ativas</span>
        </div>
      </div>

      <div className="admin-actions">
        <Link href="/admin/users" className="admin-action-card">
          <span className="admin-action-card__title">Usuários</span>
          <span className="admin-action-card__desc">Convidar e visualizar usuários do Playground</span>
          <span className="admin-action-card__arrow">→</span>
        </Link>
        <Link href="/admin/api-keys" className="admin-action-card">
          <span className="admin-action-card__title">API Keys</span>
          <span className="admin-action-card__desc">Gerar e revogar chaves de acesso à API</span>
          <span className="admin-action-card__arrow">→</span>
        </Link>
      </div>
    </div>
  );
}
