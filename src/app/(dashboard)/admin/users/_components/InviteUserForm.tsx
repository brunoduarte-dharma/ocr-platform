"use client";

import { useState } from "react";
import { inviteUser } from "@/app/admin/actions";

export default function InviteUserForm() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await inviteUser(email);
      setSuccess(true);
      setEmail("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao enviar convite");
    } finally {
      setLoading(false);
    }
  }

  function handleClose() {
    setOpen(false);
    setSuccess(false);
    setError("");
    setEmail("");
  }

  return (
    <>
      <button className="admin-btn admin-btn--primary" onClick={() => setOpen(true)}>
        + Convidar usuário
      </button>

      {open && (
        <div className="admin-modal-backdrop" onClick={handleClose}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="admin-modal__title">Convidar por e-mail</h2>

            {success ? (
              <>
                <p className="admin-modal__success">Convite enviado para <strong>{email || "o usuário"}</strong>.</p>
                <div className="admin-modal__footer">
                  <button className="admin-btn admin-btn--primary" onClick={handleClose}>Fechar</button>
                </div>
              </>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="admin-field">
                  <label className="admin-label">E-mail</label>
                  <input
                    className="admin-input"
                    type="email"
                    placeholder="joao@empresa.com.br"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
                <p className="admin-modal__hint">
                  Um e-mail de convite será enviado. O usuário define a própria senha.
                </p>
                {error && <p className="admin-modal__error">{error}</p>}
                <div className="admin-modal__footer">
                  <button type="button" className="admin-btn" onClick={handleClose}>Cancelar</button>
                  <button type="submit" className="admin-btn admin-btn--primary" disabled={loading}>
                    {loading ? "Enviando…" : "Enviar convite"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
