import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { DashboardLayout } from "../components/dashboard-layout";
import { Plus, Bell, Trash2, X } from "lucide-react";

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

export default function ComunicacaoPage() {
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ titulo: "", conteudo: "", tipo: "geral" });
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["comunicados"],
    queryFn: async () => {
      const res = await api.comunicados.$get();
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (body: any) => {
      const res = await api.comunicados.$post({ json: body });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["comunicados"] });
      qc.invalidateQueries({ queryKey: ["dashboard-activity"] });
      setShowModal(false);
      setForm({ titulo: "", conteudo: "", tipo: "geral" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await api.comunicados[":id"].$delete({ param: { id: String(id) } });
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["comunicados"] }),
  });

  const comunicados = data?.comunicados ?? [];

  const tipoColors: Record<string, { bg: string; color: string; label: string }> = {
    geral: { bg: "rgba(59,130,246,0.1)", color: "#93C5FD", label: "Geral" },
    urgente: { bg: "rgba(239,68,68,0.15)", color: "#FCA5A5", label: "Urgente" },
    academico: { bg: "rgba(16,185,129,0.1)", color: "#34D399", label: "Académico" },
    financeiro: { bg: "rgba(249,115,22,0.1)", color: "#FDBA74", label: "Financeiro" },
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try { await createMutation.mutateAsync(form); } finally { setSaving(false); }
  };

  return (
    <DashboardLayout title="Comunicação" subtitle="Comunicados e avisos escolares">
      <div className="animate-fade-in-up">
        <div className="flex items-center justify-between mb-6">
          <div />
          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg"
            style={{ background: "var(--blue-600)", color: "#fff", border: "none", cursor: "pointer", fontFamily: "Poppins", fontSize: "13px", fontWeight: 600 }}>
            <Plus size={15} /> Novo Comunicado
          </button>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-3">{Array(4).fill(0).map((_, i) => <div key={i} className="skeleton h-28 rounded-xl" />)}</div>
        ) : comunicados.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Bell size={48} style={{ color: "var(--text-muted)" }} />
            <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>Nenhum comunicado publicado</p>
            <button onClick={() => setShowModal(true)} className="px-4 py-2 rounded-lg" style={{ background: "var(--blue-600)", color: "#fff", border: "none", cursor: "pointer" }}>
              Criar comunicado
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {comunicados.map((c: any) => {
              const tc = tipoColors[c.tipo] ?? tipoColors.geral;
              return (
                <div key={c.id} className="rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1">
                      <div className="flex-shrink-0 rounded-xl flex items-center justify-center mt-0.5" style={{ width: 36, height: 36, background: tc.bg }}>
                        <Bell size={15} style={{ color: tc.color }} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span style={{ fontFamily: "Poppins", fontSize: "14px", fontWeight: 600, color: "#F1F5F9" }}>{c.titulo}</span>
                          <span className="px-2 py-0.5 rounded-full" style={{ fontSize: "10px", background: tc.bg, color: tc.color, fontWeight: 600 }}>{tc.label}</span>
                        </div>
                        <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: 1.6 }}>{c.conteudo}</p>
                        <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: 8 }}>
                          {new Date(c.createdAt).toLocaleDateString("pt-MZ", { day: "numeric", month: "long", year: "numeric" })}
                        </p>
                      </div>
                    </div>
                    <button onClick={() => { if (confirm("Remover comunicado?")) deleteMutation.mutate(c.id); }}
                      style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", flexShrink: 0 }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Novo Comunicado">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Título *</label>
            <input value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} required placeholder="Ex: Encerramento de aulas" />
          </div>
          <div>
            <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Tipo</label>
            <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
              <option value="geral">Geral</option>
              <option value="urgente">Urgente</option>
              <option value="academico">Académico</option>
              <option value="financeiro">Financeiro</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Conteúdo *</label>
            <textarea value={form.conteudo} onChange={(e) => setForm({ ...form, conteudo: e.target.value })} required placeholder="Escreva o comunicado..."
              style={{ minHeight: "100px", resize: "vertical" }} />
          </div>
          <div className="flex gap-3 mt-2">
            <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-lg"
              style={{ background: "var(--bg-surface)", border: "1px solid var(--border)", color: "var(--text-secondary)", cursor: "pointer", fontSize: "13px" }}>
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-lg"
              style={{ background: saving ? "rgba(29,78,216,0.5)" : "var(--blue-600)", color: "#fff", border: "none", cursor: saving ? "not-allowed" : "pointer", fontFamily: "Poppins", fontSize: "13px", fontWeight: 600 }}>
              {saving ? "A publicar..." : "Publicar"}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
