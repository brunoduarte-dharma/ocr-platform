"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import AppPreview from "../_components/AppPreview";

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "password" | "forgot" | "forgot-sent">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleGoogleLogin() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  async function handleEmailContinue(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setStep("password");
    setError("");
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });

    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setStep("forgot-sent");
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="auth-split">
      <div className="auth-split__left">
        <div className="auth-split__inner">
          <div className="auth-logo">
            <img src="/logo.svg" alt="Dharma" height={28} />
          </div>

          <h1 className="auth-headline">
            Extraia dados de documentos com precisão cirúrgica.
          </h1>

          {step === "email" ? (
            <>
              <button
                type="button"
                className="auth-google-btn"
                onClick={handleGoogleLogin}
                disabled={loading}
              >
                <GoogleIcon />
                Continuar com Google
              </button>

              <div className="auth-or">OR</div>

              <form onSubmit={handleEmailContinue} className="auth-form">
                <div className="auth-field">
                  <label htmlFor="email">E-mail</label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="joao@empresa.com.br"
                    required
                    autoComplete="email"
                    autoFocus
                  />
                </div>

                <button type="submit" className="auth-continue-btn">
                  Continuar
                </button>
              </form>
            </>
          ) : step === "password" ? (
            <form onSubmit={handleSignIn} className="auth-form">
              <button
                type="button"
                className="auth-back"
                onClick={() => { setStep("email"); setError(""); }}
              >
                ← {email}
              </button>

              <div className="auth-field">
                <label htmlFor="password">
                  Senha
                  <button
                    type="button"
                    onClick={() => { setStep("forgot"); setError(""); }}
                    style={{ float: "right", background: "none", border: "none", fontSize: "12px", color: "var(--auth-teal, #0d9488)", cursor: "pointer", padding: 0 }}
                  >
                    Esqueci minha senha
                  </button>
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  autoFocus
                />
              </div>

              {error && <p className="auth-error">{error}</p>}

              <button type="submit" className="auth-submit-btn" disabled={loading}>
                {loading ? "Entrando..." : "Entrar"}
              </button>
            </form>
          ) : step === "forgot" ? (
            <form onSubmit={handleForgotPassword} className="auth-form">
              <button
                type="button"
                className="auth-back"
                onClick={() => { setStep("password"); setError(""); }}
              >
                ← Voltar
              </button>

              <p style={{ fontSize: "14px", color: "#555", marginBottom: "16px" }}>
                Enviaremos um link para redefinir sua senha para <strong>{email}</strong>.
              </p>

              {error && <p className="auth-error">{error}</p>}

              <button type="submit" className="auth-submit-btn" disabled={loading}>
                {loading ? "Enviando..." : "Enviar link de redefinição"}
              </button>
            </form>
          ) : (
            <div className="auth-form">
              <p style={{ fontSize: "15px", color: "#333", marginBottom: "8px" }}>
                <strong>Verifique seu e-mail</strong>
              </p>
              <p style={{ fontSize: "14px", color: "#555", marginBottom: "24px" }}>
                Enviamos um link para <strong>{email}</strong>. Clique nele para redefinir sua senha.
              </p>
              <button
                type="button"
                className="auth-submit-btn"
                onClick={() => { setStep("email"); setError(""); }}
              >
                Voltar para o login
              </button>
            </div>
          )}

          <p className="auth-terms">
            Ao entrar, você concorda com nossos{" "}
            <a href="#">Termos de Uso</a> e{" "}
            <a href="#">Política de Privacidade</a>.
          </p>

          <p className="auth-nav-link">
            Não tem conta? <Link href="/register">Criar acesso</Link>
          </p>
        </div>
      </div>

      <div className="auth-split__right">
        <AppPreview />
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908C16.658 14.013 17.64 11.706 17.64 9.2z" fill="white"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="white"/>
      <path d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z" fill="white"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 6.293C4.672 4.166 6.656 3.58 9 3.58z" fill="white"/>
    </svg>
  );
}
