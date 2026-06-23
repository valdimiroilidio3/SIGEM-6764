import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Package, Plus, Search, Edit2, AlertTriangle, CheckCircle, X, Save, Layers, BarChart3 } from "lucide-react";

const token = () => localStorage.getItem("sigem_bearer_token") ?? "";
async function fetchJSON(url: string, opts?: RequestInit) {
  const res = await fetch(url, {
    ...opts,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json", ...(opts?.headers ?? {}) },
  });
  return res.json();
}

const CATEGORIAS = ["Mobiliário", "Equipamento Informático", "Material Didático", "Material de Escritório", "Equipamento Desportivo", "Equipamento de Laboratório", "Audiovisual", "Veículos", "Outros"];
const statusColor: Record<string, string> = {
  bom: "bg-emerald-500/20 text-emerald-400",
  regular: "bg-amber-500/20 text-amber-400",
  danificado: "bg-red-500/20 text-red-400",
  obsoleto: "bg-gray-500/20 text-gray-400",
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

const emptyForm = { nome: "", codigo: "", categoria: "", quantidade: 1, quantidadeMinima: 1, localizacao: "", estado: "bom", valorUnitario: "", fornecedor: "", dataAquisicao: "", observacoes: "" };

export default function InventarioPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("todos");
  const [filterEstado, setFilterEstado] = useState("todos");
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [form, setForm] = useState<any>(emptyForm);
  const [saving, setSaving] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["inventario-items"],
    queryFn: () => fetchJSON("/api/inventario/items"),
    refetchInterval: 30000,
  });

  const items: any[] = data?.items ?? [];
  const filtered = items.filter(i => {
    const m = i.nome?.toLowerCase().includes(search.toLowerCase()) || i.codigo?.toLowerCase().includes(search.toLowerCase());
    const cm = filterCat === "todos" || i.categoria === filterCat;
    const em = filterEstado === "todos" || i.estado === filterEstado;
    return m && cm && em;
  });

  const stats = {
    total: items.length,
    bom: items.filter(i => i.estado === "bom").length,
    stock_baixo: items.filter(i => i.quantidade <= (i.quantidadeMinima ?? 1)).length,
    danificado: items.filter(i => i.estado === "danificado").length,
  };

  const openCreate = () => { setEditItem(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (item: any) => { setEditItem(item); setForm({ ...item }); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setEditItem(null); setForm(emptyForm); };

  const save = async () => {
    setSaving(true);
    try {
      if (editItem) {
        await fetchJSON(`/api/inventario/items/${editItem.id}`, { method: "PUT", body: JSON.stringify(form) });
      } else {
        await fetchJSON("/api/inventario/items", { method: "POST", body: JSON.stringify(form) });
      }
      qc.invalidateQueries({ queryKey: ["inventario-items"] });
      closeModal();
    } finally { setSaving(false); }
  };

  const stockBaixo = items.filter(i => i.quantidade <= (i.quantidadeMinima ?? 1) && i.estado !== "danificado");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Inventário</h1>
          <p className="text-sm text-gray-400 mt-1">Gestão de equipamentos, materiais e infraestrutura escolar</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 rounded-xl text-white font-semibold text-sm" style={{ background: "#F97316" }}>
          <Plus size={16} /> Novo Item
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total de Itens", value: stats.total, icon: Package, color: "#3B82F6" },
          { label: "Em Bom Estado", value: stats.bom, icon: CheckCircle, color: "#10B981" },
          { label: "Stock Baixo", value: stats.stock_baixo, icon: AlertTriangle, color: "#F59E0B" },
          { label: "Danificados", value: stats.danificado, icon: AlertTriangle, color: "#EF4444" },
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

      {/* Stock baixo alert */}
      {stockBaixo.length > 0 && (
        <div className="rounded-xl p-4 flex items-start gap-3" style={{ background: "#F59E0B10", border: "1px solid #F59E0B30" }}>
          <AlertTriangle size={18} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-400 mb-1">Alerta de Stock Baixo</p>
            <p className="text-xs text-gray-400">{stockBaixo.map(i => i.nome).join(" • ")}</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="w-full pl-9 pr-4 py-2 rounded-xl text-sm text-white placeholder-gray-500 outline-none"
            style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.08)" }}
            placeholder="Pesquisar item ou código..."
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
          value={filterEstado} onChange={e => setFilterEstado(e.target.value)}>
          <option value="todos">Todos os estados</option>
          <option value="bom">Bom</option>
          <option value="regular">Regular</option>
          <option value="danificado">Danificado</option>
          <option value="obsoleto">Obsoleto</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl overflow-hidden" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.06)" }}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                {["Item", "Código", "Categoria", "Quantidade", "Localização", "Valor Unit.", "Estado", "Ações"].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                    {[...Array(8)].map((__, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 rounded animate-pulse" style={{ background: "rgba(255,255,255,0.06)", width: j === 0 ? 140 : 70 }} /></td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-500">Nenhum item encontrado</td></tr>
              ) : filtered.map(item => (
                <tr key={item.id} className="hover:bg-white/[0.02] transition-colors" style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "#F9731620" }}>
                        <Package size={15} className="text-orange-400" />
                      </div>
                      <div>
                        <p className="font-semibold text-white">{item.nome}</p>
                        {item.fornecedor && <p className="text-xs text-gray-500">{item.fornecedor}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-400 font-mono text-xs">{item.codigo || "—"}</td>
                  <td className="px-4 py-3 text-gray-300">{item.categoria || "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`font-bold ${item.quantidade <= (item.quantidadeMinima ?? 1) ? "text-amber-400" : "text-white"}`}>
                      {item.quantidade}
                    </span>
                    {item.quantidade <= (item.quantidadeMinima ?? 1) && <AlertTriangle size={12} className="inline ml-1 text-amber-400" />}
                  </td>
                  <td className="px-4 py-3 text-gray-400">{item.localizacao || "—"}</td>
                  <td className="px-4 py-3 text-gray-300 font-mono text-xs">{item.valorUnitario ? `${Number(item.valorUnitario).toLocaleString()} MZN` : "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusColor[item.estado] ?? statusColor.bom}`}>
                      {item.estado === "bom" ? "Bom" : item.estado === "regular" ? "Regular" : item.estado === "danificado" ? "Danificado" : "Obsoleto"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => openEdit(item)} className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"><Edit2 size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      <Modal open={modalOpen} onClose={closeModal} title={editItem ? "Editar Item" : "Novo Item de Inventário"}>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="text-xs text-gray-400 block mb-1">Nome do Item</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.nome ?? ""} onChange={e => setForm((p: any) => ({ ...p, nome: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Código</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.codigo ?? ""} onChange={e => setForm((p: any) => ({ ...p, codigo: e.target.value }))} />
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
            <label className="text-xs text-gray-400 block mb-1">Quantidade</label>
            <input type="number" min={0} className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.quantidade ?? 1} onChange={e => setForm((p: any) => ({ ...p, quantidade: parseInt(e.target.value) }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Qtd. Mínima (alerta)</label>
            <input type="number" min={0} className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.quantidadeMinima ?? 1} onChange={e => setForm((p: any) => ({ ...p, quantidadeMinima: parseInt(e.target.value) }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Localização</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.localizacao ?? ""} onChange={e => setForm((p: any) => ({ ...p, localizacao: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Valor Unitário (MZN)</label>
            <input type="number" className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.valorUnitario ?? ""} onChange={e => setForm((p: any) => ({ ...p, valorUnitario: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Estado</label>
            <select className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.estado ?? "bom"} onChange={e => setForm((p: any) => ({ ...p, estado: e.target.value }))}>
              <option value="bom">Bom</option>
              <option value="regular">Regular</option>
              <option value="danificado">Danificado</option>
              <option value="obsoleto">Obsoleto</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="text-xs text-gray-400 block mb-1">Fornecedor</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.fornecedor ?? ""} onChange={e => setForm((p: any) => ({ ...p, fornecedor: e.target.value }))} />
          </div>
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={closeModal} className="flex-1 py-2 rounded-xl text-sm text-gray-400 hover:bg-white/10 transition-colors">Cancelar</button>
          <button onClick={save} disabled={saving} className="flex-1 py-2 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: "#F97316" }}>
            <Save size={15} /> {saving ? "A guardar..." : editItem ? "Atualizar" : "Adicionar Item"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
