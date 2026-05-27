"use client";

import { useState } from "react";
import { generateApiKey } from "@/app/admin/actions";

interface User { id: string; email: string; full_name: string | null; }

export default function GenerateKeyForm({ users }: { users: User[] }) {
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [generatedKey, setGeneratedKey] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const key = await generateApiKey(userId, name);
      setGeneratedKey(key);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao gerar key");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(generatedKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleClose() {
    setOpen(false);
    setGeneratedKey("");
    setUserId("");
    setName("");
    setError("");
    setCopied(false);
  }

  return (
    <>
      <button className="admin-btn admin-btn--primary" onClick={() => setOpen(true)}>
        + Gerar API key
      </button>

      {open && (
        <div className="admin-modal-backdrop" onClick={handleClose}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>

            {generatedKey ? (
              <>
                <h2 className="admin-modal__title">Key gerada</h2>
                <p className="admin-modal__hint">
                  Guarde agora. Esta chave <strong>não será exibida novamente</strong>.
                </p>
                <div className="admin-key-display">
                  <code className="admin-key-display__code">{generatedKey}</code>
                  <button className="admin-btn admin-btn--primary" onClick={handleCopy}>
                    {copied ? "Copiado!" : "Copiar"}
                  </button>
                </div>
                <div className="admin-modal__footer">
                  <button className="admin-btn admin-btn--primary" onClick={handleClose}>Fechar</button>
                </div>
              </>
            ) : (
              <>
                <h2 className="admin-modal__title">Gerar API Key</h2>
                <form onSubmit={handleSubmit}>
                  <div className="admin-field">
                    <label className="admin-label">Usuário</label>
                    <select
                      className="admin-input"
                      value={userId}
                      onChange={(e) => setUserId(e.target.value)}
                      required
                    >
                      <option value="">Selecionar usuário</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.full_name ? `${u.full_name} (${u.email})` : u.email}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="admin-field">
                    <label className="admin-label">Nome da key</label>
                    <input
                      className="admin-input"
                      type="text"
                      placeholder="ex: Produção"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  {error && <p className="admin-modal__error">{error}</p>}
                  <div className="admin-modal__footer">
                    <button type="button" className="admin-btn" onClick={handleClose}>Cancelar</button>
                    <button type="submit" className="admin-btn admin-btn--primary" disabled={loading}>
                      {loading ? "Gerando…" : "Gerar"}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
