import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { DashboardLayout } from "../components/dashboard-layout";
import { Plus, Trash2, School, X } from "lucide-react";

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

export default function TurmasPage() {
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ nome: "", classe: "", turno: "manha", sala: "", anoLetivo: "2025" });
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["turmas"],
    queryFn: async () => {
      const res = await api.turmas.$get();
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (body: any) => {
      const res = await api.turmas.$post({ json: body });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["turmas"] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
      setShowModal(false);
      setForm({ nome: "", classe: "", turno: "manha", sala: "", anoLetivo: "2025" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await api.turmas[":id"].$delete({ param: { id: String(id) } });
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["turmas"] }),
  });

  const turmas = data?.turmas ?? [];
  const total = data?.total ?? 0;

  const turnoColors: Record<string, string> = { manha: "#60A5FA", tarde: "#FDBA74", nocturno: "#C4B5FD" };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try { await createMutation.mutateAsync({ ...form, classe: parseInt(form.classe) }); } finally { setSaving(false); }
  };

  return (
    <DashboardLayout title="Turmas" subtitle={`${total} turmas registadas`}>
      <div className="animate-fade-in-up">
        <div className="flex items-center justify-between mb-6">
          <div />
          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg"
            style={{ background: "var(--blue-600)", color: "#fff", border: "none", cursor: "pointer", fontFamily: "Poppins", fontSize: "13px", fontWeight: 600 }}>
            <Plus size={15} /> Nova Turma
          </button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array(8).fill(0).map((_, i) => <div key={i} className="skeleton h-32 rounded-xl" />)}
          </div>
        ) : turmas.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <School size={48} style={{ color: "var(--text-muted)" }} />
            <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>Nenhuma turma criada</p>
            <button onClick={() => setShowModal(true)} className="px-4 py-2 rounded-lg" style={{ background: "var(--blue-600)", color: "#fff", border: "none", cursor: "pointer" }}>
              Criar turma
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {turmas.map((turma: any) => (
              <div key={turma.id} className="rounded-xl p-5 relative" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
                <button onClick={() => { if (confirm(`Remover turma ${turma.nome}?`)) deleteMutation.mutate(turma.id); }}
                  className="absolute top-3 right-3" style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                  <Trash2 size={13} />
                </button>
                <div className="flex items-center justify-center rounded-xl mb-3" style={{ width: 44, height: 44, background: "rgba(29,78,216,0.1)" }}>
                  <School size={20} style={{ color: "var(--blue-400)" }} />
                </div>
                <p style={{ fontFamily: "Poppins", fontSize: "18px", fontWeight: 700, color: "#F1F5F9", marginBottom: 2 }}>{turma.nome}</p>
                <p style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: 8 }}>{turma.classe}ª Classe · {turma.anoLetivo}</p>
                <div className="flex flex-wrap gap-1.5">
                  <span className="px-2 py-0.5 rounded-full text-xs" style={{ background: `rgba(${turna_rgb(turma.turno)},0.1)`, color: turnoColors[turma.turno] ?? "#94A3B8", fontWeight: 600 }}>
                    {turma.turno}
                  </span>
                  {turma.sala && (
                    <span className="px-2 py-0.5 rounded-full text-xs" style={{ background: "rgba(148,163,184,0.08)", color: "var(--text-secondary)" }}>
                      Sala {turma.sala}
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-full text-xs" style={{ background: "rgba(148,163,184,0.08)", color: "var(--text-secondary)" }}>
                    {turma.totalAlunos} alunos
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Nova Turma">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Nome da Turma *</label>
              <input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} required placeholder="Ex: 8A" />
            </div>
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Classe *</label>
              <input type="number" value={form.classe} onChange={(e) => setForm({ ...form, classe: e.target.value })} required min={1} max={12} placeholder="Ex: 8" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Turno</label>
              <select value={form.turno} onChange={(e) => setForm({ ...form, turno: e.target.value })}>
                <option value="manha">Manhã</option>
                <option value="tarde">Tarde</option>
                <option value="nocturno">Nocturno</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Sala</label>
              <input value={form.sala} onChange={(e) => setForm({ ...form, sala: e.target.value })} placeholder="Ex: 12" />
            </div>
          </div>
          <div>
            <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Ano Lectivo *</label>
            <input value={form.anoLetivo} onChange={(e) => setForm({ ...form, anoLetivo: e.target.value })} required placeholder="2025" />
          </div>
          <div className="flex gap-3 mt-2">
            <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-lg"
              style={{ background: "var(--bg-surface)", border: "1px solid var(--border)", color: "var(--text-secondary)", cursor: "pointer", fontSize: "13px" }}>
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-lg"
              style={{ background: saving ? "rgba(29,78,216,0.5)" : "var(--blue-600)", color: "#fff", border: "none", cursor: saving ? "not-allowed" : "pointer", fontFamily: "Poppins", fontSize: "13px", fontWeight: 600 }}>
              {saving ? "A criar..." : "Criar Turma"}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}

function turna_rgb(turno: string) {
  if (turno === "manha") return "96,165,250";
  if (turno === "tarde") return "253,186,116";
  return "196,181,253";
}
