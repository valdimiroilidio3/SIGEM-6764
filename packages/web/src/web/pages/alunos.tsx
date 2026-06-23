import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { DashboardLayout } from "../components/dashboard-layout";
import { Plus, Search, Trash2, Edit, X, User, ChevronLeft, ChevronRight } from "lucide-react";

const PROVINCIAS = [
  "Maputo Cidade", "Maputo", "Gaza", "Inhambane", "Sofala",
  "Manica", "Tete", "Zambézia", "Nampula", "Cabo Delgado", "Niassa"
];

function Modal({ open, onClose, title, children }: any) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div
        className="w-full rounded-2xl p-6"
        style={{ maxWidth: "520px", background: "var(--bg-card)", border: "1px solid var(--border)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h3 style={{ fontFamily: "Poppins", fontSize: "16px", fontWeight: 600, color: "#F1F5F9" }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Badge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    matriculado: { bg: "rgba(16,185,129,0.1)", color: "#34D399" },
    transferido: { bg: "rgba(251,191,36,0.1)", color: "#FCD34D" },
    desistiu: { bg: "rgba(239,68,68,0.1)", color: "#FCA5A5" },
    concluiu: { bg: "rgba(139,92,246,0.1)", color: "#C4B5FD" },
  };
  const s = map[status] ?? { bg: "rgba(148,163,184,0.1)", color: "#94A3B8" };
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full"
      style={{ fontSize: "11px", background: s.bg, color: s.color, fontWeight: 600 }}
    >
      {status}
    </span>
  );
}

export default function AlunosPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    nome: "", apelido: "", dataNascimento: "", genero: "masculino",
    classe: "", turma: "", turno: "manha", provincia: "Maputo Cidade",
    nomeEncarregado: "", telefoneEncarregado: "", status: "matriculado"
  });
  const [saving, setSaving] = useState(false);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["alunos", page, search],
    queryFn: async () => {
      const res = await api.alunos.$get({ query: { page: String(page), limit: "15", search } });
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (body: any) => {
      const res = await api.alunos.$post({ json: body });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["alunos"] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
      setShowModal(false);
      setForm({ nome: "", apelido: "", dataNascimento: "", genero: "masculino", classe: "", turma: "", turno: "manha", provincia: "Maputo Cidade", nomeEncarregado: "", telefoneEncarregado: "", status: "matriculado" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await api.alunos[":id"].$delete({ param: { id: String(id) } });
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["alunos"] }),
  });

  const alunos = data?.alunos ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / 15);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createMutation.mutateAsync({ ...form, classe: parseInt(form.classe) || null });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Alunos" subtitle={`${total} alunos registados`}>
      <div className="animate-fade-in-up">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }} />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Pesquisar aluno..."
              style={{ paddingLeft: "34px", width: "260px", height: "38px" }}
            />
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold"
            style={{ background: "var(--blue-600)", color: "#fff", border: "none", cursor: "pointer", fontFamily: "Poppins", fontSize: "13px" }}
          >
            <Plus size={15} />
            Novo Aluno
          </button>
        </div>

        {/* Table */}
        <div className="rounded-xl overflow-hidden" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
          {/* Header */}
          <div className="grid px-4 py-3" style={{
            gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 1fr 60px",
            background: "var(--bg-surface)",
            borderBottom: "1px solid var(--border)"
          }}>
            {["Nome", "Classe", "Turma", "Turno", "Província", "Estado", ""].map((h) => (
              <span key={h} style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</span>
            ))}
          </div>

          {isLoading ? (
            <div className="flex flex-col gap-0.5 p-2">
              {Array(8).fill(0).map((_, i) => (
                <div key={i} className="skeleton h-12 w-full" style={{ animationDelay: `${i * 0.05}s` }} />
              ))}
            </div>
          ) : alunos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <User size={40} style={{ color: "var(--text-muted)" }} />
              <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>
                {search ? "Nenhum aluno encontrado" : "Sem alunos registados"}
              </p>
              <button
                onClick={() => setShowModal(true)}
                className="px-4 py-2 rounded-lg text-sm"
                style={{ background: "var(--blue-600)", color: "#fff", border: "none", cursor: "pointer" }}
              >
                Adicionar primeiro aluno
              </button>
            </div>
          ) : (
            alunos.map((aluno: any, i: number) => (
              <div
                key={aluno.id}
                className="grid px-4 py-3 items-center"
                style={{
                  gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 1fr 60px",
                  borderBottom: i < alunos.length - 1 ? "1px solid var(--border-muted)" : "none",
                }}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="flex items-center justify-center rounded-full font-semibold flex-shrink-0"
                    style={{ width: 30, height: 30, background: "var(--blue-glow)", color: "var(--blue-400)", fontSize: "11px" }}
                  >
                    {aluno.nome[0]}{aluno.apelido[0]}
                  </div>
                  <span style={{ fontSize: "13px", color: "#F1F5F9", fontWeight: 500 }}>{aluno.nome} {aluno.apelido}</span>
                </div>
                <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{aluno.classe ? `${aluno.classe}ª` : "—"}</span>
                <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{aluno.turma || "—"}</span>
                <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{aluno.turno || "—"}</span>
                <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{aluno.provincia || "—"}</span>
                <Badge status={aluno.status} />
                <button
                  onClick={() => {
                    if (confirm(`Remover ${aluno.nome}?`)) deleteMutation.mutate(aluno.id);
                  }}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", padding: 4 }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              {(page - 1) * 15 + 1}–{Math.min(page * 15, total)} de {total} alunos
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="flex items-center justify-center rounded-lg"
                style={{ width: 32, height: 32, background: "var(--bg-card)", border: "1px solid var(--border)", cursor: page === 1 ? "not-allowed" : "pointer", opacity: page === 1 ? 0.4 : 1, color: "var(--text-secondary)" }}
              >
                <ChevronLeft size={14} />
              </button>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="flex items-center justify-center rounded-lg"
                style={{ width: 32, height: 32, background: "var(--bg-card)", border: "1px solid var(--border)", cursor: page === totalPages ? "not-allowed" : "pointer", opacity: page === totalPages ? 0.4 : 1, color: "var(--text-secondary)" }}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create Modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title="Novo Aluno">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Nome *</label>
              <input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} required placeholder="Nome" />
            </div>
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Apelido *</label>
              <input value={form.apelido} onChange={(e) => setForm({ ...form, apelido: e.target.value })} required placeholder="Apelido" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Data Nasc.</label>
              <input type="date" value={form.dataNascimento} onChange={(e) => setForm({ ...form, dataNascimento: e.target.value })} />
            </div>
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Género</label>
              <select value={form.genero} onChange={(e) => setForm({ ...form, genero: e.target.value })}>
                <option value="masculino">Masculino</option>
                <option value="feminino">Feminino</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Classe</label>
              <input type="number" value={form.classe} onChange={(e) => setForm({ ...form, classe: e.target.value })} min={1} max={12} placeholder="Ex: 8" />
            </div>
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Turma</label>
              <input value={form.turma} onChange={(e) => setForm({ ...form, turma: e.target.value })} placeholder="Ex: A" />
            </div>
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Turno</label>
              <select value={form.turno} onChange={(e) => setForm({ ...form, turno: e.target.value })}>
                <option value="manha">Manhã</option>
                <option value="tarde">Tarde</option>
                <option value="nocturno">Nocturno</option>
              </select>
            </div>
          </div>
          <div>
            <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Província</label>
            <select value={form.provincia} onChange={(e) => setForm({ ...form, provincia: e.target.value })}>
              {PROVINCIAS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Encarregado</label>
              <input value={form.nomeEncarregado} onChange={(e) => setForm({ ...form, nomeEncarregado: e.target.value })} placeholder="Nome" />
            </div>
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>Telefone</label>
              <input value={form.telefoneEncarregado} onChange={(e) => setForm({ ...form, telefoneEncarregado: e.target.value })} placeholder="+258 8X XXX XXXX" />
            </div>
          </div>
          <div className="flex gap-3 mt-2">
            <button type="button" onClick={() => setShowModal(false)}
              className="flex-1 py-2.5 rounded-lg"
              style={{ background: "var(--bg-surface)", border: "1px solid var(--border)", color: "var(--text-secondary)", cursor: "pointer", fontSize: "13px" }}>
              Cancelar
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 py-2.5 rounded-lg font-semibold"
              style={{ background: saving ? "rgba(29,78,216,0.5)" : "var(--blue-600)", color: "#fff", border: "none", cursor: saving ? "not-allowed" : "pointer", fontFamily: "Poppins", fontSize: "13px" }}>
              {saving ? "A guardar..." : "Guardar Aluno"}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
