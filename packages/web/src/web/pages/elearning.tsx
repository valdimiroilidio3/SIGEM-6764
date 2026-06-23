import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Play, Plus, Search, X, Save, Award, Users, Clock, Star, Video, FileText, ChevronRight } from "lucide-react";

const token = () => localStorage.getItem("sigem_bearer_token") ?? "";
async function fetchJSON(url: string, opts?: RequestInit) {
  const res = await fetch(url, {
    ...opts,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json", ...(opts?.headers ?? {}) },
  });
  return res.json();
}

const DISCIPLINAS = ["Matemática", "Português", "Ciências Naturais", "História", "Geografia", "Inglês", "Física", "Química", "Biologia", "Filosofia", "Educação Moral e Cívica"];
const NIVEIS = ["1ª Classe", "2ª Classe", "3ª Classe", "4ª Classe", "5ª Classe", "6ª Classe", "7ª Classe", "8ª Classe", "9ª Classe", "10ª Classe", "11ª Classe", "12ª Classe"];

const typeIcon: Record<string, any> = { video: Video, documento: FileText, quiz: Star, aula: BookOpen };
const typeColor: Record<string, string> = { video: "#EF4444", documento: "#3B82F6", quiz: "#F59E0B", aula: "#10B981" };

function Modal({ open, onClose, title, children }: any) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div className="relative w-full max-w-lg mx-4 rounded-2xl p-6 max-h-[90vh] overflow-y-auto" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.08)" }}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-lg text-white">{title}</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 text-gray-400"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

const emptyCurso = { titulo: "", disciplina: "", nivel: "", descricao: "", duracao: "", totalAulas: 1, tipo: "aula", professorNome: "", linkConteudo: "", status: "ativo" };

export default function ElearningPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"cursos" | "conteudos">("cursos");
  const [search, setSearch] = useState("");
  const [filterDisc, setFilterDisc] = useState("todos");
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [form, setForm] = useState<any>(emptyCurso);
  const [saving, setSaving] = useState(false);

  const { data: cursosData, isLoading } = useQuery({
    queryKey: ["elearning-cursos"],
    queryFn: () => fetchJSON("/api/elearning/cursos"),
    refetchInterval: 30000,
  });

  const cursos: any[] = cursosData?.cursos ?? [];
  const filtered = cursos.filter(c => {
    const m = c.titulo?.toLowerCase().includes(search.toLowerCase()) || c.professorNome?.toLowerCase().includes(search.toLowerCase());
    const dm = filterDisc === "todos" || c.disciplina === filterDisc;
    return m && dm;
  });

  const stats = {
    total: cursos.length,
    ativos: cursos.filter(c => c.status === "ativo").length,
    totalAulas: cursos.reduce((a, c) => a + (c.totalAulas || 0), 0),
    alunosInscritos: cursos.reduce((a, c) => a + (c.alunosInscritos || 0), 0),
  };

  const openCreate = () => { setEditItem(null); setForm(emptyCurso); setModalOpen(true); };
  const openEdit = (c: any) => { setEditItem(c); setForm({ ...c }); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setEditItem(null); setForm(emptyCurso); };

  const save = async () => {
    setSaving(true);
    try {
      if (editItem) await fetchJSON(`/api/elearning/cursos/${editItem.id}`, { method: "PUT", body: JSON.stringify(form) });
      else await fetchJSON("/api/elearning/cursos", { method: "POST", body: JSON.stringify(form) });
      qc.invalidateQueries({ queryKey: ["elearning-cursos"] });
      closeModal();
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">E-Learning / LMS</h1>
          <p className="text-sm text-gray-400 mt-1">Cursos online, aulas virtuais e conteúdos educativos</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 rounded-xl text-white font-semibold text-sm" style={{ background: "#F97316" }}>
          <Plus size={16} /> Novo Curso
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total de Cursos", value: stats.total, icon: BookOpen, color: "#3B82F6" },
          { label: "Cursos Ativos", value: stats.ativos, icon: Play, color: "#10B981" },
          { label: "Total de Aulas", value: stats.totalAulas, icon: Video, color: "#F59E0B" },
          { label: "Alunos Inscritos", value: stats.alunosInscritos, icon: Users, color: "#8B5CF6" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rounded-xl p-4 flex items-center gap-4" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}20` }}>
              <Icon size={22} style={{ color }} />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{value}</p>
              <p className="text-xs text-gray-400">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="w-full pl-9 pr-4 py-2 rounded-xl text-sm text-white placeholder-gray-500 outline-none"
            style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.08)" }}
            placeholder="Pesquisar curso ou professor..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="px-4 py-2 rounded-xl text-sm text-white outline-none"
          style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.08)" }}
          value={filterDisc} onChange={e => setFilterDisc(e.target.value)}>
          <option value="todos">Todas as disciplinas</option>
          {DISCIPLINAS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      {/* Cursos Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="rounded-xl animate-pulse" style={{ background: "#1A1D26", height: 220 }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl p-16 text-center" style={{ background: "#1A1D26", border: "1px dashed rgba(255,255,255,0.08)" }}>
          <BookOpen size={48} className="mx-auto mb-4 text-gray-600" />
          <p className="text-gray-400 font-semibold mb-2">Nenhum curso encontrado</p>
          <p className="text-gray-600 text-sm">Cria o primeiro curso clicando em "Novo Curso"</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(c => {
            const Icon = typeIcon[c.tipo] ?? BookOpen;
            const color = typeColor[c.tipo] ?? "#10B981";
            return (
              <div key={c.id} className="rounded-xl overflow-hidden hover:border-orange-500/30 transition-all group" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.06)" }}>
                {/* Card header */}
                <div className="p-5 flex items-start justify-between" style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}20` }}>
                    <Icon size={22} style={{ color }} />
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${c.status === "ativo" ? "bg-emerald-500/20 text-emerald-400" : "bg-gray-500/20 text-gray-400"}`}>
                    {c.status === "ativo" ? "Ativo" : "Inativo"}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="font-bold text-white mb-1 line-clamp-2">{c.titulo}</h3>
                  <p className="text-xs text-orange-400 mb-2">{c.disciplina} {c.nivel && `• ${c.nivel}`}</p>
                  {c.descricao && <p className="text-xs text-gray-400 mb-3 line-clamp-2">{c.descricao}</p>}
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    {c.totalAulas && <span className="flex items-center gap-1"><Video size={11} />{c.totalAulas} aulas</span>}
                    {c.duracao && <span className="flex items-center gap-1"><Clock size={11} />{c.duracao}</span>}
                    {c.alunosInscritos && <span className="flex items-center gap-1"><Users size={11} />{c.alunosInscritos}</span>}
                  </div>
                  {c.professorNome && <p className="text-xs text-gray-500 mt-2">Prof. {c.professorNome}</p>}
                </div>
                <div className="px-5 pb-4 flex gap-2">
                  <button onClick={() => openEdit(c)} className="flex-1 py-1.5 rounded-lg text-xs font-semibold text-orange-400 hover:bg-orange-500/10 transition-colors flex items-center justify-center gap-1">
                    Editar
                  </button>
                  {c.linkConteudo && (
                    <a href={c.linkConteudo} target="_blank" rel="noopener noreferrer" className="flex-1 py-1.5 rounded-lg text-xs font-semibold text-blue-400 hover:bg-blue-500/10 transition-colors flex items-center justify-center gap-1">
                      <Play size={11} /> Ver Conteúdo
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal open={modalOpen} onClose={closeModal} title={editItem ? "Editar Curso" : "Novo Curso"}>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="text-xs text-gray-400 block mb-1">Título do Curso</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.titulo ?? ""} onChange={e => setForm((p: any) => ({ ...p, titulo: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Disciplina</label>
            <select className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.disciplina ?? ""} onChange={e => setForm((p: any) => ({ ...p, disciplina: e.target.value }))}>
              <option value="">Selecionar...</option>
              {DISCIPLINAS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Nível / Classe</label>
            <select className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.nivel ?? ""} onChange={e => setForm((p: any) => ({ ...p, nivel: e.target.value }))}>
              <option value="">Selecionar...</option>
              {NIVEIS.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Tipo de Conteúdo</label>
            <select className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.tipo ?? "aula"} onChange={e => setForm((p: any) => ({ ...p, tipo: e.target.value }))}>
              <option value="aula">Aula</option>
              <option value="video">Vídeo</option>
              <option value="documento">Documento</option>
              <option value="quiz">Quiz</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Nº de Aulas</label>
            <input type="number" min={1} className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.totalAulas ?? 1} onChange={e => setForm((p: any) => ({ ...p, totalAulas: parseInt(e.target.value) }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Duração Estimada</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              placeholder="Ex: 2h 30min"
              value={form.duracao ?? ""} onChange={e => setForm((p: any) => ({ ...p, duracao: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Professor</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.professorNome ?? ""} onChange={e => setForm((p: any) => ({ ...p, professorNome: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Estado</label>
            <select className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.status ?? "ativo"} onChange={e => setForm((p: any) => ({ ...p, status: e.target.value }))}>
              <option value="ativo">Ativo</option>
              <option value="rascunho">Rascunho</option>
              <option value="inativo">Inativo</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="text-xs text-gray-400 block mb-1">Link do Conteúdo (URL)</label>
            <input type="url" className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              placeholder="https://..."
              value={form.linkConteudo ?? ""} onChange={e => setForm((p: any) => ({ ...p, linkConteudo: e.target.value }))} />
          </div>
          <div className="col-span-2">
            <label className="text-xs text-gray-400 block mb-1">Descrição</label>
            <textarea rows={3} className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none resize-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.descricao ?? ""} onChange={e => setForm((p: any) => ({ ...p, descricao: e.target.value }))} />
          </div>
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={closeModal} className="flex-1 py-2 rounded-xl text-sm text-gray-400 hover:bg-white/10 transition-colors">Cancelar</button>
          <button onClick={save} disabled={saving} className="flex-1 py-2 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: "#F97316" }}>
            <Save size={15} /> {saving ? "A guardar..." : editItem ? "Atualizar" : "Criar Curso"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
