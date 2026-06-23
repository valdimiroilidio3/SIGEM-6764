import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { DashboardLayout } from "../components/dashboard-layout";
import { Plus, Search, Trash2, Building2, X } from "lucide-react";

const PROVINCIAS = ["Maputo Cidade", "Maputo", "Gaza", "Inhambane", "Sofala", "Manica", "Tete", "Zambézia", "Nampula", "Cabo Delgado", "Niassa"];

function Modal({ open, onClose, title, children }: any) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }} onClick={onClose}>
      <div className="w-full rounded-2xl p-6" style={{ maxWidth: "500px", background: "var(--bg-card)", border: "1px solid var(--border)" }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 style={{ fontFamily: "Poppins", fontSize: "16px", fontWeight: 600, color: "#F1F5F9" }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function EscolasPage() {
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ nome: "", codigo: "", provincia: "Maputo Cidade", distrito: "", tipo: "secundaria", diretor: "", telefone: "", email: "" });
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["escolas", search],
    queryFn: async () => {
      const res = await api.escolas.$get({ query: { search, page: "1", limit: "20" } });
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (body: any) => {
      const res = await api.escolas.$post({ json: body });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["escolas"] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
      setShowModal(false);
      setForm({ nome: "", codigo: "", provincia: "Maputo Cidade", distrito: "", tipo: "secundaria", diretor: "", telefone: "", email: "" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await api.escolas[":id"].$delete({ param: { id: String(id) } });
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["escolas"] }),
  });

  const escolas = data?.escolas ?? [];
  const total = data?.total ?? 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try { await createMutation.mutateAsync(form); } finally { setSaving(false); }
  };

  const tipoColors: Record<string, { bg: string; color: string }> = {
    primaria: { bg: "rgba(16,185,129,0.1)", color: "#34D399" },
    secundaria: { bg: "rgba(59,130,246,0.1)", color: "#93C5FD" },
    tecnica: { bg: "rgba(249,115,22,0.1)", color: "#FDBA74" },
    superior: { bg: "rgba(139,92,246,0.1)", color: "#C4B5FD" },
  };

  return (
    <DashboardLayout title="Escolas" subtitle={`${total} escolas no sistema`}>
      <div className="animate-fade-in-up">
        <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Pesquisar escola..." style={{ paddingLeft: "34px", width: "260px", height: "38px" }} />
          </div>
          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg"
            style={{ background: "var(--blue-600)", color: "#fff", border: "none", cursor: "pointer", fontFamily: "Poppins", fontSize: "13px", fontWeight: 600 }}>
            <Plus size={15} /> Nova Escola
          </button>
        </div>

        {/* Cards grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array(6).fill(0).map((_, i) => <div key={i} className="skeleton h-40 rounded-xl" />)}
          </div>
        ) : escolas.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Building2 size={48} style={{ color: "var(--text-muted)" }} />
            <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>Nenhuma escola registada</p>
            <button onClick={() => setShowModal(true)} className="px-4 py-2 rounded-lg" style={{ background: "var(--blue-600)", color: "#fff", border: "none", cursor: "pointer" }}>
              Adicionar escola
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {escolas.map((escola: any) => {
              const tc = tipoColors[escola.tipo] ?? { bg: "rgba(148,163,184,0.1)", color: "#94A3B8" };
              return (
                <div key={escola.id} className="rounded-xl p-5 flex flex-col gap-3 transition-all"
                  style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center rounded-xl" style={{ width: 40, height: 40, background: "rgba(29,78,216,0.1)" }}>
                        <Building2 size={18} style={{ color: "var(--blue-400)" }} />
                      </div>
                      <div>
                        <p style={{ fontFamily: "Poppins", fontSize: "14px", fontWeight: 600, color: "#F1F5F9" }}>{escola.nome}</p>
                        <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>{escola.codigo}</p>
                      </div>
                    </div>
                    <button onClick={() => { if (confirm(`Remover ${escola.nome}?`)) deleteMutation.mutate(escola.id); }}
                      style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-full text-xs" style={{ background: tc.bg, color: tc.color, fontWeight: 600 }}>{escola.tipo}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs" style={{ background: "rgba(148,163,184,0.08)", color: "var(--text-secondary)", fontWeight: 500 }}>
                      {escola.provincia}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2" style={{ borderTop: "1px solid var(--border-muted)" }}>
                    <div>
                      <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>Alunos</p>
                      <p style={{ fontFamily: "Poppins", fontSize: "16px", fontWeight: 700, color: "#F1F5F9" }}>{escola.totalAlunos ?? 0}</p>
                    </div>
                    <div>
                      <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>Professores</p>
                      <p style={{ fontFamily: "Poppins", fontSize: "16px", fontWeight: 700, color: "#F1F5F9" }}>{escola.totalProfessores ?? 0}</p>
                    </div>
                  </div>
                  {escola.diretor && (
                    <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>Dir. {escola.diretor}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Nova Escola">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Nome da Escola *</label>
            <input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} required placeholder="Ex: Escola Secundária Josina Machel" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Código *</label>
              <input value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} required placeholder="Ex: ESC-MPT-001" />
            </div>
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Tipo</label>
              <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
                <option value="primaria">Primária</option>
                <option value="secundaria">Secundária</option>
                <option value="tecnica">Técnica</option>
                <option value="superior">Superior</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Província *</label>
              <select value={form.provincia} onChange={(e) => setForm({ ...form, provincia: e.target.value })}>
                {PROVINCIAS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Distrito *</label>
              <input value={form.distrito} onChange={(e) => setForm({ ...form, distrito: e.target.value })} required placeholder="Distrito" />
            </div>
          </div>
          <div>
            <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Director/a</label>
            <input value={form.diretor} onChange={(e) => setForm({ ...form, diretor: e.target.value })} placeholder="Nome do director" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Telefone</label>
              <input value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} placeholder="+258 2X XXX XXX" />
            </div>
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="escola@mined.gov.mz" />
            </div>
          </div>
          <div className="flex gap-3 mt-2">
            <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-lg"
              style={{ background: "var(--bg-surface)", border: "1px solid var(--border)", color: "var(--text-secondary)", cursor: "pointer", fontSize: "13px" }}>
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-lg"
              style={{ background: saving ? "rgba(29,78,216,0.5)" : "var(--blue-600)", color: "#fff", border: "none", cursor: saving ? "not-allowed" : "pointer", fontFamily: "Poppins", fontSize: "13px", fontWeight: 600 }}>
              {saving ? "A guardar..." : "Guardar Escola"}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
