import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  DollarSign, TrendingUp, AlertCircle, CheckCircle2, Search, Filter,
  X, CreditCard, Smartphone, Clock, Users,
} from "lucide-react";

const token = () => localStorage.getItem("sigem_bearer_token") ?? "";

async function fetchJSON(url: string) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token()}` } });
  return res.json();
}

function formatMZN(val: number) {
  return `${Number(val).toLocaleString("pt-MZ", { minimumFractionDigits: 2 })} MZN`;
}

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const METODOS = ["M-Pesa", "e-Mola", "Dinheiro", "Transferência"] as const;
type Metodo = typeof METODOS[number];

function MetodoBadge({ metodo }: { metodo: string }) {
  const colors: Record<string, { bg: string; text: string }> = {
    "M-Pesa":       { bg: "rgba(249,115,22,0.12)", text: "#FB923C" },
    "e-Mola":       { bg: "rgba(59,130,246,0.12)", text: "#60A5FA" },
    "Dinheiro":     { bg: "rgba(16,185,129,0.1)",  text: "#34D399" },
    "Transferência":{ bg: "rgba(168,85,247,0.1)",  text: "#C084FC" },
  };
  const c = colors[metodo] ?? { bg: "rgba(255,255,255,0.06)", text: "#94A3B8" };
  return (
    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full" style={{ background: c.bg, color: c.text, fontSize: "11px", fontWeight: 600, width: "fit-content" }}>
      {metodo === "M-Pesa" || metodo === "e-Mola" ? <Smartphone size={10} /> : <CreditCard size={10} />}
      {metodo}
    </span>
  );
}

export default function FinanceiroPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<"todos" | "pago" | "pendente">("todos");
  const [filtroMes, setFiltroMes] = useState<string>("");
  const [modalPagar, setModalPagar] = useState<any>(null);
  const [metodo, setMetodo] = useState<Metodo>("M-Pesa");
  const [paying, setPaying] = useState(false);
  const [tab, setTab] = useState<"propinas" | "atraso">("propinas");

  const { data: resumo, isLoading: resumoLoading } = useQuery({
    queryKey: ["financeiro-resumo"],
    queryFn: () => fetchJSON("/api/financeiro/resumo"),
  });

  const { data: propinasData, isLoading: propinasLoading } = useQuery({
    queryKey: ["propinas"],
    queryFn: () => fetchJSON("/api/financeiro/propinas"),
  });

  const allPropinas: any[] = propinasData?.propinas ?? [];

  // Filtros client-side
  const filtered = allPropinas.filter(p => {
    const estadoOk = filtroEstado === "todos" ? true : filtroEstado === "pago" ? p.pago : !p.pago;
    const mesOk = filtroMes ? String(p.mes) === filtroMes : true;
    const searchOk = search ? String(p.alunoId).includes(search) : true;
    return estadoOk && mesOk && searchOk;
  });

  // Alunos em atraso (pendente há mais de 1 mês)
  const mesAtual = new Date().getMonth() + 1;
  const emAtraso = allPropinas.filter(p => !p.pago && p.mes < mesAtual);

  const pagar = async () => {
    if (!modalPagar) return;
    setPaying(true);
    await fetch(`/api/financeiro/propinas/${modalPagar.id}/pagar`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
      body: JSON.stringify({ metodoPagamento: metodo }),
    });
    setPaying(false);
    setModalPagar(null);
    qc.invalidateQueries({ queryKey: ["propinas"] });
    qc.invalidateQueries({ queryKey: ["financeiro-resumo"] });
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-main)" }}>
      {/* Header */}
      <div className="px-6 pt-6 pb-4">
        <h1 style={{ fontFamily: "Poppins", fontSize: "22px", fontWeight: 700, color: "#F1F5F9" }}>Financeiro</h1>
        <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>Gestão de propinas e pagamentos</p>
      </div>

      <div className="px-6 pb-6 animate-fade-in-up">
        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Total Arrecadado", value: formatMZN(resumo?.totalArrecadado ?? 0), icon: TrendingUp, color: "#10B981" },
            { label: "Pendente", value: formatMZN(resumo?.totalPendente ?? 0), icon: AlertCircle, color: "#EF4444" },
            { label: "Matrículas", value: resumo?.totalMatriculas ?? 0, icon: Users, color: "#3B82F6" },
            { label: "Em Atraso", value: emAtraso.length, icon: Clock, color: "#F59E0B" },
          ].map((s) => (
            <div key={s.label} className="rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
              {resumoLoading ? (
                <div><div className="skeleton h-4 w-24 mb-3" /><div className="skeleton h-8 w-32" /></div>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-2">
                    <p style={{ fontSize: "12px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 500 }}>{s.label}</p>
                    <div className="flex items-center justify-center rounded-lg" style={{ width: 32, height: 32, background: `${s.color}18` }}>
                      <s.icon size={15} style={{ color: s.color }} />
                    </div>
                  </div>
                  <p style={{ fontFamily: "Poppins", fontSize: "22px", fontWeight: 700, color: "#F1F5F9" }}>{s.value}</p>
                </>
              )}
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 rounded-xl w-fit mb-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
          {[
            { id: "propinas", label: "Propinas" },
            { id: "atraso", label: `Em Atraso (${emAtraso.length})` },
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id as any)}
              className="px-4 py-2 rounded-lg transition-all"
              style={{ background: tab === t.id ? "#F97316" : "transparent", color: tab === t.id ? "#fff" : "var(--text-muted)", fontFamily: "Poppins", fontSize: "13px", fontWeight: 600, border: "none", cursor: "pointer" }}>
              {t.label}
            </button>
          ))}
        </div>

        {tab === "propinas" && (
          <div>
            {/* Filtros */}
            <div className="flex flex-wrap gap-3 mb-4">
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg flex-1" style={{ background: "var(--bg-card)", border: "1px solid var(--border)", minWidth: 180 }}>
                <Search size={14} style={{ color: "var(--text-muted)" }} />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Pesquisar por aluno ID..."
                  style={{ background: "transparent", border: "none", outline: "none", color: "#F1F5F9", fontSize: "13px", width: "100%" }} />
              </div>
              <select value={filtroEstado} onChange={e => setFiltroEstado(e.target.value as any)}
                style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 14px", color: "#F1F5F9", fontSize: "13px" }}>
                <option value="todos">Todos</option>
                <option value="pago">Pagos</option>
                <option value="pendente">Pendentes</option>
              </select>
              <select value={filtroMes} onChange={e => setFiltroMes(e.target.value)}
                style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 14px", color: "#F1F5F9", fontSize: "13px" }}>
                <option value="">Todos os meses</option>
                {MESES.map((m, i) => <option key={i} value={String(i + 1)}>{m}</option>)}
              </select>
            </div>

            {/* Table */}
            <div className="rounded-xl overflow-hidden" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
              <div className="grid px-4 py-3" style={{ gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 1fr", background: "var(--bg-surface)", borderBottom: "1px solid var(--border)" }}>
                {["Aluno", "Mês / Ano", "Valor", "Estado", "Método", "Ação"].map(h => (
                  <span key={h} style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</span>
                ))}
              </div>

              {propinasLoading ? (
                <div className="flex flex-col gap-0.5 p-2">{Array(5).fill(0).map((_, i) => <div key={i} className="skeleton h-12 w-full" />)}</div>
              ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-2">
                  <DollarSign size={40} style={{ color: "var(--text-muted)" }} />
                  <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>Sem propinas com estes filtros</p>
                </div>
              ) : filtered.slice(0, 80).map((p: any, i: number) => (
                <div key={p.id} className="grid px-4 py-3 items-center"
                  style={{ gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 1fr", borderBottom: i < filtered.length - 1 ? "1px solid var(--border-muted)" : "none" }}>
                  <span style={{ fontSize: "13px", color: "#F1F5F9", fontWeight: 500 }}>Aluno #{p.alunoId}</span>
                  <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{MESES[(p.mes ?? 1) - 1]} / {p.ano}</span>
                  <span style={{ fontSize: "13px", color: "#F1F5F9", fontWeight: 500 }}>{formatMZN(p.valor)}</span>
                  <span className="inline-flex px-2 py-0.5 rounded-full"
                    style={{ fontSize: "11px", background: p.pago ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)", color: p.pago ? "#34D399" : "#FCA5A5", fontWeight: 600, width: "fit-content" }}>
                    {p.pago ? "Pago" : "Pendente"}
                  </span>
                  <div>
                    {p.metodoPagamento ? <MetodoBadge metodo={p.metodoPagamento} /> : <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>—</span>}
                  </div>
                  <div>
                    {!p.pago && (
                      <button onClick={() => { setModalPagar(p); setMetodo("M-Pesa"); }}
                        style={{ padding: "4px 12px", borderRadius: 6, background: "rgba(249,115,22,0.1)", border: "1px solid rgba(249,115,22,0.3)", color: "#F97316", fontSize: "11px", fontWeight: 600, cursor: "pointer" }}>
                        Registar Pagamento
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {filtered.length > 80 && (
              <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 8, textAlign: "center" }}>
                Mostrando 80 de {filtered.length} propinas
              </p>
            )}
          </div>
        )}

        {tab === "atraso" && (
          <div className="rounded-xl overflow-hidden" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <div className="px-5 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
              <h3 style={{ fontFamily: "Poppins", fontSize: "15px", fontWeight: 600, color: "#F1F5F9" }}>
                Alunos com Propinas em Atraso
              </h3>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 2 }}>Propinas pendentes de meses anteriores ao actual</p>
            </div>
            {emAtraso.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-2">
                <CheckCircle2 size={40} style={{ color: "#10B981" }} />
                <p style={{ color: "#34D399", fontSize: "14px", fontWeight: 600 }}>Nenhum aluno em atraso!</p>
              </div>
            ) : (
              <div className="grid px-4 py-3" style={{ gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr", background: "var(--bg-surface)", borderBottom: "1px solid var(--border)" }}>
                {["Aluno", "Mês", "Ano", "Valor", "Ação"].map(h => (
                  <span key={h} style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>{h}</span>
                ))}
              </div>
            )}
            {emAtraso.map((p: any, i: number) => (
              <div key={p.id} className="grid px-4 py-3 items-center"
                style={{ gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr", borderBottom: i < emAtraso.length - 1 ? "1px solid var(--border-muted)" : "none", background: "rgba(239,68,68,0.02)" }}>
                <div className="flex items-center gap-2">
                  <AlertCircle size={14} style={{ color: "#EF4444" }} />
                  <span style={{ fontSize: "13px", color: "#F1F5F9", fontWeight: 500 }}>Aluno #{p.alunoId}</span>
                </div>
                <span style={{ fontSize: "13px", color: "#FCA5A5", fontWeight: 600 }}>{MESES[(p.mes ?? 1) - 1]}</span>
                <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{p.ano}</span>
                <span style={{ fontSize: "13px", color: "#F1F5F9" }}>{formatMZN(p.valor)}</span>
                <button onClick={() => { setModalPagar(p); setMetodo("M-Pesa"); }}
                  style={{ padding: "4px 12px", borderRadius: 6, background: "rgba(249,115,22,0.1)", border: "1px solid rgba(249,115,22,0.3)", color: "#F97316", fontSize: "11px", fontWeight: 600, cursor: "pointer", width: "fit-content" }}>
                  Pagar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Pagar */}
      {modalPagar && (
        <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}>
          <div className="rounded-2xl p-6 w-full max-w-sm mx-4" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <div className="flex items-center justify-between mb-4">
              <h3 style={{ fontFamily: "Poppins", fontSize: "16px", fontWeight: 700, color: "#F1F5F9" }}>Registar Pagamento</h3>
              <button onClick={() => setModalPagar(null)} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}>
                <X size={18} />
              </button>
            </div>
            <div className="flex flex-col gap-3 mb-5">
              <div className="flex justify-between p-3 rounded-lg" style={{ background: "var(--bg-surface)" }}>
                <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>Aluno</span>
                <span style={{ fontSize: "13px", color: "#F1F5F9", fontWeight: 600 }}>#{modalPagar.alunoId}</span>
              </div>
              <div className="flex justify-between p-3 rounded-lg" style={{ background: "var(--bg-surface)" }}>
                <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>Período</span>
                <span style={{ fontSize: "13px", color: "#F1F5F9", fontWeight: 600 }}>{MESES[(modalPagar.mes ?? 1) - 1]} {modalPagar.ano}</span>
              </div>
              <div className="flex justify-between p-3 rounded-lg" style={{ background: "var(--bg-surface)" }}>
                <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>Valor</span>
                <span style={{ fontSize: "15px", color: "#F97316", fontWeight: 700 }}>{formatMZN(modalPagar.valor)}</span>
              </div>
              <div className="flex flex-col gap-2">
                <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>Método de Pagamento</label>
                <div className="grid grid-cols-2 gap-2">
                  {METODOS.map(m => (
                    <button key={m} onClick={() => setMetodo(m)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg transition-all"
                      style={{
                        background: metodo === m ? "rgba(249,115,22,0.12)" : "var(--bg-surface)",
                        border: metodo === m ? "1px solid rgba(249,115,22,0.4)" : "1px solid var(--border)",
                        color: metodo === m ? "#F97316" : "#94A3B8",
                        fontSize: "12px", fontWeight: 600, cursor: "pointer",
                      }}>
                      {m === "M-Pesa" || m === "e-Mola" ? <Smartphone size={12} /> : <CreditCard size={12} />}
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setModalPagar(null)}
                style={{ flex: 1, padding: "10px", borderRadius: 10, background: "transparent", border: "1px solid var(--border)", color: "var(--text-muted)", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}>
                Cancelar
              </button>
              <button onClick={pagar} disabled={paying}
                style={{ flex: 2, padding: "10px", borderRadius: 10, background: "#F97316", color: "#fff", fontFamily: "Poppins", fontSize: "13px", fontWeight: 700, border: "none", cursor: paying ? "not-allowed" : "pointer", opacity: paying ? 0.7 : 1 }}>
                {paying ? "A processar..." : `Confirmar — ${metodo}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
