import { useState } from "react";
import { useLocation } from "wouter";
import { authClient, captureToken } from "../lib/auth";
import { Eye, EyeOff, School } from "lucide-react";

export default function LoginPage() {
  const [, navigate] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "login") {
        const res = await authClient.signIn.email(
          { email, password },
          { onSuccess: captureToken }
        );
        if (res.error) throw new Error(res.error.message);
        navigate("/dashboard");
      } else {
        const res = await authClient.signUp.email(
          { name, email, password },
          { onSuccess: captureToken }
        );
        if (res.error) throw new Error(res.error.message);
        navigate("/dashboard");
      }
    } catch (err: any) {
      setError(err.message || "Erro ao autenticar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex"
      style={{ background: "var(--bg-root)", fontFamily: "Inter" }}
    >
      {/* Left Panel */}
      <div
        className="hidden lg:flex flex-col justify-between p-10"
        style={{
          width: "45%",
          background: "linear-gradient(135deg, #0D1117 0%, #0A1628 50%, #070B14 100%)",
          borderRight: "1px solid var(--border)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Background pattern */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `radial-gradient(circle at 20% 80%, rgba(29,78,216,0.08) 0%, transparent 60%),
              radial-gradient(circle at 80% 20%, rgba(249,115,22,0.05) 0%, transparent 60%)`,
          }}
        />
        
        {/* Grid lines */}
        <div style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(rgba(30,42,58,0.3) 1px, transparent 1px),
            linear-gradient(90deg, rgba(30,42,58,0.3) 1px, transparent 1px)`,
          backgroundSize: "40px 40px",
        }} />

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div
            className="flex items-center justify-center rounded-xl"
            style={{ width: 44, height: 44, background: "var(--blue-600)" }}
          >
            <School size={22} color="#fff" />
          </div>
          <div>
            <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: "20px", color: "#F1F5F9" }}>SIGEM</div>
            <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>Sistema Integrado de Gestão Escolar</div>
          </div>
        </div>

        {/* Center content */}
        <div className="relative z-10">
          <div style={{ fontFamily: "Poppins", fontSize: "32px", fontWeight: 700, color: "#F1F5F9", lineHeight: 1.2, marginBottom: 16 }}>
            Gestão Escolar<br />
            <span style={{ color: "var(--blue-400)" }}>Nacional</span> de<br />
            Moçambique
          </div>
          <p style={{ color: "var(--text-secondary)", fontSize: "14px", lineHeight: 1.7, maxWidth: "360px" }}>
            Plataforma integrada para gestão de escolas, alunos, professores, finanças e muito mais — do Ministério às salas de aula.
          </p>

          {/* Stats */}
          <div className="flex gap-6 mt-8">
            {[
              { label: "Escolas", value: "5.200+" },
              { label: "Alunos", value: "8M+" },
              { label: "Províncias", value: "11" },
            ].map((stat) => (
              <div key={stat.label}>
                <div style={{ fontFamily: "Poppins", fontSize: "22px", fontWeight: 700, color: "#60A5FA" }}>{stat.value}</div>
                <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10" style={{ fontSize: "12px", color: "var(--text-muted)" }}>
          © 2025 SIGEM — República de Moçambique
        </div>
      </div>

      {/* Right Panel — Form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div style={{ width: "100%", maxWidth: "400px" }}>
          {/* Mobile logo */}
          <div className="flex lg:hidden items-center gap-2 mb-8 justify-center">
            <div
              className="flex items-center justify-center rounded-lg"
              style={{ width: 36, height: 36, background: "var(--blue-600)" }}
            >
              <School size={18} color="#fff" />
            </div>
            <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: "18px", color: "#F1F5F9" }}>SIGEM</span>
          </div>

          <div className="animate-fade-in-up">
            <h2 style={{ fontFamily: "Poppins", fontSize: "24px", fontWeight: 700, color: "#F1F5F9", marginBottom: 6 }}>
              {mode === "login" ? "Bem-vindo de volta" : "Criar conta"}
            </h2>
            <p style={{ color: "var(--text-muted)", fontSize: "13px", marginBottom: 28 }}>
              {mode === "login" ? "Aceda ao painel de gestão escolar" : "Registe-se no sistema SIGEM"}
            </p>

            {/* Tabs */}
            <div
              className="flex mb-6 p-1 rounded-lg"
              style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
            >
              {(["login", "register"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setMode(t)}
                  className="flex-1 py-2 rounded-md text-sm font-medium transition-all"
                  style={{
                    background: mode === t ? "var(--blue-600)" : "transparent",
                    color: mode === t ? "#fff" : "var(--text-muted)",
                    border: "none",
                    cursor: "pointer",
                    fontFamily: "Inter",
                    fontSize: "13px",
                  }}
                >
                  {t === "login" ? "Entrar" : "Registar"}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {mode === "register" && (
                <div>
                  <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 6, fontWeight: 500 }}>
                    Nome completo
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: José Macamo"
                    required
                  />
                </div>
              )}

              <div>
                <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 6, fontWeight: 500 }}>
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@mined.gov.mz"
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 6, fontWeight: 500 }}>
                  Palavra-passe
                </label>
                <div className="relative">
                  <input
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    style={{ paddingRight: "44px" }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                    style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", padding: 0 }}
                  >
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  className="p-3 rounded-lg text-sm"
                  style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", color: "#FCA5A5" }}
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-lg font-semibold mt-2 transition-all"
                style={{
                  background: loading ? "rgba(29,78,216,0.5)" : "var(--blue-600)",
                  color: "#fff",
                  border: "none",
                  cursor: loading ? "not-allowed" : "pointer",
                  fontFamily: "Poppins",
                  fontSize: "14px",
                }}
              >
                {loading ? "A processar..." : mode === "login" ? "Entrar no Sistema" : "Criar Conta"}
              </button>
            </form>

            <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 20, textAlign: "center" }}>
              Sistema integrado de gestão escolar. Apenas pessoal autorizado.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
