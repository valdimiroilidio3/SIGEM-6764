import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Plus, Search, Edit2, Trash2, X, Save, User, Clock, CheckCircle, BookMarked, Hash } from "lucide-react";

const token = () => localStorage.getItem("sigem_bearer_token") ?? "";
async function fetchJSON(url: string, opts?: RequestInit) {
  const res = await fetch(url, {
    ...opts,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json", ...(opts?.headers ?? {}) },
  });
  return res.json();
}

const CATEGORIAS = ["Matemática", "Português", "Ciências", "História", "Geografia", "Inglês", "Física", "Química", "Biologia", "Filosofia", "Educação Moral", "Artes", "Tecnologia", "Outros"];
const STATUS_LIVRO = { disponivel: "bg-emerald-500/20 text-emerald-400", emprestado: "bg-amber-500/20 text-amber-400", danificado: "bg-red-500/20 text-red-400" };

function Modal({ open, onClose, title, children }: any) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div className="relative w-full max-w-lg mx-4 rounded-2xl p-6" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.08)" }}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-lg text-white">{title}</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 text-gray-400"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color }: any) {
  return (
    <div className="rounded-xl p-4 flex items-center gap-4" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.06)" }}>
      <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}20` }}>
        <Icon size={22} style={{ color }} />
      </div>
      <div>
        <p className="text-2xl font-bold text-white">{value}</p>
        <p className="text-xs text-gray-400">{label}</p>
      </div>
    </div>
  );
}

const emptyForm = { titulo: "", autor: "", isbn: "", categoria: "", anoPublicacao: "", editora: "", totalExemplares: 1, status: "disponivel", localizacao: "" };

export default function BibliotecaPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"catalogo" | "emprestimos">("catalogo");
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("todos");
  const [filterStatus, setFilterStatus] = useState("todos");
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [form, setForm] = useState<any>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [emprestimoModal, setEmprestimoModal] = useState(false);
  const [empForm, setEmpForm] = useState({ livroId: "", alunoNome: "", dataDevolucao: "" });
  const [empSaving, setEmpSaving] = useState(false);

  const { data: livrosData, isLoading } = useQuery({
    queryKey: ["biblioteca-livros"],
    queryFn: () => fetchJSON("/api/biblioteca/livros"),
    refetchInterval: 30000,
  });
  const { data: empData } = useQuery({
    queryKey: ["biblioteca-emprestimos"],
    queryFn: () => fetchJSON("/api/biblioteca/emprestimos"),
    refetchInterval: 30000,
  });

  const livros: any[] = livrosData?.livros ?? [];
  const emprestimos: any[] = empData?.emprestimos ?? [];

  const filtered = livros.filter(l => {
    const match = l.titulo?.toLowerCase().includes(search.toLowerCase()) || l.autor?.toLowerCase().includes(search.toLowerCase());
    const catMatch = filterCat === "todos" || l.categoria === filterCat;
    const stMatch = filterStatus === "todos" || l.status === filterStatus;
    return match && catMatch && stMatch;
  });

  const stats = {
    total: livros.length,
    disponiveis: livros.filter(l => l.status === "disponivel").length,
    emprestados: livros.filter(l => l.status === "emprestado").length,
    ativos: emprestimos.filter((e: any) => !e.devolvido).length,
  };

  const openCreate = () => { setEditItem(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (l: any) => { setEditItem(l); setForm({ ...l }); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setEditItem(null); setForm(emptyForm); };

  const save = async () => {
    setSaving(true);
    try {
      if (editItem) {
        await fetchJSON(`/api/biblioteca/livros/${editItem.id}`, { method: "PUT", body: JSON.stringify(form) });
      } else {
        await fetchJSON("/api/biblioteca/livros", { method: "POST", body: JSON.stringify(form) });
      }
      qc.invalidateQueries({ queryKey: ["biblioteca-livros"] });
      closeModal();
    } finally { setSaving(false); }
  };

  const registarEmprestimo = async () => {
    setEmpSaving(true);
    try {
      await fetchJSON("/api/biblioteca/emprestimos", { method: "POST", body: JSON.stringify(empForm) });
      qc.invalidateQueries({ queryKey: ["biblioteca-livros", "biblioteca-emprestimos"] });
      setEmprestimoModal(false);
      setEmpForm({ livroId: "", alunoNome: "", dataDevolucao: "" });
    } finally { setEmpSaving(false); }
  };

  const devolverLivro = async (id: number) => {
    await fetchJSON(`/api/biblioteca/emprestimos/${id}/devolver`, { method: "PUT" });
    qc.invalidateQueries({ queryKey: ["biblioteca-livros", "biblioteca-emprestimos"] });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Biblioteca Digital</h1>
          <p className="text-sm text-gray-400 mt-1">Catálogo de livros, empréstimos e recursos educativos</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setEmprestimoModal(true)} className="flex items-center gap-2 px-4 py-2 rounded-xl text-white font-semibold text-sm" style={{ background: "#3B82F6" }}>
            <BookMarked size={16} /> Novo Empréstimo
          </button>
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 rounded-xl text-white font-semibold text-sm" style={{ background: "#F97316" }}>
            <Plus size={16} /> Adicionar Livro
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total de Livros" value={livros.length} icon={BookOpen} color="#3B82F6" />
        <StatCard label="Disponíveis" value={stats.disponiveis} icon={CheckCircle} color="#10B981" />
        <StatCard label="Emprestados" value={stats.emprestados} icon={BookMarked} color="#F59E0B" />
        <StatCard label="Empréstimos Ativos" value={stats.ativos} icon={Clock} color="#8B5CF6" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl w-fit" style={{ background: "#1A1D26" }}>
        {[["catalogo", "Catálogo"], ["emprestimos", "Empréstimos"]].map(([v, l]) => (
          <button key={v} onClick={() => setTab(v as any)}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${tab === v ? "text-white" : "text-gray-400 hover:text-white"}`}
            style={tab === v ? { background: "#F97316" } : {}}>
            {l}
          </button>
        ))}
      </div>

      {tab === "catalogo" && (
        <>
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input className="w-full pl-9 pr-4 py-2 rounded-xl text-sm text-white placeholder-gray-500 outline-none"
                style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.08)" }}
                placeholder="Pesquisar por título ou autor..."
                value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <select className="px-4 py-2 rounded-xl text-sm text-white outline-none"
              style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.08)" }}
              value={filterCat} onChange={e => setFilterCat(e.target.value)}>
              <option value="todos">Todas as categorias</option>
              {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="px-4 py-2 rounded-xl text-sm text-white outline-none"
              style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.08)" }}
              value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="todos">Todos os estados</option>
              <option value="disponivel">Disponível</option>
              <option value="emprestado">Emprestado</option>
              <option value="danificado">Danificado</option>
            </select>
          </div>

          {/* Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="rounded-xl p-4 animate-pulse" style={{ background: "#1A1D26", height: 180 }} />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-gray-500">Nenhum livro encontrado</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map(l => (
                <div key={l.id} className="rounded-xl p-4 hover:border-orange-500/30 transition-all group" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: "#3B82F620" }}>
                      <BookOpen size={20} className="text-blue-400" />
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${(STATUS_LIVRO as any)[l.status] ?? STATUS_LIVRO.disponivel}`}>
                      {l.status === "disponivel" ? "Disponível" : l.status === "emprestado" ? "Emprestado" : "Danificado"}
                    </span>
                  </div>
                  <h3 className="font-semibold text-white text-sm mb-1 line-clamp-2">{l.titulo}</h3>
                  <p className="text-xs text-gray-400 mb-2">{l.autor}</p>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {l.categoria && <span className="px-2 py-0.5 rounded-full text-xs" style={{ background: "#F9731620", color: "#F97316" }}>{l.categoria}</span>}
                    {l.anoPublicacao && <span className="text-xs text-gray-500 flex items-center gap-1"><Hash size={11} />{l.anoPublicacao}</span>}
                    {l.totalExemplares && <span className="text-xs text-gray-500">{l.totalExemplares} exemplar{l.totalExemplares > 1 ? "es" : ""}</span>}
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(l)} className="flex-1 py-1.5 rounded-lg text-xs font-semibold text-orange-400 hover:bg-orange-500/10 transition-colors flex items-center justify-center gap-1">
                      <Edit2 size={12} /> Editar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "emprestimos" && (
        <div className="rounded-2xl overflow-hidden" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.06)" }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                  {["Livro", "Aluno/Utilizador", "Data Empréstimo", "Devolução Prevista", "Estado", "Ações"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {emprestimos.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-12 text-center text-gray-500">Nenhum empréstimo registado</td></tr>
                ) : emprestimos.map((e: any) => (
                  <tr key={e.id} className="hover:bg-white/[0.02] transition-colors" style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                    <td className="px-4 py-3 font-semibold text-white">{e.livroTitulo || "—"}</td>
                    <td className="px-4 py-3 text-gray-300 flex items-center gap-2"><User size={13} className="text-gray-500" />{e.alunoNome || "—"}</td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{e.dataEmprestimo ? new Date(e.dataEmprestimo).toLocaleDateString("pt-MZ") : "—"}</td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{e.dataDevolucao || "—"}</td>
                    <td className="px-4 py-3">
                      {e.devolvido
                        ? <span className="px-2 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400">Devolvido</span>
                        : <span className="px-2 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-400">Em curso</span>
                      }
                    </td>
                    <td className="px-4 py-3">
                      {!e.devolvido && (
                        <button onClick={() => devolverLivro(e.id)} className="px-3 py-1 rounded-lg text-xs font-semibold text-emerald-400 hover:bg-emerald-500/10 transition-colors">
                          Devolver
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Livro Modal */}
      <Modal open={modalOpen} onClose={closeModal} title={editItem ? "Editar Livro" : "Adicionar Livro"}>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="text-xs text-gray-400 block mb-1">Título</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.titulo ?? ""} onChange={e => setForm((p: any) => ({ ...p, titulo: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Autor</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.autor ?? ""} onChange={e => setForm((p: any) => ({ ...p, autor: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Categoria</label>
            <select className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.categoria ?? ""} onChange={e => setForm((p: any) => ({ ...p, categoria: e.target.value }))}>
              <option value="">Selecionar...</option>
              {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">ISBN</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.isbn ?? ""} onChange={e => setForm((p: any) => ({ ...p, isbn: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Ano Publicação</label>
            <input type="number" className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.anoPublicacao ?? ""} onChange={e => setForm((p: any) => ({ ...p, anoPublicacao: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Nº Exemplares</label>
            <input type="number" min={1} className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.totalExemplares ?? 1} onChange={e => setForm((p: any) => ({ ...p, totalExemplares: parseInt(e.target.value) }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Estado</label>
            <select className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.status ?? "disponivel"} onChange={e => setForm((p: any) => ({ ...p, status: e.target.value }))}>
              <option value="disponivel">Disponível</option>
              <option value="emprestado">Emprestado</option>
              <option value="danificado">Danificado</option>
            </select>
          </div>
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={closeModal} className="flex-1 py-2 rounded-xl text-sm text-gray-400 hover:bg-white/10 transition-colors">Cancelar</button>
          <button onClick={save} disabled={saving} className="flex-1 py-2 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: "#F97316" }}>
            <Save size={15} /> {saving ? "A guardar..." : editItem ? "Atualizar" : "Adicionar"}
          </button>
        </div>
      </Modal>

      {/* Emprestimo Modal */}
      <Modal open={emprestimoModal} onClose={() => setEmprestimoModal(false)} title="Registar Empréstimo">
        <div className="space-y-3">
          <div>
            <label className="text-xs text-gray-400 block mb-1">Livro</label>
            <select className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={empForm.livroId} onChange={e => setEmpForm(p => ({ ...p, livroId: e.target.value }))}>
              <option value="">Selecionar livro...</option>
              {livros.filter(l => l.status === "disponivel").map(l => <option key={l.id} value={l.id}>{l.titulo}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Nome do Aluno / Utilizador</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={empForm.alunoNome} onChange={e => setEmpForm(p => ({ ...p, alunoNome: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Data de Devolução Prevista</label>
            <input type="date" className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={empForm.dataDevolucao} onChange={e => setEmpForm(p => ({ ...p, dataDevolucao: e.target.value }))} />
          </div>
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={() => setEmprestimoModal(false)} className="flex-1 py-2 rounded-xl text-sm text-gray-400 hover:bg-white/10 transition-colors">Cancelar</button>
          <button onClick={registarEmprestimo} disabled={empSaving} className="flex-1 py-2 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: "#3B82F6" }}>
            <BookMarked size={15} /> {empSaving ? "A registar..." : "Registar Empréstimo"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
