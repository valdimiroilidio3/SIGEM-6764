import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  User, Lock, Bell, Settings, Database,
  Save, Eye, EyeOff, Camera, CheckCircle, AlertCircle,
  Smartphone, Mail, Key, Trash2, Download, Upload,
  Moon, Sun, Monitor, X, Globe, LogOut, RefreshCw
} from "lucide-react";
import { api } from "../lib/api";
import { useTheme } from "../contexts/theme-context";

// ─── Types ────────────────────────────────────────────────────────────────────
type Tab = "perfil" | "seguranca" | "notificacoes" | "sistema" | "dados";

// ─── Shared UI ────────────────────────────────────────────────────────────────
function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h2 style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: "18px", color: "var(--text-primary)", marginBottom: 4 }}>{title}</h2>
      {subtitle && <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>{subtitle}</p>}
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 6 }}>
      {children}
    </label>
  );
}

function InputField({ ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      style={{
        width: "100%", padding: "10px 12px", borderRadius: 8,
        border: "1px solid var(--border)", background: "var(--bg-root)",
        color: "var(--text-primary)", fontSize: "14px", fontFamily: "Inter",
        outline: "none", transition: "border-color 0.15s",
        ...props.style,
      }}
      onFocus={e => { e.currentTarget.style.borderColor = "var(--blue-600)"; }}
      onBlur={e => { e.currentTarget.style.borderColor = "var(--border)"; }}
    />
  );
}

function SelectField({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      style={{
        width: "100%", padding: "10px 12px", borderRadius: 8,
        border: "1px solid var(--border)", background: "var(--bg-root)",
        color: "var(--text-primary)", fontSize: "14px", fontFamily: "Inter", outline: "none",
        ...props.style,
      }}
    >
      {children}
    </select>
  );
}

function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <div className="flex items-center justify-between py-3" style={{ borderBottom: "1px solid var(--border-muted)" }}>
      <div>
        <p style={{ fontSize: "14px", color: "var(--text-primary)", fontWeight: 500 }}>{label}</p>
        {description && <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 2 }}>{description}</p>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        style={{
          width: 44, height: 24, borderRadius: 12, flexShrink: 0,
          background: checked ? "var(--blue-600)" : "var(--border)",
          border: "none", cursor: "pointer", position: "relative", transition: "background 0.2s",
        }}
      >
        <span style={{
          position: "absolute", top: 3, left: checked ? 23 : 3,
          width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "left 0.2s",
        }} />
      </button>
    </div>
  );
}

function Toast({ message, type }: { message: string; type: "success" | "error" }) {
  return (
    <div
      className="flex items-center gap-2 px-4 py-3 rounded-xl"
      style={{
        position: "fixed", bottom: 24, right: 24, zIndex: 9999,
        background: type === "success" ? "#10B981" : "#EF4444",
        color: "#fff", fontSize: "13px", fontWeight: 600,
        boxShadow: "0 4px 24px rgba(0,0,0,0.3)",
        animation: "slideUp 0.3s ease",
      }}
    >
      {type === "success" ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
      {message}
    </div>
  );
}

function SaveBtn({ loading, saved, label = "Guardar Alterações" }: { loading?: boolean; saved?: boolean; label?: string }) {
  return (
    <button
      type="submit"
      className="flex items-center gap-2 px-5 py-2.5 rounded-lg"
      style={{
        background: saved ? "#10B981" : "var(--blue-600)",
        color: "#fff", border: "none", cursor: loading ? "not-allowed" : "pointer",
        fontSize: "13px", fontWeight: 600, fontFamily: "Inter", transition: "background 0.3s",
        opacity: loading ? 0.7 : 1,
      }}
    >
      {saved ? <CheckCircle size={15} /> : loading ? <RefreshCw size={15} className="animate-spin" /> : <Save size={15} />}
      {loading ? "A guardar..." : saved ? "Guardado!" : label}
    </button>
  );
}

// ─── PERFIL TAB ───────────────────────────────────────────────────────────────
function PerfilTab() {
  const qc = useQueryClient();
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarBase64, setAvatarBase64] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const { data: perfil, isLoading } = useQuery({
    queryKey: ["configuracoes-perfil"],
    queryFn: async () => {
      const res = await fetch("/api/configuracoes/perfil", {
        headers: { Authorization: `Bearer ${localStorage.getItem("sigem_bearer_token") ?? ""}` },
      });
      return res.json();
    },
  });

  const [form, setForm] = useState({ name: "", email: "", cargo: "admin", telefone: "", provincia: "Maputo", escola: "" });

  useEffect(() => {
    if (perfil) {
      setForm({
        name: perfil.name ?? "",
        email: perfil.email ?? "",
        cargo: perfil.cargo ?? "admin",
        telefone: perfil.telefone ?? "",
        provincia: perfil.provincia ?? "Maputo",
        escola: perfil.escola ?? "",
      });
      if (perfil.image) setAvatarPreview(perfil.image);
    }
  }, [perfil]);

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch("/api/configuracoes/perfil", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("sigem_bearer_token") ?? ""}` },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Erro ao guardar");
      return res.json();
    },
    onSuccess: () => {
      setSaved(true);
      setToast({ msg: "Perfil atualizado com sucesso!", type: "success" });
      qc.invalidateQueries({ queryKey: ["configuracoes-perfil"] });
      setTimeout(() => { setSaved(false); setToast(null); }, 2500);
    },
    onError: () => {
      setToast({ msg: "Erro ao guardar perfil.", type: "error" });
      setTimeout(() => setToast(null), 3000);
    },
  });

  const handleAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const result = ev.target?.result as string;
      setAvatarPreview(result);
      // Extract base64
      const base64 = result.split(",")[1];
      setAvatarBase64(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: any = { ...form };
    if (avatarBase64) payload.image = avatarPreview; // send full data URL
    mutation.mutate(payload);
  };

  if (isLoading) return <div style={{ color: "var(--text-muted)", padding: 32 }}>A carregar...</div>;

  const provincias = ["Maputo Cidade", "Maputo", "Gaza", "Inhambane", "Sofala", "Manica", "Tete", "Zambézia", "Nampula", "Cabo Delgado", "Niassa"];

  return (
    <>
      {toast && <Toast message={toast.msg} type={toast.type} />}
      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <SectionTitle title="Perfil do Utilizador" subtitle="Informações pessoais e dados da conta." />

        {/* Avatar */}
        <div className="flex items-center gap-5">
          <div className="relative">
            <div
              className="flex items-center justify-center rounded-full overflow-hidden flex-shrink-0"
              style={{ width: 80, height: 80, background: "var(--blue-600)", fontSize: "28px", fontWeight: 700, color: "#fff", fontFamily: "Poppins" }}
            >
              {avatarPreview ? (
                <img src={avatarPreview} alt="Avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                (form.name || "A").charAt(0).toUpperCase()
              )}
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="absolute bottom-0 right-0 flex items-center justify-center rounded-full"
              style={{ width: 26, height: 26, background: "var(--bg-card)", border: "2px solid var(--border)", cursor: "pointer" }}
            >
              <Camera size={12} style={{ color: "var(--text-muted)" }} />
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleAvatar} />
          </div>
          <div>
            <p style={{ fontWeight: 600, fontSize: "15px", color: "var(--text-primary)" }}>{form.name || "—"}</p>
            <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 2 }}>{form.cargo}</p>
            <p style={{ fontSize: "12px", color: "var(--blue-400)", marginTop: 2 }}>{form.email}</p>
          </div>
        </div>

        {/* Fields */}
        <div className="grid gap-4" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <div>
            <Label>Nome Completo</Label>
            <InputField value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <Label>Email</Label>
            <InputField type="email" value={form.email} disabled style={{ opacity: 0.6, cursor: "not-allowed" }} />
            <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: 4 }}>O email não pode ser alterado aqui.</p>
          </div>
          <div>
            <Label>Cargo / Função</Label>
            <SelectField value={form.cargo} onChange={e => setForm({ ...form, cargo: e.target.value })}>
              <option value="admin">Administrador</option>
              <option value="diretor">Diretor</option>
              <option value="professor">Professor</option>
              <option value="pai">Encarregado</option>
              <option value="aluno">Aluno</option>
            </SelectField>
          </div>
          <div>
            <Label>Telefone</Label>
            <InputField value={form.telefone} onChange={e => setForm({ ...form, telefone: e.target.value })} placeholder="+258 84 000 0000" />
          </div>
          <div>
            <Label>Província</Label>
            <SelectField value={form.provincia} onChange={e => setForm({ ...form, provincia: e.target.value })}>
              {provincias.map(p => <option key={p} value={p}>{p}</option>)}
            </SelectField>
          </div>
          <div>
            <Label>Escola / Instituição</Label>
            <InputField value={form.escola} onChange={e => setForm({ ...form, escola: e.target.value })} placeholder="Nome da escola" />
          </div>
        </div>

        <div className="flex justify-end">
          <SaveBtn loading={mutation.isPending} saved={saved} />
        </div>
      </form>
    </>
  );
}

// ─── SEGURANÇA TAB ────────────────────────────────────────────────────────────
function SegurancaTab() {
  const [pw, setPw] = useState({ atual: "", nova: "", confirmar: "" });
  const [show, setShow] = useState({ atual: false, nova: false, confirmar: false });
  const [pwSaved, setPwSaved] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [pwLoading, setPwLoading] = useState(false);

  const { data: sessoes = [], isLoading: loadingSessoes, refetch } = useQuery({
    queryKey: ["sessoes"],
    queryFn: async () => {
      const res = await fetch("/api/configuracoes/sessoes", {
        headers: { Authorization: `Bearer ${localStorage.getItem("sigem_bearer_token") ?? ""}` },
      });
      return res.json();
    },
  });

  const revogarSessao = async (id: string) => {
    await fetch(`/api/configuracoes/sessoes/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${localStorage.getItem("sigem_bearer_token") ?? ""}` },
    });
    refetch();
    setToast({ msg: "Sessão revogada.", type: "success" });
    setTimeout(() => setToast(null), 2000);
  };

  const strength = (pass: string) => {
    if (!pass) return 0;
    let s = 0;
    if (pass.length >= 8) s++;
    if (/[A-Z]/.test(pass)) s++;
    if (/[0-9]/.test(pass)) s++;
    if (/[^A-Za-z0-9]/.test(pass)) s++;
    return s;
  };
  const str = strength(pw.nova);
  const strLabel = ["", "Fraca", "Razoável", "Boa", "Forte"][str];
  const strColor = ["", "#EF4444", "#F59E0B", "#3B82F6", "#10B981"][str];

  const handleChangePw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.nova !== pw.confirmar) { setToast({ msg: "As palavras-passe não coincidem.", type: "error" }); setTimeout(() => setToast(null), 3000); return; }
    if (pw.nova.length < 8) { setToast({ msg: "Mínimo 8 caracteres.", type: "error" }); setTimeout(() => setToast(null), 3000); return; }

    setPwLoading(true);
    try {
      const res = await fetch("/api/configuracoes/password", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("sigem_bearer_token") ?? ""}` },
        body: JSON.stringify({ currentPassword: pw.atual, newPassword: pw.nova }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro");
      setPwSaved(true);
      setToast({ msg: "Palavra-passe alterada com sucesso!", type: "success" });
      setPw({ atual: "", nova: "", confirmar: "" });
      setTimeout(() => { setPwSaved(false); setToast(null); }, 3000);
    } catch (err: any) {
      setToast({ msg: err.message ?? "Erro ao alterar.", type: "error" });
      setTimeout(() => setToast(null), 3000);
    } finally {
      setPwLoading(false);
    }
  };

  const formatDevice = (ua: string) => {
    if (!ua || ua === "—") return "Dispositivo desconhecido";
    if (ua.includes("Chrome")) return "Chrome";
    if (ua.includes("Firefox")) return "Firefox";
    if (ua.includes("Safari")) return "Safari";
    return ua.length > 40 ? ua.substring(0, 40) + "…" : ua;
  };

  const formatDate = (ts: any) => {
    if (!ts) return "—";
    try { return new Date(ts).toLocaleString("pt-MZ", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }); } catch { return "—"; }
  };

  return (
    <>
      {toast && <Toast message={toast.msg} type={toast.type} />}
      <div className="flex flex-col gap-6">
        <SectionTitle title="Segurança da Conta" subtitle="Gerencie a sua palavra-passe e sessões ativas." />

        {/* Change Password */}
        <div className="rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
          <div className="flex items-center gap-2 mb-4">
            <Key size={16} style={{ color: "#3B82F6" }} />
            <h3 style={{ fontWeight: 600, fontSize: "15px", color: "var(--text-primary)", fontFamily: "Poppins" }}>Alterar Palavra-passe</h3>
          </div>
          <form onSubmit={handleChangePw} className="flex flex-col gap-4">
            {(["atual", "nova", "confirmar"] as const).map(field => (
              <div key={field}>
                <Label>{field === "atual" ? "Palavra-passe Atual" : field === "nova" ? "Nova Palavra-passe" : "Confirmar Nova"}</Label>
                <div className="relative">
                  <InputField
                    type={show[field] ? "text" : "password"}
                    value={pw[field]}
                    onChange={e => setPw({ ...pw, [field]: e.target.value })}
                    style={{ paddingRight: 40 }}
                    required
                  />
                  <button type="button" onClick={() => setShow({ ...show, [field]: !show[field] })}
                    style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                    {show[field] ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {field === "nova" && pw.nova && (
                  <div className="flex items-center gap-2 mt-2">
                    {[1, 2, 3, 4].map(i => (
                      <div key={i} style={{ height: 3, flex: 1, borderRadius: 2, background: i <= str ? strColor : "var(--border)", transition: "background 0.2s" }} />
                    ))}
                    <span style={{ fontSize: "11px", color: strColor, fontWeight: 600, minWidth: 55 }}>{strLabel}</span>
                  </div>
                )}
              </div>
            ))}
            <div className="flex justify-end">
              <SaveBtn loading={pwLoading} saved={pwSaved} label="Alterar Palavra-passe" />
            </div>
          </form>
        </div>

        {/* Sessions */}
        <div className="rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Monitor size={16} style={{ color: "#F97316" }} />
              <h3 style={{ fontWeight: 600, fontSize: "15px", color: "var(--text-primary)", fontFamily: "Poppins" }}>Sessões Ativas</h3>
            </div>
            <button onClick={() => refetch()} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
              <RefreshCw size={14} />
            </button>
          </div>

          {loadingSessoes ? (
            <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>A carregar...</p>
          ) : sessoes.length === 0 ? (
            <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>Nenhuma sessão encontrada.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {sessoes.map((s: any) => (
                <div key={s.id} className="flex items-center justify-between p-3 rounded-lg"
                  style={{ background: "var(--bg-root)", border: `1px solid ${s.isCurrent ? "var(--blue-600)" : "var(--border-muted)"}` }}>
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg flex items-center justify-center"
                      style={{ width: 36, height: 36, background: s.isCurrent ? "#1D4ED820" : "var(--border)" }}>
                      <Monitor size={15} style={{ color: s.isCurrent ? "#3B82F6" : "var(--text-muted)" }} />
                    </div>
                    <div>
                      <p style={{ fontSize: "13px", fontWeight: 500, color: "var(--text-primary)" }}>{formatDevice(s.userAgent)}</p>
                      <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                        {s.ipAddress !== "—" ? `${s.ipAddress} · ` : ""}{formatDate(s.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {s.isCurrent ? (
                      <span className="px-2 py-0.5 rounded-full" style={{ background: "#10B98120", color: "#10B981", fontSize: "10px", fontWeight: 700 }}>ATUAL</span>
                    ) : (
                      <button onClick={() => revogarSessao(s.id)}
                        className="flex items-center gap-1 px-3 py-1 rounded-lg"
                        style={{ background: "#EF444415", border: "1px solid #EF444430", color: "#EF4444", cursor: "pointer", fontSize: "11px", fontWeight: 600 }}>
                        <X size={11} /> Revogar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ─── NOTIFICAÇÕES TAB ─────────────────────────────────────────────────────────
function NotificacoesTab() {
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [saved, setSaved] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["notif-prefs"],
    queryFn: async () => {
      const res = await fetch("/api/configuracoes/notificacoes", {
        headers: { Authorization: `Bearer ${localStorage.getItem("sigem_bearer_token") ?? ""}` },
      });
      return res.json();
    },
  });

  const [notifs, setNotifs] = useState({
    email_novos_alunos: true, email_pagamentos: true, email_relatorios: false, email_comunicados: true,
    push_alertas: true, push_mensagens: false, push_aprovacoes: true,
    sms_urgente: false, sms_pagamentos: true, resumo_diario: true, resumo_semanal: false,
  });

  useEffect(() => { if (data) setNotifs(data); }, [data]);

  const set = (key: keyof typeof notifs) => (v: boolean) => setNotifs(n => ({ ...n, [key]: v }));

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/configuracoes/notificacoes", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("sigem_bearer_token") ?? ""}` },
        body: JSON.stringify(notifs),
      });
      if (!res.ok) throw new Error("Erro");
      return res.json();
    },
    onSuccess: () => {
      setSaved(true);
      setToast({ msg: "Preferências guardadas!", type: "success" });
      setTimeout(() => { setSaved(false); setToast(null); }, 2500);
    },
    onError: () => {
      setToast({ msg: "Erro ao guardar.", type: "error" });
      setTimeout(() => setToast(null), 3000);
    },
  });

  if (isLoading) return <div style={{ color: "var(--text-muted)", padding: 32 }}>A carregar...</div>;

  return (
    <>
      {toast && <Toast message={toast.msg} type={toast.type} />}
      <div className="flex flex-col gap-6">
        <SectionTitle title="Notificações" subtitle="Controla quando e como deseja ser notificado." />

        {[
          { icon: Mail, color: "#3B82F6", title: "Notificações por Email", items: [
            { key: "email_novos_alunos", label: "Novos alunos matriculados", desc: "Email quando um novo aluno é registado." },
            { key: "email_pagamentos", label: "Confirmações de pagamento", desc: "Alertas sobre propinas e transações." },
            { key: "email_relatorios", label: "Relatórios automáticos", desc: "Resumos mensais de desempenho." },
            { key: "email_comunicados", label: "Novos comunicados", desc: "Notificações de comunicados escolares." },
          ]},
          { icon: Bell, color: "#F97316", title: "Notificações Push", items: [
            { key: "push_alertas", label: "Alertas do sistema", desc: "Erros críticos e manutenção." },
            { key: "push_mensagens", label: "Novas mensagens", desc: "Chat e comunicação interna." },
            { key: "push_aprovacoes", label: "Pedidos de aprovação", desc: "Itens que requerem ação imediata." },
          ]},
          { icon: Smartphone, color: "#10B981", title: "Notificações SMS", items: [
            { key: "sms_urgente", label: "Alertas urgentes", desc: "Apenas situações críticas." },
            { key: "sms_pagamentos", label: "Confirmação M-Pesa / e-Mola", desc: "SMS por transação processada." },
          ]},
          { icon: Database, color: "#8B5CF6", title: "Resumos Periódicos", items: [
            { key: "resumo_diario", label: "Resumo diário", desc: "Actividades do dia." },
            { key: "resumo_semanal", label: "Relatório semanal", desc: "Análise semanal de métricas." },
          ]},
        ].map(section => (
          <div key={section.title} className="rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <div className="flex items-center gap-3 mb-4">
              <section.icon size={18} style={{ color: section.color }} />
              <h3 style={{ fontWeight: 600, fontSize: "15px", color: "var(--text-primary)", fontFamily: "Poppins" }}>{section.title}</h3>
            </div>
            {section.items.map(item => (
              <Toggle
                key={item.key}
                checked={notifs[item.key as keyof typeof notifs] as boolean}
                onChange={set(item.key as keyof typeof notifs)}
                label={item.label}
                description={item.desc}
              />
            ))}
          </div>
        ))}

        <div className="flex justify-end">
          <button
            onClick={() => saveMutation.mutate()}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg"
            style={{
              background: saved ? "#10B981" : "var(--blue-600)",
              color: "#fff", border: "none", cursor: "pointer",
              fontSize: "13px", fontWeight: 600, fontFamily: "Inter",
            }}
          >
            {saved ? <CheckCircle size={15} /> : <Save size={15} />}
            {saveMutation.isPending ? "A guardar..." : saved ? "Guardado!" : "Guardar Preferências"}
          </button>
        </div>
      </div>
    </>
  );
}

// ─── SISTEMA TAB ──────────────────────────────────────────────────────────────
function SistemaTab() {
  const { theme: currentTheme, setTheme } = useTheme();
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [saved, setSaved] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["user-prefs"],
    queryFn: async () => {
      const res = await fetch("/api/configuracoes/preferencias", {
        headers: { Authorization: `Bearer ${localStorage.getItem("sigem_bearer_token") ?? ""}` },
      });
      return res.json();
    },
  });

  const [prefs, setPrefs] = useState({ tema: "dark" as "dark" | "light" | "auto", idioma: "pt-MZ", timezone: "Africa/Maputo", moeda: "MZN" });

  useEffect(() => {
    if (data) { setPrefs(data); setTheme(data.tema ?? "dark"); }
  }, [data]);

  const handleThemeChange = (t: "dark" | "light" | "auto") => {
    setPrefs(p => ({ ...p, tema: t }));
    setTheme(t); // Apply immediately
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/configuracoes/preferencias", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("sigem_bearer_token") ?? ""}` },
        body: JSON.stringify(prefs),
      });
      if (!res.ok) throw new Error("Erro");
      return res.json();
    },
    onSuccess: () => {
      setSaved(true);
      setToast({ msg: "Preferências do sistema guardadas!", type: "success" });
      setTimeout(() => { setSaved(false); setToast(null); }, 2500);
    },
    onError: () => {
      setToast({ msg: "Erro ao guardar.", type: "error" });
      setTimeout(() => setToast(null), 3000);
    },
  });

  if (isLoading) return <div style={{ color: "var(--text-muted)", padding: 32 }}>A carregar...</div>;

  return (
    <>
      {toast && <Toast message={toast.msg} type={toast.type} />}
      <form onSubmit={e => { e.preventDefault(); saveMutation.mutate(); }} className="flex flex-col gap-6">
        <SectionTitle title="Configurações do Sistema" subtitle="Personalização da plataforma e preferências regionais." />

        {/* Tema */}
        <div className="rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
          <div className="flex items-center gap-2 mb-4">
            <Palette size={16} style={{ color: "#8B5CF6" }} />
            <h3 style={{ fontWeight: 600, fontSize: "15px", color: "var(--text-primary)", fontFamily: "Poppins" }}>Aparência</h3>
          </div>
          <Label>Tema</Label>
          <div className="grid gap-3" style={{ gridTemplateColumns: "1fr 1fr 1fr" }}>
            {([
              { id: "dark" as const, icon: Moon, label: "Escuro", desc: "Fundo escuro premium" },
              { id: "light" as const, icon: Sun, label: "Claro", desc: "Fundo branco limpo" },
              { id: "auto" as const, icon: Monitor, label: "Sistema", desc: "Segue o SO" },
            ]).map(({ id, icon: Icon, label, desc }) => (
              <button
                key={id}
                type="button"
                onClick={() => handleThemeChange(id)}
                className="flex flex-col items-center gap-2 p-4 rounded-xl transition-all"
                style={{
                  background: prefs.tema === id ? "var(--blue-600)" : "var(--bg-root)",
                  border: `2px solid ${prefs.tema === id ? "var(--blue-600)" : "var(--border)"}`,
                  cursor: "pointer",
                  color: prefs.tema === id ? "#fff" : "var(--text-muted)",
                }}
              >
                <Icon size={20} />
                <span style={{ fontSize: "12px", fontWeight: 700 }}>{label}</span>
                <span style={{ fontSize: "10px", opacity: 0.7 }}>{desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Regional */}
        <div className="rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
          <div className="flex items-center gap-2 mb-4">
            <Globe size={16} style={{ color: "#10B981" }} />
            <h3 style={{ fontWeight: 600, fontSize: "15px", color: "var(--text-primary)", fontFamily: "Poppins" }}>Regional</h3>
          </div>
          <div className="grid gap-4" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <div>
              <Label>Idioma</Label>
              <SelectField value={prefs.idioma} onChange={e => setPrefs(p => ({ ...p, idioma: e.target.value }))}>
                <option value="pt-MZ">Português (Moçambique)</option>
                <option value="pt-PT">Português (Portugal)</option>
                <option value="en">English</option>
              </SelectField>
            </div>
            <div>
              <Label>Fuso Horário</Label>
              <SelectField value={prefs.timezone} onChange={e => setPrefs(p => ({ ...p, timezone: e.target.value }))}>
                <option value="Africa/Maputo">Africa/Maputo (UTC+2)</option>
                <option value="UTC">UTC (GMT)</option>
                <option value="Europe/Lisbon">Europe/Lisbon</option>
              </SelectField>
            </div>
            <div>
              <Label>Moeda</Label>
              <SelectField value={prefs.moeda} onChange={e => setPrefs(p => ({ ...p, moeda: e.target.value }))}>
                <option value="MZN">MZN — Metical Moçambicano</option>
                <option value="USD">USD — Dólar Americano</option>
                <option value="EUR">EUR — Euro</option>
              </SelectField>
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
          <h3 style={{ fontWeight: 600, fontSize: "15px", color: "var(--text-primary)", marginBottom: 12, fontFamily: "Poppins" }}>Informações do Sistema</h3>
          <div className="grid gap-3" style={{ gridTemplateColumns: "1fr 1fr" }}>
            {[
              { label: "Versão", value: "SIGEM v1.0.0" },
              { label: "Ambiente", value: "Produção" },
              { label: "Base de Dados", value: "LibSQL / Turso" },
              { label: "Stack", value: "Bun · Hono · React · Drizzle" },
            ].map(item => (
              <div key={item.label} className="p-3 rounded-lg" style={{ background: "var(--bg-root)", border: "1px solid var(--border-muted)" }}>
                <p style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{item.label}</p>
                <p style={{ fontSize: "13px", color: "var(--text-primary)", marginTop: 4, fontWeight: 500 }}>{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <SaveBtn loading={saveMutation.isPending} saved={saved} />
        </div>
      </form>
    </>
  );
}

// ─── DADOS TAB ────────────────────────────────────────────────────────────────
function DadosTab() {
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ inseridos: number; erros: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [importTipo, setImportTipo] = useState<"alunos" | "professores">("alunos");

  const token = localStorage.getItem("sigem_bearer_token") ?? "";

  const exportar = async (formato: "json" | "csv") => {
    setExporting(true);
    try {
      const res = await fetch(`/api/configuracoes/exportar?formato=${formato}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = formato === "json" ? "sigem-backup.json" : "sigem-alunos.csv";
      a.click();
      URL.revokeObjectURL(url);
      setToast({ msg: `Exportação ${formato.toUpperCase()} concluída!`, type: "success" });
    } catch {
      setToast({ msg: "Erro na exportação.", type: "error" });
    } finally {
      setExporting(false);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setImportResult(null);

    try {
      const text = await file.text();
      let dados: any[] = [];

      if (file.name.endsWith(".json")) {
        const parsed = JSON.parse(text);
        dados = Array.isArray(parsed) ? parsed : parsed[importTipo] ?? [];
      } else {
        // Parse CSV
        const lines = text.split("\n").filter(Boolean);
        const headers = lines[0].split(",").map(h => h.trim().replace(/"/g, ""));
        dados = lines.slice(1).map(line => {
          const vals = line.split(",").map(v => v.trim().replace(/"/g, ""));
          const obj: any = {};
          headers.forEach((h, i) => { obj[h] = vals[i] ?? ""; });
          return obj;
        });
      }

      const res = await fetch("/api/configuracoes/importar", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ tipo: importTipo, dados }),
      });
      const result = await res.json();
      setImportResult(result);
      setToast({ msg: `Importados ${result.inseridos} registos com sucesso!`, type: "success" });
    } catch {
      setToast({ msg: "Erro ao processar ficheiro.", type: "error" });
    } finally {
      setImporting(false);
      setTimeout(() => setToast(null), 4000);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <>
      {toast && <Toast message={toast.msg} type={toast.type} />}
      <div className="flex flex-col gap-6">
        <SectionTitle title="Gestão de Dados" subtitle="Exportação, importação e manutenção dos dados do SIGEM." />

        {/* Exportar */}
        <div className="rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
          <div className="flex items-center gap-2 mb-2">
            <Download size={16} style={{ color: "#3B82F6" }} />
            <h3 style={{ fontWeight: 600, fontSize: "15px", color: "var(--text-primary)", fontFamily: "Poppins" }}>Exportar Dados</h3>
          </div>
          <p style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: 16 }}>
            Exporta todos os dados reais do sistema em formato JSON completo ou CSV de alunos.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => exportar("json")}
              disabled={exporting}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg"
              style={{ background: "var(--blue-600)", color: "#fff", border: "none", cursor: exporting ? "not-allowed" : "pointer", fontSize: "13px", fontWeight: 600, opacity: exporting ? 0.7 : 1 }}
            >
              {exporting ? <RefreshCw size={14} className="animate-spin" /> : <Download size={14} />}
              Exportar JSON
            </button>
            <button
              onClick={() => exportar("csv")}
              disabled={exporting}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg"
              style={{ background: "var(--bg-root)", color: "var(--text-primary)", border: "1px solid var(--border)", cursor: exporting ? "not-allowed" : "pointer", fontSize: "13px", fontWeight: 600, opacity: exporting ? 0.7 : 1 }}
            >
              <Download size={14} />
              Exportar CSV (Alunos)
            </button>
          </div>
        </div>

        {/* Importar */}
        <div className="rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
          <div className="flex items-center gap-2 mb-2">
            <Upload size={16} style={{ color: "#10B981" }} />
            <h3 style={{ fontWeight: 600, fontSize: "15px", color: "var(--text-primary)", fontFamily: "Poppins" }}>Importar Dados via CSV / JSON</h3>
          </div>
          <p style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: 16 }}>
            Importa alunos ou professores em massa. CSV deve ter colunas: nome, apelido, e as colunas do tipo.
          </p>
          <div className="flex items-center gap-3 mb-4">
            <Label>Tipo de dados:</Label>
            <div className="flex gap-2">
              {(["alunos", "professores"] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setImportTipo(t)}
                  className="px-3 py-1.5 rounded-lg"
                  style={{
                    background: importTipo === t ? "var(--blue-600)" : "var(--bg-root)",
                    color: importTipo === t ? "#fff" : "var(--text-muted)",
                    border: `1px solid ${importTipo === t ? "var(--blue-600)" : "var(--border)"}`,
                    cursor: "pointer", fontSize: "12px", fontWeight: 600, textTransform: "capitalize",
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div
            className="flex flex-col items-center justify-center p-8 rounded-xl cursor-pointer transition-all"
            style={{ border: "2px dashed var(--border)" }}
            onClick={() => fileRef.current?.click()}
          >
            {importing ? (
              <RefreshCw size={24} style={{ color: "var(--blue-600)", marginBottom: 8 }} className="animate-spin" />
            ) : (
              <Upload size={24} style={{ color: "var(--text-muted)", marginBottom: 8 }} />
            )}
            <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
              {importing ? "A processar ficheiro..." : "Clica para selecionar CSV ou JSON"}
            </p>
            <p style={{ fontSize: "11px", color: "var(--blue-400)", marginTop: 4 }}>Suporta .csv e .json · máx. 10MB</p>
          </div>
          <input ref={fileRef} type="file" accept=".csv,.json" hidden onChange={handleImport} />

          {importResult && (
            <div className="mt-4 p-4 rounded-lg flex items-center gap-4"
              style={{ background: "#10B98110", border: "1px solid #10B98130" }}>
              <CheckCircle size={18} style={{ color: "#10B981", flexShrink: 0 }} />
              <div>
                <p style={{ fontSize: "13px", color: "#10B981", fontWeight: 600 }}>Importação concluída!</p>
                <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 2 }}>
                  {importResult.inseridos} registos inseridos · {importResult.erros} erros
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Zona de perigo */}
        <div className="rounded-xl p-5" style={{ background: "#EF444408", border: "1px solid #EF444330" }}>
          <h3 style={{ fontWeight: 700, fontSize: "15px", color: "#EF4444", marginBottom: 4, fontFamily: "Poppins" }}>Zona de Perigo</h3>
          <p style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: 16 }}>Estas acções são irreversíveis. Procede com cuidado extremo.</p>
          <div className="flex flex-col gap-3">
            {[
              { label: "Limpar cache do sistema", desc: "Remove dados temporários e optimiza o desempenho.", color: "#F59E0B", action: "Limpar Cache" },
              { label: "Eliminar todos os dados", desc: "Remove permanentemente todos os dados do sistema.", color: "#EF4444", action: "Eliminar", icon: Trash2 },
            ].map(item => (
              <div key={item.label} className="flex items-center justify-between p-4 rounded-lg"
                style={{ background: "var(--bg-root)", border: "1px solid var(--border)" }}>
                <div>
                  <p style={{ fontSize: "14px", fontWeight: 600, color: item.color }}>{item.label}</p>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>{item.desc}</p>
                </div>
                <button className="flex items-center gap-1 px-4 py-2 rounded-lg"
                  style={{ background: `${item.color}15`, border: `1px solid ${item.color}40`, color: item.color, cursor: "pointer", fontSize: "12px", fontWeight: 600 }}
                  onClick={() => { if (!window.confirm(`Confirmas: ${item.label}?`)) return; setToast({ msg: `${item.action} executado (demo).`, type: "success" }); setTimeout(() => setToast(null), 2500); }}>
                  {item.icon && <item.icon size={13} />}
                  {item.action}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

// Missing import for Palette
import { Palette } from "lucide-react";

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
export default function ConfiguracoesPage() {
  const [activeTab, setActiveTab] = useState<Tab>("perfil");

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: "perfil", label: "Perfil", icon: User },
    { id: "seguranca", label: "Segurança", icon: Lock },
    { id: "notificacoes", label: "Notificações", icon: Bell },
    { id: "sistema", label: "Sistema", icon: Settings },
    { id: "dados", label: "Dados", icon: Database },
  ];

  return (
    <div style={{ padding: "28px 32px", maxWidth: 900 }}>
      <div className="mb-8">
        <h1 style={{ fontFamily: "Poppins", fontWeight: 800, fontSize: "24px", color: "var(--text-primary)", marginBottom: 4 }}>Configurações</h1>
        <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>Gerencie o seu perfil, segurança e preferências do SIGEM.</p>
      </div>

      {/* Tab Bar */}
      <div className="flex gap-1 mb-8 p-1 rounded-xl" style={{ background: "var(--bg-card)", border: "1px solid var(--border)", width: "fit-content", flexWrap: "wrap" }}>
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg transition-all"
              style={{
                background: isActive ? "var(--blue-600)" : "transparent",
                color: isActive ? "#fff" : "var(--text-muted)",
                border: "none", cursor: "pointer", fontSize: "13px",
                fontWeight: isActive ? 600 : 400, fontFamily: "Inter",
              }}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div>
        {activeTab === "perfil" && <PerfilTab />}
        {activeTab === "seguranca" && <SegurancaTab />}
        {activeTab === "notificacoes" && <NotificacoesTab />}
        {activeTab === "sistema" && <SistemaTab />}
        {activeTab === "dados" && <DadosTab />}
      </div>

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
