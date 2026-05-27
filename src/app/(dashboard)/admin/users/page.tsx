import { listUsers } from "@/app/admin/actions";
import InviteUserForm from "./_components/InviteUserForm";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
}

export default async function AdminUsersPage() {
  const users = await listUsers();

  return (
    <div className="page-content">
      <div className="admin-page-header">
        <div>
          <h1 className="page-title">Usuários</h1>
          <p className="page-sub">Convide pessoas para acessar o Playground.</p>
        </div>
        <InviteUserForm />
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>E-mail</th>
              <th>Criado em</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 && (
              <tr>
                <td colSpan={4} className="admin-table__empty">Nenhum usuário encontrado.</td>
              </tr>
            )}
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.full_name || "—"}</td>
                <td>{u.email}</td>
                <td>{formatDate(u.created_at)}</td>
                <td>
                  <span className={`admin-badge ${u.role === "admin" ? "admin-badge--admin" : ""}`}>
                    {u.role}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
