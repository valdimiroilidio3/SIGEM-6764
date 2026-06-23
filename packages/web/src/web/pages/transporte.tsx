import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bus, Plus, Search, Edit2, MapPin, Users, X, Save, AlertTriangle, CheckCircle } from "lucide-react";

const token = () => localStorage.getItem("sigem_bearer_token") ?? "";
async function fetchJSON(url: string, opts?: RequestInit) {
  const res = await fetch(url, {
    ...opts,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json", ...(opts?.headers ?? {}) },
  });
  return res.json();
}

const statusColor: Record<string, string> = {
  ativo: "bg-emerald-500/20 text-emerald-400",
  manutencao: "bg-amber-500/20 text-amber-400",
  inativo: "bg-red-500/20 text-red-400",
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

const emptyVeiculo = { matricula: "", modelo: "", capacidade: 30, motorista: "", telefoneMotorista: "", rota: "", horarioIda: "", horarioVolta: "", status: "ativo", observacoes: "" };
const emptyRota = { nome: "", descricao: "", paragens: "", distanciaKm: "", veiculoId: "" };

export default function TransportePage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"veiculos" | "rotas">("veiculos");
  const [search, setSearch] = useState("");
  const [modalV, setModalV] = useState(false);
  const [modalR, setModalR] = useState(false);
  const [editV, setEditV] = useState<any>(null);
  const [editR, setEditR] = useState<any>(null);
  const [formV, setFormV] = useState<any>(emptyVeiculo);
  const [formR, setFormR] = useState<any>(emptyRota);
  const [saving, setSaving] = useState(false);

  const { data: veiculosData, isLoading: vLoading } = useQuery({
    queryKey: ["transporte-veiculos"],
    queryFn: () => fetchJSON("/api/transporte/veiculos"),
    refetchInterval: 30000,
  });
  const { data: rotasData, isLoading: rLoading } = useQuery({
    queryKey: ["transporte-rotas"],
    queryFn: () => fetchJSON("/api/transporte/rotas"),
    refetchInterval: 30000,
  });

  const veiculos: any[] = veiculosData?.veiculos ?? [];
  const rotas: any[] = rotasData?.rotas ?? [];

  const filteredV = veiculos.filter(v => v.matricula?.toLowerCase().includes(search.toLowerCase()) || v.motorista?.toLowerCase().includes(search.toLowerCase()) || v.rota?.toLowerCase().includes(search.toLowerCase()));
  const filteredR = rotas.filter(r => r.nome?.toLowerCase().includes(search.toLowerCase()));

  const openCreateV = () => { setEditV(null); setFormV(emptyVeiculo); setModalV(true); };
  const openEditV = (v: any) => { setEditV(v); setFormV({ ...v }); setModalV(true); };
  const closeV = () => { setModalV(false); setEditV(null); };

  const openCreateR = () => { setEditR(null); setFormR(emptyRota); setModalR(true); };
  const openEditR = (r: any) => { setEditR(r); setFormR({ ...r }); setModalR(true); };
  const closeR = () => { setModalR(false); setEditR(null); };

  const saveVeiculo = async () => {
    setSaving(true);
    try {
      if (editV) await fetchJSON(`/api/transporte/veiculos/${editV.id}`, { method: "PUT", body: JSON.stringify(formV) });
      else await fetchJSON("/api/transporte/veiculos", { method: "POST", body: JSON.stringify(formV) });
      qc.invalidateQueries({ queryKey: ["transporte-veiculos"] });
      closeV();
    } finally { setSaving(false); }
  };

  const saveRota = async () => {
    setSaving(true);
    try {
      if (editR) await fetchJSON(`/api/transporte/rotas/${editR.id}`, { method: "PUT", body: JSON.stringify(formR) });
      else await fetchJSON("/api/transporte/rotas", { method: "POST", body: JSON.stringify(formR) });
      qc.invalidateQueries({ queryKey: ["transporte-rotas"] });
      closeR();
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Transporte Escolar</h1>
          <p className="text-sm text-gray-400 mt-1">Gestão de veículos, rotas e horários de transporte</p>
        </div>
        <div className="flex gap-2">
          <button onClick={openCreateR} className="flex items-center gap-2 px-4 py-2 rounded-xl text-white font-semibold text-sm" style={{ background: "#3B82F6" }}>
            <MapPin size={16} /> Nova Rota
          </button>
          <button onClick={openCreateV} className="flex items-center gap-2 px-4 py-2 rounded-xl text-white font-semibold text-sm" style={{ background: "#F97316" }}>
            <Plus size={16} /> Novo Veículo
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Veículos", value: veiculos.length, color: "#3B82F6" },
          { label: "Ativos", value: veiculos.filter(v => v.status === "ativo").length, color: "#10B981" },
          { label: "Em Manutenção", value: veiculos.filter(v => v.status === "manutencao").length, color: "#F59E0B" },
          { label: "Rotas Ativas", value: rotas.length, color: "#8B5CF6" },
        ].map(({ label, value, color }) => (
          <div key={label} className="rounded-xl p-4 flex items-center gap-4" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}20` }}>
              <Bus size={22} style={{ color }} />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{value}</p>
              <p className="text-xs text-gray-400">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl w-fit" style={{ background: "#1A1D26" }}>
        {[["veiculos", "Veículos"], ["rotas", "Rotas"]].map(([v, l]) => (
          <button key={v} onClick={() => setTab(v as any)}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${tab === v ? "text-white" : "text-gray-400 hover:text-white"}`}
            style={tab === v ? { background: "#F97316" } : {}}>
            {l}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input className="w-full pl-9 pr-4 py-2 rounded-xl text-sm text-white placeholder-gray-500 outline-none"
          style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.08)" }}
          placeholder={tab === "veiculos" ? "Pesquisar veículo, motorista..." : "Pesquisar rota..."}
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* Veículos Tab */}
      {tab === "veiculos" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {vLoading ? [...Array(3)].map((_, i) => (
            <div key={i} className="rounded-xl p-5 animate-pulse" style={{ background: "#1A1D26", height: 200 }} />
          )) : filteredV.length === 0 ? (
            <div className="col-span-3 text-center py-16 text-gray-500">Nenhum veículo registado</div>
          ) : filteredV.map(v => (
            <div key={v.id} className="rounded-xl p-5 hover:border-orange-500/30 transition-all group" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: "#3B82F620" }}>
                  <Bus size={24} className="text-blue-400" />
                </div>
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusColor[v.status] ?? statusColor.ativo}`}>
                  {v.status === "ativo" ? "Ativo" : v.status === "manutencao" ? "Manutenção" : "Inativo"}
                </span>
              </div>
              <h3 className="font-bold text-white text-lg mb-1">{v.matricula || "—"}</h3>
              <p className="text-sm text-gray-400 mb-3">{v.modelo || "Modelo desconhecido"}</p>
              <div className="space-y-1.5 mb-4">
                {v.motorista && <div className="flex items-center gap-2 text-xs text-gray-400"><Users size={12} />{v.motorista}</div>}
                {v.rota && <div className="flex items-center gap-2 text-xs text-gray-400"><MapPin size={12} />{v.rota}</div>}
                {v.capacidade && <div className="flex items-center gap-2 text-xs text-gray-400"><Bus size={12} />Capacidade: {v.capacidade} alunos</div>}
                {v.horarioIda && <div className="text-xs text-gray-500">Ida: {v.horarioIda} | Volta: {v.horarioVolta}</div>}
              </div>
              <button onClick={() => openEditV(v)} className="w-full py-1.5 rounded-lg text-xs font-semibold text-orange-400 hover:bg-orange-500/10 transition-colors flex items-center justify-center gap-1">
                <Edit2 size={12} /> Editar
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Rotas Tab */}
      {tab === "rotas" && (
        <div className="space-y-3">
          {rLoading ? [...Array(3)].map((_, i) => (
            <div key={i} className="rounded-xl p-4 animate-pulse" style={{ background: "#1A1D26", height: 80 }} />
          )) : filteredR.length === 0 ? (
            <div className="text-center py-16 text-gray-500">Nenhuma rota registada</div>
          ) : filteredR.map(r => (
            <div key={r.id} className="rounded-xl p-4 flex items-center gap-4 hover:border-blue-500/30 transition-all" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "#8B5CF620" }}>
                <MapPin size={18} className="text-purple-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-white">{r.nome}</h4>
                {r.paragens && <p className="text-xs text-gray-400 mt-0.5 truncate">Paragens: {r.paragens}</p>}
                {r.descricao && <p className="text-xs text-gray-500 mt-0.5">{r.descricao}</p>}
              </div>
              {r.distanciaKm && <span className="text-xs text-gray-400 flex-shrink-0">{r.distanciaKm} km</span>}
              <button onClick={() => openEditR(r)} className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors flex-shrink-0">
                <Edit2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Veículo Modal */}
      <Modal open={modalV} onClose={closeV} title={editV ? "Editar Veículo" : "Novo Veículo"}>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-gray-400 block mb-1">Matrícula</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={formV.matricula ?? ""} onChange={e => setFormV((p: any) => ({ ...p, matricula: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Modelo</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={formV.modelo ?? ""} onChange={e => setFormV((p: any) => ({ ...p, modelo: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Capacidade (alunos)</label>
            <input type="number" className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={formV.capacidade ?? 30} onChange={e => setFormV((p: any) => ({ ...p, capacidade: parseInt(e.target.value) }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Estado</label>
            <select className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={formV.status ?? "ativo"} onChange={e => setFormV((p: any) => ({ ...p, status: e.target.value }))}>
              <option value="ativo">Ativo</option>
              <option value="manutencao">Em Manutenção</option>
              <option value="inativo">Inativo</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Motorista</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={formV.motorista ?? ""} onChange={e => setFormV((p: any) => ({ ...p, motorista: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Telefone Motorista</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={formV.telefoneMotorista ?? ""} onChange={e => setFormV((p: any) => ({ ...p, telefoneMotorista: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Horário Ida</label>
            <input type="time" className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={formV.horarioIda ?? ""} onChange={e => setFormV((p: any) => ({ ...p, horarioIda: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Horário Volta</label>
            <input type="time" className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={formV.horarioVolta ?? ""} onChange={e => setFormV((p: any) => ({ ...p, horarioVolta: e.target.value }))} />
          </div>
          <div className="col-span-2">
            <label className="text-xs text-gray-400 block mb-1">Rota Habitual</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={formV.rota ?? ""} onChange={e => setFormV((p: any) => ({ ...p, rota: e.target.value }))} />
          </div>
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={closeV} className="flex-1 py-2 rounded-xl text-sm text-gray-400 hover:bg-white/10 transition-colors">Cancelar</button>
          <button onClick={saveVeiculo} disabled={saving} className="flex-1 py-2 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: "#F97316" }}>
            <Save size={15} /> {saving ? "A guardar..." : "Guardar"}
          </button>
        </div>
      </Modal>

      {/* Rota Modal */}
      <Modal open={modalR} onClose={closeR} title={editR ? "Editar Rota" : "Nova Rota"}>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-gray-400 block mb-1">Nome da Rota</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={formR.nome ?? ""} onChange={e => setFormR((p: any) => ({ ...p, nome: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Paragens (separadas por vírgula)</label>
            <input className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              placeholder="Ex: Escola, Matola, Machava, Malhangalene"
              value={formR.paragens ?? ""} onChange={e => setFormR((p: any) => ({ ...p, paragens: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Distância (km)</label>
            <input type="number" className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={formR.distanciaKm ?? ""} onChange={e => setFormR((p: any) => ({ ...p, distanciaKm: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Descrição</label>
            <textarea rows={2} className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none resize-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={formR.descricao ?? ""} onChange={e => setFormR((p: any) => ({ ...p, descricao: e.target.value }))} />
          </div>
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={closeR} className="flex-1 py-2 rounded-xl text-sm text-gray-400 hover:bg-white/10 transition-colors">Cancelar</button>
          <button onClick={saveRota} disabled={saving} className="flex-1 py-2 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: "#3B82F6" }}>
            <Save size={15} /> {saving ? "A guardar..." : "Guardar Rota"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
