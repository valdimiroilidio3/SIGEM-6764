import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Users, Plus, Search, Edit2, Trash2, UserCheck, UserX, Clock,
  Phone, Mail, Briefcase, GraduationCap, Calendar, X, Save, Award
} from "lucide-react";

const token = () => localStorage.getItem("sigem_bearer_token") ?? "";
async function fetchJSON(url: string, opts?: RequestInit) {
  const res = await fetch(url, {
    ...opts,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json", ...(opts?.headers ?? {}) },
  });
  return res.json();
}

const CARGOS = ["Director", "Sub-Director", "Professor", "Secretário", "Técnico Administrativo", "Auxiliar de Serviços", "Guarda", "Bibliotecário", "Informático", "Psicólogo Escolar"];
const DEPTS = ["Direcção", "Académico", "Financeiro", "Secretaria", "TI", "Serviços Gerais", "Biblioteca", "Apoio Psicossocial"];

const statusColor: Record<string, string> = {
  ativo: "bg-emerald-500/20 text-emerald-400",
  inativo: "bg-red-500/20 text-red-400",
  licenca: "bg-amber-500/20 text-amber-400",
};

const statusLabel: Record<string, string> = {
  ativo: "Ativo",
  inativo: "Inativo",
  licenca: "De Licença",
};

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

const emptyForm = { nome: "", apelido: "", cargo: "", departamento: "", email: "", telefone: "", dataAdmissao: "", salario: "", status: "ativo", formacao: "", especializacao: "" };

export default function RHPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("todos");
  const [filterDept, setFilterDept] = useState("todos");
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [form, setForm] = useState<any>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["rh-funcionarios"],
    queryFn: () => fetchJSON("/api/rh/funcionarios"),
    refetchInterval: 30000,
  });

  const funcionarios: any[] = data?.funcionarios ?? [];

  const filtered = funcionarios.filter(f => {
    const nameMatch = `${f.nome} ${f.apelido}`.toLowerCase().includes(search.toLowerCase())
      || f.cargo?.toLowerCase().includes(search.toLowerCase())
      || f.departamento?.toLowerCase().includes(search.toLowerCase());
    const statusMatch = filterStatus === "todos" || f.status === filterStatus;
    const deptMatch = filterDept === "todos" || f.departamento === filterDept;
    return nameMatch && statusMatch && deptMatch;
  });

  const stats = {
    total: funcionarios.length,
    ativos: funcionarios.filter(f => f.status === "ativo").length,
    licenca: funcionarios.filter(f => f.status === "licenca").length,
    inativos: funcionarios.filter(f => f.status === "inativo").length,
  };

  const openCreate = () => { setEditItem(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (f: any) => { setEditItem(f); setForm({ ...f }); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setEditItem(null); setForm(emptyForm); };

  const save = async () => {
    setSaving(true);
    try {
      if (editItem) {
        await fetchJSON(`/api/rh/funcionarios/${editItem.id}`, { method: "PUT", body: JSON.stringify(form) });
      } else {
        await fetchJSON("/api/rh/funcionarios", { method: "POST", body: JSON.stringify(form) });
      }
      qc.invalidateQueries({ queryKey: ["rh-funcionarios"] });
      closeModal();
    } finally { setSaving(false); }
  };

  const deleteFn = async (id: number) => {
    await fetchJSON(`/api/rh/funcionarios/${id}`, { method: "DELETE" });
    qc.invalidateQueries({ queryKey: ["rh-funcionarios"] });
    setDeleteConfirm(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Recursos Humanos</h1>
          <p className="text-sm text-gray-400 mt-1">Gestão de funcionários, contratos e pessoal escolar</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 rounded-xl text-white font-semibold text-sm" style={{ background: "#F97316" }}>
          <Plus size={16} /> Novo Funcionário
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Funcionários" value={stats.total} icon={Users} color="#3B82F6" />
        <StatCard label="Ativos" value={stats.ativos} icon={UserCheck} color="#10B981" />
        <StatCard label="De Licença" value={stats.licenca} icon={Clock} color="#F59E0B" />
        <StatCard label="Inativos" value={stats.inativos} icon={UserX} color="#EF4444" />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="w-full pl-9 pr-4 py-2 rounded-xl text-sm text-white placeholder-gray-500 outline-none"
            style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.08)" }}
            placeholder="Pesquisar funcionário, cargo, departamento..."
            value={search} onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          className="px-4 py-2 rounded-xl text-sm text-white outline-none"
          style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.08)" }}
          value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
        >
          <option value="todos">Todos os estados</option>
          <option value="ativo">Ativo</option>
          <option value="licenca">De Licença</option>
          <option value="inativo">Inativo</option>
        </select>
        <select
          className="px-4 py-2 rounded-xl text-sm text-white outline-none"
          style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.08)" }}
          value={filterDept} onChange={e => setFilterDept(e.target.value)}
        >
          <option value="todos">Todos os departamentos</option>
          {DEPTS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl overflow-hidden" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.06)" }}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                {["Funcionário", "Cargo", "Departamento", "Contacto", "Admissão", "Salário", "Estado", "Ações"].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                [...Array(6)].map((_, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                    {[...Array(8)].map((__, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 rounded animate-pulse" style={{ background: "rgba(255,255,255,0.06)", width: j === 0 ? 140 : 80 }} /></td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-500">Nenhum funcionário encontrado</td></tr>
              ) : filtered.map(f => (
                <tr key={f.id} className="hover:bg-white/[0.02] transition-colors" style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0" style={{ background: "#F97316" + "20", color: "#F97316" }}>
                        {f.nome?.[0]}{f.apelido?.[0]}
                      </div>
                      <div>
                        <p className="font-semibold text-white">{f.nome} {f.apelido}</p>
                        <p className="text-xs text-gray-500">{f.especializacao || f.formacao || "—"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-300">{f.cargo || "—"}</td>
                  <td className="px-4 py-3 text-gray-400">{f.departamento || "—"}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-0.5">
                      {f.telefone && <span className="text-xs text-gray-400 flex items-center gap-1"><Phone size={11} />{f.telefone}</span>}
                      {f.email && <span className="text-xs text-gray-400 flex items-center gap-1"><Mail size={11} />{f.email}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{f.dataAdmissao || "—"}</td>
                  <td className="px-4 py-3 text-gray-300 font-mono text-xs">{f.salario ? `${Number(f.salario).toLocaleString()} MZN` : "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusColor[f.status] ?? statusColor.inativo}`}>
                      {statusLabel[f.status] ?? f.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(f)} className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"><Edit2 size={14} /></button>
                      <button onClick={() => setDeleteConfirm(f.id)} className="p-1.5 rounded-lg hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-colors"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length > 0 && (
          <div className="px-4 py-3 text-xs text-gray-500 flex items-center justify-between" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
            <span>Mostrando {filtered.length} de {funcionarios.length} funcionários</span>
            <span className="flex items-center gap-1.5"><Award size={12} className="text-orange-400" /> SIGEM RH</span>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Modal open={modalOpen} onClose={closeModal} title={editItem ? "Editar Funcionário" : "Novo Funcionário"}>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Nome", key: "nome", type: "text", col: 1 },
            { label: "Apelido", key: "apelido", type: "text", col: 1 },
          ].map(({ label, key, type }) => (
            <div key={key}>
              <label className="text-xs text-gray-400 block mb-1">{label}</label>
              <input type={type} className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
                value={form[key] ?? ""} onChange={e => setForm((p: any) => ({ ...p, [key]: e.target.value }))} />
            </div>
          ))}
          <div>
            <label className="text-xs text-gray-400 block mb-1">Cargo</label>
            <select className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.cargo ?? ""} onChange={e => setForm((p: any) => ({ ...p, cargo: e.target.value }))}>
              <option value="">Selecionar...</option>
              {CARGOS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Departamento</label>
            <select className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.departamento ?? ""} onChange={e => setForm((p: any) => ({ ...p, departamento: e.target.value }))}>
              <option value="">Selecionar...</option>
              {DEPTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Email</label>
            <input type="email" className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.email ?? ""} onChange={e => setForm((p: any) => ({ ...p, email: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Telefone</label>
            <input type="tel" className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.telefone ?? ""} onChange={e => setForm((p: any) => ({ ...p, telefone: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Data de Admissão</label>
            <input type="date" className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.dataAdmissao ?? ""} onChange={e => setForm((p: any) => ({ ...p, dataAdmissao: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Salário (MZN)</label>
            <input type="number" className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.salario ?? ""} onChange={e => setForm((p: any) => ({ ...p, salario: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Estado</label>
            <select className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.status ?? "ativo"} onChange={e => setForm((p: any) => ({ ...p, status: e.target.value }))}>
              <option value="ativo">Ativo</option>
              <option value="licenca">De Licença</option>
              <option value="inativo">Inativo</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="text-xs text-gray-400 block mb-1">Formação / Especialização</label>
            <input type="text" className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              placeholder="Ex: Licenciatura em Gestão Escolar"
              value={form.formacao ?? ""} onChange={e => setForm((p: any) => ({ ...p, formacao: e.target.value }))} />
          </div>
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={closeModal} className="flex-1 py-2 rounded-xl text-sm text-gray-400 hover:bg-white/10 transition-colors">Cancelar</button>
          <button onClick={save} disabled={saving} className="flex-1 py-2 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: "#F97316" }}>
            <Save size={15} /> {saving ? "A guardar..." : editItem ? "Atualizar" : "Criar Funcionário"}
          </button>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <Modal open={deleteConfirm !== null} onClose={() => setDeleteConfirm(null)} title="Confirmar Eliminação">
        <p className="text-gray-400 text-sm mb-5">Tens a certeza que queres eliminar este funcionário? Esta ação não pode ser desfeita.</p>
        <div className="flex gap-3">
          <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-2 rounded-xl text-sm text-gray-400 hover:bg-white/10 transition-colors">Cancelar</button>
          <button onClick={() => deleteFn(deleteConfirm!)} className="flex-1 py-2 rounded-xl text-sm font-semibold text-white" style={{ background: "#EF4444" }}>Eliminar</button>
        </div>
      </Modal>
    </div>
  );
}
