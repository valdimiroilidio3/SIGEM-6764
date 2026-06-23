import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Download, Plus, Search, Shield, CheckCircle, Clock, QrCode, X, Printer, AlertCircle } from "lucide-react";

const token = () => localStorage.getItem("sigem_bearer_token") ?? "";
async function fetchJSON(url: string, opts?: RequestInit) {
  const res = await fetch(url, {
    ...opts,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json", ...(opts?.headers ?? {}) },
  });
  return res.json();
}

const tipoDoc: Record<string, { label: string; color: string; desc: string }> = {
  declaracao_matricula: { label: "Declaração de Matrícula", color: "#3B82F6", desc: "Comprova que o aluno está matriculado no ano letivo corrente." },
  certidao_notas: { label: "Certidão de Notas", color: "#10B981", desc: "Documento oficial com as notas do aluno por disciplina e trimestre." },
  historico_escolar: { label: "Histórico Escolar", color: "#8B5CF6", desc: "Registo completo do percurso académico do aluno." },
  transferencia: { label: "Declaração de Transferência", color: "#F59E0B", desc: "Documento para transferência para outra escola." },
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

const emptyEmissao = { alunoId: "", tipoDocumento: "declaracao_matricula", anoLetivo: "2025", observacoes: "" };

export default function DocumentosPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [filterTipo, setFilterTipo] = useState("todos");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<any>(emptyEmissao);
  const [emitindo, setEmitindo] = useState(false);
  const [docEmitido, setDocEmitido] = useState<any>(null);
  const [validarCodigo, setValidarCodigo] = useState("");
  const [validarResult, setValidarResult] = useState<any>(null);
  const [validando, setValidando] = useState(false);
  const [tab, setTab] = useState<"emitidos" | "validar">("emitidos");

  const { data: docsData, isLoading } = useQuery({
    queryKey: ["documentos-lista"],
    queryFn: () => fetchJSON("/api/documentos/lista"),
    refetchInterval: 30000,
  });
  const { data: alunosData } = useQuery({
    queryKey: ["alunos-basico"],
    queryFn: () => fetchJSON("/api/alunos?limit=200"),
  });

  const documentos: any[] = docsData?.documentos ?? [];
  const alunos: any[] = alunosData?.alunos ?? [];

  const filtered = documentos.filter(d => {
    const m = d.alunoNome?.toLowerCase().includes(search.toLowerCase()) || d.codigo?.toLowerCase().includes(search.toLowerCase());
    const tm = filterTipo === "todos" || d.tipoDocumento === filterTipo;
    return m && tm;
  });

  const stats = {
    total: documentos.length,
    hoje: documentos.filter(d => d.criadoEm && new Date(d.criadoEm).toDateString() === new Date().toDateString()).length,
    validados: documentos.filter(d => d.validado).length,
  };

  const emitirDocumento = async () => {
    setEmitindo(true);
    try {
      const res = await fetchJSON("/api/documentos/emitir", { method: "POST", body: JSON.stringify(form) });
      qc.invalidateQueries({ queryKey: ["documentos-lista"] });
      setDocEmitido(res.documento);
      setModalOpen(false);
      setForm(emptyEmissao);
    } finally { setEmitindo(false); }
  };

  const validar = async () => {
    if (!validarCodigo.trim()) return;
    setValidando(true);
    try {
      const res = await fetchJSON(`/api/documentos/validar/${validarCodigo.trim()}`);
      setValidarResult(res);
    } finally { setValidando(false); }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Documentos Digitais</h1>
          <p className="text-sm text-gray-400 mt-1">Emissão e validação de documentos com QR Code de autenticidade</p>
        </div>
        <button onClick={() => { setDocEmitido(null); setModalOpen(true); }} className="flex items-center gap-2 px-4 py-2 rounded-xl text-white font-semibold text-sm" style={{ background: "#F97316" }}>
          <Plus size={16} /> Emitir Documento
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          { label: "Total Emitidos", value: stats.total, icon: FileText, color: "#3B82F6" },
          { label: "Emitidos Hoje", value: stats.hoje, icon: Clock, color: "#F97316" },
          { label: "Com QR Validado", value: stats.validados, icon: Shield, color: "#10B981" },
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

      {/* Tipos de documentos disponíveis */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Object.entries(tipoDoc).map(([key, { label, color, desc }]) => (
          <div key={key} className="rounded-xl p-4 cursor-pointer hover:border-opacity-50 transition-all"
            style={{ background: "#1A1D26", border: `1px solid ${color}30` }}
            onClick={() => { setForm({ ...emptyEmissao, tipoDocumento: key }); setDocEmitido(null); setModalOpen(true); }}>
            <div className="w-9 h-9 rounded-lg flex items-center justify-center mb-3" style={{ background: `${color}20` }}>
              <FileText size={18} style={{ color }} />
            </div>
            <h4 className="text-xs font-bold text-white mb-1">{label}</h4>
            <p className="text-xs text-gray-500 line-clamp-2">{desc}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl w-fit" style={{ background: "#1A1D26" }}>
        {[["emitidos", "Documentos Emitidos"], ["validar", "Validar Documento"]].map(([v, l]) => (
          <button key={v} onClick={() => setTab(v as any)}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${tab === v ? "text-white" : "text-gray-400 hover:text-white"}`}
            style={tab === v ? { background: "#F97316" } : {}}>
            {l}
          </button>
        ))}
      </div>

      {tab === "emitidos" && (
        <>
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input className="w-full pl-9 pr-4 py-2 rounded-xl text-sm text-white placeholder-gray-500 outline-none"
                style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.08)" }}
                placeholder="Pesquisar por aluno ou código..."
                value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <select className="px-4 py-2 rounded-xl text-sm text-white outline-none"
              style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.08)" }}
              value={filterTipo} onChange={e => setFilterTipo(e.target.value)}>
              <option value="todos">Todos os tipos</option>
              {Object.entries(tipoDoc).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>

          {/* Table */}
          <div className="rounded-2xl overflow-hidden" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                    {["Aluno", "Tipo de Documento", "Código QR", "Ano Letivo", "Data Emissão", "Estado", "Ações"].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? [...Array(4)].map((_, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                      {[...Array(7)].map((__, j) => (
                        <td key={j} className="px-4 py-3"><div className="h-4 rounded animate-pulse" style={{ background: "rgba(255,255,255,0.06)", width: j === 0 ? 130 : 80 }} /></td>
                      ))}
                    </tr>
                  )) : filtered.length === 0 ? (
                    <tr><td colSpan={7} className="px-4 py-12 text-center text-gray-500">Nenhum documento emitido</td></tr>
                  ) : filtered.map(d => {
                    const tipo = tipoDoc[d.tipoDocumento];
                    return (
                      <tr key={d.id} className="hover:bg-white/[0.02] transition-colors" style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                        <td className="px-4 py-3 font-semibold text-white">{d.alunoNome || "—"}</td>
                        <td className="px-4 py-3">
                          {tipo && <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: `${tipo.color}20`, color: tipo.color }}>{tipo.label}</span>}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-400">{d.codigo || "—"}</td>
                        <td className="px-4 py-3 text-gray-400">{d.anoLetivo || "—"}</td>
                        <td className="px-4 py-3 text-gray-400 text-xs">{d.criadoEm ? new Date(d.criadoEm).toLocaleDateString("pt-MZ") : "—"}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${d.validado ? "bg-emerald-500/20 text-emerald-400" : "bg-blue-500/20 text-blue-400"}`}>
                            {d.validado ? "Validado" : "Emitido"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors" title="Imprimir">
                            <Printer size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === "validar" && (
        <div className="max-w-md">
          <div className="rounded-2xl p-6" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "#10B98120" }}>
                <QrCode size={20} className="text-emerald-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Verificar Autenticidade</h3>
                <p className="text-xs text-gray-400">Insira o código QR do documento</p>
              </div>
            </div>
            <div className="flex gap-2 mb-4">
              <input className="flex-1 px-3 py-2 rounded-lg text-sm text-white outline-none font-mono"
                style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
                placeholder="Ex: DOC-2025-ABC123"
                value={validarCodigo} onChange={e => setValidarCodigo(e.target.value)}
                onKeyDown={e => e.key === "Enter" && validar()} />
              <button onClick={validar} disabled={validando || !validarCodigo.trim()}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-60"
                style={{ background: "#10B981" }}>
                {validando ? "..." : "Verificar"}
              </button>
            </div>
            {validarResult && (
              <div className={`rounded-xl p-4 ${validarResult.valido ? "border border-emerald-500/30" : "border border-red-500/30"}`}
                style={{ background: validarResult.valido ? "#10B98110" : "#EF444410" }}>
                {validarResult.valido ? (
                  <>
                    <div className="flex items-center gap-2 mb-3">
                      <CheckCircle size={18} className="text-emerald-400" />
                      <span className="text-emerald-400 font-semibold text-sm">Documento Autêntico</span>
                    </div>
                    <div className="space-y-1 text-xs text-gray-300">
                      <p><span className="text-gray-500">Aluno:</span> {validarResult.documento?.alunoNome}</p>
                      <p><span className="text-gray-500">Tipo:</span> {tipoDoc[validarResult.documento?.tipoDocumento]?.label}</p>
                      <p><span className="text-gray-500">Ano Letivo:</span> {validarResult.documento?.anoLetivo}</p>
                      <p><span className="text-gray-500">Emitido em:</span> {validarResult.documento?.criadoEm ? new Date(validarResult.documento.criadoEm).toLocaleDateString("pt-MZ") : "—"}</p>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-2">
                    <AlertCircle size={18} className="text-red-400" />
                    <span className="text-red-400 font-semibold text-sm">Documento não encontrado ou inválido</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Documento emitido preview */}
      {docEmitido && (
        <div className="rounded-2xl p-5 flex items-start gap-4" style={{ background: "#10B98110", border: "1px solid #10B98130" }}>
          <CheckCircle size={24} className="text-emerald-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-emerald-400 mb-1">Documento emitido com sucesso!</p>
            <p className="text-xs text-gray-300">Código QR: <span className="font-mono text-white">{docEmitido.codigo}</span></p>
            <p className="text-xs text-gray-400 mt-1">Tipo: {tipoDoc[docEmitido.tipoDocumento]?.label}</p>
          </div>
          <button onClick={() => setDocEmitido(null)} className="ml-auto p-1 text-gray-400 hover:text-white"><X size={16} /></button>
        </div>
      )}

      {/* Emitir Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Emitir Documento">
        <div className="space-y-3">
          <div>
            <label className="text-xs text-gray-400 block mb-1">Aluno</label>
            <select className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.alunoId ?? ""} onChange={e => setForm((p: any) => ({ ...p, alunoId: e.target.value }))}>
              <option value="">Selecionar aluno...</option>
              {alunos.map((a: any) => <option key={a.id} value={a.id}>{a.nome} {a.apelido}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Tipo de Documento</label>
            <select className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.tipoDocumento ?? "declaracao_matricula"} onChange={e => setForm((p: any) => ({ ...p, tipoDocumento: e.target.value }))}>
              {Object.entries(tipoDoc).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            {form.tipoDocumento && tipoDoc[form.tipoDocumento] && (
              <p className="text-xs text-gray-500 mt-1">{tipoDoc[form.tipoDocumento].desc}</p>
            )}
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Ano Letivo</label>
            <select className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.anoLetivo ?? "2025"} onChange={e => setForm((p: any) => ({ ...p, anoLetivo: e.target.value }))}>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
              <option value="2023">2023</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Observações (opcional)</label>
            <textarea rows={2} className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none resize-none" style={{ background: "#0F1117", border: "1px solid rgba(255,255,255,0.1)" }}
              value={form.observacoes ?? ""} onChange={e => setForm((p: any) => ({ ...p, observacoes: e.target.value }))} />
          </div>
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={() => setModalOpen(false)} className="flex-1 py-2 rounded-xl text-sm text-gray-400 hover:bg-white/10 transition-colors">Cancelar</button>
          <button onClick={emitirDocumento} disabled={emitindo || !form.alunoId}
            className="flex-1 py-2 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: "#F97316" }}>
            <FileText size={15} /> {emitindo ? "A emitir..." : "Emitir Documento"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
