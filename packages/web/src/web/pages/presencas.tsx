import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Users, CheckCircle2, XCircle, AlertCircle, Save, BarChart3 } from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";

const token = () => localStorage.getItem("sigem_bearer_token") ?? "";

async function fetchJSON(url: string) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token()}` } });
  return res.json();
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function PresencasPage() {
  const [tab, setTab] = useState<"registar" | "stats">("registar");
  const [turmaId, setTurmaId] = useState<string>("");
  const [data, setData] = useState<string>(today());
  const [estadoLocal, setEstadoLocal] = useState<Record<number, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const qc = useQueryClient();

  const { data: turmasData } = useQuery({
    queryKey: ["turmas-list"],
    queryFn: () => fetchJSON("/api/turmas"),
  });
  const turmas: any[] = turmasData?.turmas ?? [];

  const { data: alunosData, isLoading: alunosLoading, refetch: refetchAlunos } = useQuery({
    queryKey: ["alunos-turma", turmaId],
    queryFn: () => fetchJSON(`/api/presencas/alunos-turma?turmaId=${turmaId}`),
    enabled: !!turmaId,
  });
  const alunos: any[] = alunosData?.alunos ?? [];

  const { data: presencasHoje } = useQuery({
    queryKey: ["presencas-hoje", turmaId, data],
    queryFn: () => fetchJSON(`/api/presencas?turmaId=${turmaId}&data=${data}`),
    enabled: !!turmaId && !!data,
  });
  const presExistentes: any[] = presencasHoje?.presencas ?? [];

  // Merge estado local com existentes
  const getPresente = (alunoId: number) => {
    if (alunoId in estadoLocal) return estadoLocal[alunoId];
    const ex = presExistentes.find(p => p.alunoId === alunoId);
    return ex ? ex.presente : true;
  };

  const toggle = (id: number) => {
    setEstadoLocal(prev => ({ ...prev, [id]: !getPresente(id) }));
  };

  const marcarTodos = (val: boolean) => {
    const novo: Record<number, boolean> = {};
    alunos.forEach(a => { novo[a.id] = val; });
    setEstadoLocal(novo);
  };

  const salvar = async () => {
    if (!turmaId || !data) return;
    setSaving(true);
    setSaveMsg("");
    const registos = alunos.map(a => ({ alunoId: a.id, presente: getPresente(a.id) }));
    const res = await fetch("/api/presencas/lote", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
      body: JSON.stringify({ turmaId: parseInt(turmaId), data, registos }),
    });
    setSaving(false);
    if (res.ok) {
      setSaveMsg("Presenças guardadas com sucesso!");
      qc.invalidateQueries({ queryKey: ["presencas-hoje", turmaId, data] });
      setTimeout(() => setSaveMsg(""), 3000);
    }
  };

  const { data: stats } = useQuery({
    queryKey: ["presencas-stats", turmaId],
    queryFn: () => fetchJSON(`/api/presencas/stats?turmaId=${turmaId}`),
    enabled: !!turmaId && tab === "stats",
  });

  const presentes = alunos.filter(a => getPresente(a.id)).length;
  const faltas = alunos.length - presentes;

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-main)" }}>
      {/* Header */}
      <div className="px-6 pt-6 pb-4">
        <div className="flex flex-col gap-1 mb-4">
          <h1 style={{ fontFamily: "Poppins", fontSize: "22px", fontWeight: 700, color: "#F1F5F9" }}>Controlo de Presenças</h1>
          <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>Registo diário de presenças por turma</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 rounded-xl w-fit" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
          {[
            { id: "registar", label: "Registar Presenças", icon: Users },
            { id: "stats", label: "Estatísticas", icon: BarChart3 },
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id as any)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg transition-all"
              style={{
                background: tab === t.id ? "#F97316" : "transparent",
                color: tab === t.id ? "#fff" : "var(--text-muted)",
                fontFamily: "Poppins", fontSize: "13px", fontWeight: 600, border: "none", cursor: "pointer",
              }}>
              <t.icon size={14} />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-6 pb-6">
        {/* Filtros comuns */}
        <div className="flex flex-wrap gap-3 mb-6">
          <div className="flex flex-col gap-1">
            <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>Turma</label>
            <select value={turmaId} onChange={e => { setTurmaId(e.target.value); setEstadoLocal({}); }}
              style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 14px", color: "#F1F5F9", fontSize: "13px", minWidth: 200 }}>
              <option value="">Selecionar turma...</option>
              {turmas.map(t => <option key={t.id} value={t.id}>{t.nome} — {t.nivel} {t.turno}</option>)}
            </select>
          </div>
          {tab === "registar" && (
            <div className="flex flex-col gap-1">
              <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>Data</label>
              <input type="date" value={data} onChange={e => { setData(e.target.value); setEstadoLocal({}); }}
                style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 14px", color: "#F1F5F9", fontSize: "13px" }} />
            </div>
          )}
        </div>

        {/* Tab: Registar */}
        {tab === "registar" && (
          <div>
            {!turmaId ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3 rounded-xl" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
                <CalendarDays size={48} style={{ color: "var(--text-muted)" }} />
                <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>Seleciona uma turma para registar presenças</p>
              </div>
            ) : alunosLoading ? (
              <div className="flex flex-col gap-2">
                {Array(6).fill(0).map((_, i) => <div key={i} className="skeleton h-14 w-full rounded-xl" />)}
              </div>
            ) : alunos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3 rounded-xl" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
                <Users size={48} style={{ color: "var(--text-muted)" }} />
                <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>Nenhum aluno encontrado nesta turma</p>
              </div>
            ) : (
              <div>
                {/* Summary bar */}
                <div className="flex items-center justify-between mb-4 p-4 rounded-xl" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
                  <div className="flex gap-4">
                    <span className="flex items-center gap-2" style={{ fontSize: "13px", color: "#34D399" }}>
                      <CheckCircle2 size={15} /> {presentes} presentes
                    </span>
                    <span className="flex items-center gap-2" style={{ fontSize: "13px", color: "#FCA5A5" }}>
                      <XCircle size={15} /> {faltas} faltas
                    </span>
                    <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>{alunos.length} total</span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => marcarTodos(true)}
                      style={{ padding: "5px 14px", borderRadius: 6, border: "1px solid #34D399", background: "rgba(16,185,129,0.08)", color: "#34D399", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}>
                      Todos Presentes
                    </button>
                    <button onClick={() => marcarTodos(false)}
                      style={{ padding: "5px 14px", borderRadius: 6, border: "1px solid #EF4444", background: "rgba(239,68,68,0.08)", color: "#FCA5A5", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}>
                      Todos Faltosos
                    </button>
                  </div>
                </div>

                {/* Alunos list */}
                <div className="flex flex-col gap-2 mb-4">
                  {alunos.map((aluno, i) => {
                    const presente = getPresente(aluno.id);
                    return (
                      <div key={aluno.id} onClick={() => toggle(aluno.id)}
                        className="flex items-center justify-between p-4 rounded-xl cursor-pointer transition-all"
                        style={{
                          background: presente ? "rgba(16,185,129,0.05)" : "rgba(239,68,68,0.05)",
                          border: `1px solid ${presente ? "rgba(16,185,129,0.2)" : "rgba(239,68,68,0.2)"}`,
                        }}>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center justify-center rounded-full"
                            style={{ width: 36, height: 36, background: presente ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.12)", fontFamily: "Poppins", fontWeight: 700, fontSize: "14px", color: presente ? "#34D399" : "#FCA5A5" }}>
                            {i + 1}
                          </div>
                          <div>
                            <p style={{ fontFamily: "Poppins", fontSize: "14px", fontWeight: 600, color: "#F1F5F9" }}>
                              {aluno.nome} {aluno.apelido}
                            </p>
                            <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>Nº {aluno.numeroCaderneta ?? aluno.id}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span style={{ fontSize: "12px", fontWeight: 600, color: presente ? "#34D399" : "#FCA5A5" }}>
                            {presente ? "PRESENTE" : "FALTA"}
                          </span>
                          {presente
                            ? <CheckCircle2 size={22} style={{ color: "#34D399" }} />
                            : <XCircle size={22} style={{ color: "#EF4444" }} />
                          }
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Save button */}
                <div className="flex items-center gap-3">
                  <button onClick={salvar} disabled={saving}
                    className="flex items-center gap-2"
                    style={{ padding: "10px 24px", borderRadius: 10, background: "#F97316", color: "#fff", fontFamily: "Poppins", fontSize: "14px", fontWeight: 700, border: "none", cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.7 : 1 }}>
                    <Save size={15} />
                    {saving ? "A guardar..." : "Guardar Presenças"}
                  </button>
                  {saveMsg && (
                    <span className="flex items-center gap-1" style={{ color: "#34D399", fontSize: "13px", fontWeight: 600 }}>
                      <CheckCircle2 size={14} /> {saveMsg}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab: Estatísticas */}
        {tab === "stats" && (
          <div>
            {!turmaId ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3 rounded-xl" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
                <BarChart3 size={48} style={{ color: "var(--text-muted)" }} />
                <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>Seleciona uma turma para ver estatísticas</p>
              </div>
            ) : !stats ? (
              <div className="flex flex-col gap-2">{Array(3).fill(0).map((_, i) => <div key={i} className="skeleton h-24 w-full rounded-xl" />)}</div>
            ) : (
              <div className="flex flex-col gap-6">
                {/* KPIs */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: "Taxa de Presença", value: `${stats.percentagem ?? 0}%`, color: "#10B981", icon: CheckCircle2 },
                    { label: "Total Registos", value: stats.total ?? 0, color: "#3B82F6", icon: Users },
                    { label: "Faltas", value: stats.faltas ?? 0, color: "#EF4444", icon: XCircle },
                    { label: "Faltas Justificadas", value: stats.faltasJustificadas ?? 0, color: "#F59E0B", icon: AlertCircle },
                  ].map(k => (
                    <div key={k.label} className="rounded-xl p-4" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
                      <div className="flex items-center justify-between mb-2">
                        <p style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>{k.label}</p>
                        <div className="flex items-center justify-center rounded-lg" style={{ width: 28, height: 28, background: `${k.color}18` }}>
                          <k.icon size={13} style={{ color: k.color }} />
                        </div>
                      </div>
                      <p style={{ fontFamily: "Poppins", fontSize: "24px", fontWeight: 700, color: k.color }}>{k.value}</p>
                    </div>
                  ))}
                </div>

                {/* Gráfico por dia */}
                <div className="rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
                  <h3 style={{ fontFamily: "Poppins", fontSize: "14px", fontWeight: 600, color: "#F1F5F9", marginBottom: 20 }}>
                    Presenças por Dia (últimos 30 dias)
                  </h3>
                  {stats.porDia && stats.porDia.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <AreaChart data={stats.porDia} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                        <defs>
                          <linearGradient id="gradPres" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="gradTotal" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="data" tick={{ fill: "#94A3B8", fontSize: 11 }} tickFormatter={d => d.slice(5)} />
                        <YAxis tick={{ fill: "#94A3B8", fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#F1F5F9" }}
                          formatter={(val: any, name: any) => [val, name === "presentes" ? "Presentes" : "Total"]}
                        />
                        <Legend wrapperStyle={{ color: "#94A3B8", fontSize: 12 }} />
                        <Area type="monotone" dataKey="total" stroke="#3B82F6" fill="url(#gradTotal)" strokeWidth={2} name="total" />
                        <Area type="monotone" dataKey="presentes" stroke="#10B981" fill="url(#gradPres)" strokeWidth={2} name="presentes" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 gap-2">
                      <BarChart3 size={36} style={{ color: "var(--text-muted)" }} />
                      <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>Sem dados de presença para esta turma</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
