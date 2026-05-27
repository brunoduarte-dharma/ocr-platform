import { listApiKeys, listUsers } from "@/app/admin/actions";
import GenerateKeyForm from "./_components/GenerateKeyForm";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
}

export default async function AdminApiKeysPage() {
  const [keys, users] = await Promise.all([listApiKeys(), listUsers()]);

  return (
    <div className="page-content">
      <div className="admin-page-header">
        <div>
          <h1 className="page-title">API Keys</h1>
          <p className="page-sub">Gere e revogue chaves de acesso para usuários.</p>
        </div>
        <GenerateKeyForm users={users} />
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Usuário</th>
              <th>Nome da key</th>
              <th>Prefixo</th>
              <th>Criada em</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {keys.length === 0 && (
              <tr>
                <td colSpan={6} className="admin-table__empty">Nenhuma key gerada ainda.</td>
              </tr>
            )}
            {keys.map((k) => (
              <tr key={k.id} className={k.revoked_at ? "admin-table__row--muted" : ""}>
                <td>{k.email}</td>
                <td>{k.name}</td>
                <td><code className="admin-code">{k.prefix}…</code></td>
                <td>{formatDate(k.created_at)}</td>
                <td>
                  <span className={`admin-badge ${k.revoked_at ? "admin-badge--revoked" : "admin-badge--active"}`}>
                    {k.revoked_at ? "Revogada" : "Ativa"}
                  </span>
                </td>
                <td>
                  {!k.revoked_at && (
                    <form action={async () => {
                      "use server";
                      const { revokeApiKey } = await import("@/app/admin/actions");
                      await revokeApiKey(k.id);
                    }}>
                      <button type="submit" className="admin-btn admin-btn--danger-ghost">
                        Revogar
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
