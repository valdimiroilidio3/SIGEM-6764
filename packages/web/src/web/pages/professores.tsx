import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { DashboardLayout } from "../components/dashboard-layout";
import { Plus, Search, Trash2, GraduationCap, ChevronLeft, ChevronRight, X } from "lucide-react";

function Badge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    ativo: { bg: "rgba(16,185,129,0.1)", color: "#34D399" },
    inativo: { bg: "rgba(239,68,68,0.1)", color: "#FCA5A5" },
    licenca: { bg: "rgba(251,191,36,0.1)", color: "#FCD34D" },
  };
  const s = map[status] ?? { bg: "rgba(148,163,184,0.1)", color: "#94A3B8" };
  return (
    <span className="inline-flex px-2 py-0.5 rounded-full" style={{ fontSize: "11px", background: s.bg, color: s.color, fontWeight: 600 }}>
      {status}
    </span>
  );
}

function Modal({ open, onClose, title, children }: any) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }} onClick={onClose}>
      <div className="w-full rounded-2xl p-6" style={{ maxWidth: "480px", background: "var(--bg-card)", border: "1px solid var(--border)" }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 style={{ fontFamily: "Poppins", fontSize: "16px", fontWeight: 600, color: "#F1F5F9" }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function ProfessoresPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ nome: "", apelido: "", email: "", telefone: "", especialidade: "", formacao: "", status: "ativo" });
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["professores", page, search],
    queryFn: async () => {
      const res = await api.professores.$get({ query: { page: String(page), limit: "15", search } });
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (body: any) => {
      const res = await api.professores.$post({ json: body });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["professores"] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
      setShowModal(false);
      setForm({ nome: "", apelido: "", email: "", telefone: "", especialidade: "", formacao: "", status: "ativo" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await api.professores[":id"].$delete({ param: { id: String(id) } });
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["professores"] }),
  });

  const profs = data?.professores ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / 15);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try { await createMutation.mutateAsync(form); } finally { setSaving(false); }
  };

  return (
    <DashboardLayout title="Professores" subtitle={`${total} professores registados`}>
      <div className="animate-fade-in-up">
        <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }} />
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Pesquisar professor..." style={{ paddingLeft: "34px", width: "260px", height: "38px" }} />
          </div>
          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg"
            style={{ background: "var(--blue-600)", color: "#fff", border: "none", cursor: "pointer", fontFamily: "Poppins", fontSize: "13px", fontWeight: 600 }}>
            <Plus size={15} /> Novo Professor
          </button>
        </div>

        <div className="rounded-xl overflow-hidden" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
          <div className="grid px-4 py-3" style={{ gridTemplateColumns: "2fr 1.5fr 1.5fr 1fr 1fr 50px", background: "var(--bg-surface)", borderBottom: "1px solid var(--border)" }}>
            {["Professor", "Email", "Especialidade", "Formação", "Estado", ""].map((h) => (
              <span key={h} style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</span>
            ))}
          </div>
          {isLoading ? (
            <div className="flex flex-col gap-0.5 p-2">{Array(6).fill(0).map((_, i) => <div key={i} className="skeleton h-12 w-full" />)}</div>
          ) : profs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <GraduationCap size={40} style={{ color: "var(--text-muted)" }} />
              <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>Sem professores registados</p>
              <button onClick={() => setShowModal(true)} className="px-4 py-2 rounded-lg text-sm" style={{ background: "var(--blue-600)", color: "#fff", border: "none", cursor: "pointer" }}>
                Adicionar professor
              </button>
            </div>
          ) : profs.map((prof: any, i: number) => (
            <div key={prof.id} className="grid px-4 py-3 items-center" style={{ gridTemplateColumns: "2fr 1.5fr 1.5fr 1fr 1fr 50px", borderBottom: i < profs.length - 1 ? "1px solid var(--border-muted)" : "none" }}>
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center rounded-full" style={{ width: 30, height: 30, background: "rgba(139,92,246,0.1)", color: "#A78BFA", fontSize: "11px", fontWeight: 600 }}>
                  {prof.nome[0]}{prof.apelido?.[0] ?? ""}
                </div>
                <span style={{ fontSize: "13px", color: "#F1F5F9", fontWeight: 500 }}>{prof.nome} {prof.apelido}</span>
              </div>
              <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{prof.email || "—"}</span>
              <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{prof.especialidade || "—"}</span>
              <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{prof.formacao || "—"}</span>
              <Badge status={prof.status} />
              <button onClick={() => { if (confirm(`Remover ${prof.nome}?`)) deleteMutation.mutate(prof.id); }}
                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", padding: 4 }}>
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>{(page - 1) * 15 + 1}–{Math.min(page * 15, total)} de {total}</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1}
                className="flex items-center justify-center rounded-lg"
                style={{ width: 32, height: 32, background: "var(--bg-card)", border: "1px solid var(--border)", cursor: page === 1 ? "not-allowed" : "pointer", opacity: page === 1 ? 0.4 : 1, color: "var(--text-secondary)" }}>
                <ChevronLeft size={14} />
              </button>
              <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page === totalPages}
                className="flex items-center justify-center rounded-lg"
                style={{ width: 32, height: 32, background: "var(--bg-card)", border: "1px solid var(--border)", cursor: page === totalPages ? "not-allowed" : "pointer", opacity: page === totalPages ? 0.4 : 1, color: "var(--text-secondary)" }}>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Novo Professor">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Nome *</label>
              <input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} required placeholder="Nome" />
            </div>
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Apelido</label>
              <input value={form.apelido} onChange={(e) => setForm({ ...form, apelido: e.target.value })} placeholder="Apelido" />
            </div>
          </div>
          <div>
            <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@escola.mz" />
          </div>
          <div>
            <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Telefone</label>
            <input value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} placeholder="+258 8X XXX XXXX" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Especialidade</label>
              <input value={form.especialidade} onChange={(e) => setForm({ ...form, especialidade: e.target.value })} placeholder="Ex: Matemática" />
            </div>
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Formação</label>
              <input value={form.formacao} onChange={(e) => setForm({ ...form, formacao: e.target.value })} placeholder="Ex: Licenciatura" />
            </div>
          </div>
          <div className="flex gap-3 mt-2">
            <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-lg"
              style={{ background: "var(--bg-surface)", border: "1px solid var(--border)", color: "var(--text-secondary)", cursor: "pointer", fontSize: "13px" }}>
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-lg"
              style={{ background: saving ? "rgba(29,78,216,0.5)" : "var(--blue-600)", color: "#fff", border: "none", cursor: saving ? "not-allowed" : "pointer", fontFamily: "Poppins", fontSize: "13px", fontWeight: 600 }}>
              {saving ? "A guardar..." : "Guardar"}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
