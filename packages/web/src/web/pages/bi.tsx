import { useQuery } from "@tanstack/react-query";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { TrendingUp, DollarSign, Users, BarChart3, BookOpen, Award } from "lucide-react";

const token = () => localStorage.getItem("sigem_bearer_token") ?? "";
async function fetchJSON(url: string) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token()}` } });
  return res.json();
}
function formatMZN(val: number) {
  return `${Number(val).toLocaleString("pt-MZ", { minimumFractionDigits: 0 })} MZN`;
}

const COLORS_PIE = ["#10B981", "#EF4444", "#F59E0B"];
const MESES = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "10px 14px" }}>
      <p style={{ color: "#94A3B8", fontSize: "11px", marginBottom: 6 }}>{label}</p>
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center gap-2">
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: p.color, display: "inline-block" }} />
          <span style={{ color: "#F1F5F9", fontSize: "12px" }}>{p.name}: <strong>{typeof p.value === "number" && p.value > 10000 ? formatMZN(p.value) : p.value}</strong></span>
        </div>
      ))}
    </div>
  );
};

export default function BIPage() {
  const { data: stats } = useQuery({ queryKey: ["dash-stats"], queryFn: () => fetchJSON("/api/dashboard/stats") });
  const { data: chartMatriculas } = useQuery({ queryKey: ["chart-matriculas"], queryFn: () => fetchJSON("/api/dashboard/chart-matriculas") });
  const { data: chartPropinas } = useQuery({ queryKey: ["chart-propinas"], queryFn: () => fetchJSON("/api/dashboard/chart-propinas") });
  const { data: notasData } = useQuery({ queryKey: ["notas-bi"], queryFn: () => fetchJSON("/api/academico/notas") });

  // Calcular média de notas por disciplina
  const notas: any[] = notasData?.notas ?? [];
  const porDisciplina: Record<string, number[]> = {};
  notas.forEach(n => {
    if (!porDisciplina[n.disciplina]) porDisciplina[n.disciplina] = [];
    if (n.nota !== null) porDisciplina[n.disciplina].push(n.nota);
  });
  const mediasPorDisciplina = Object.entries(porDisciplina).map(([d, vals]) => ({
    disciplina: d.length > 10 ? d.slice(0, 10) + "…" : d,
    media: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10 : 0,
  })).sort((a, b) => b.media - a.media).slice(0, 8);

  // Distribuição notas
  const distNotas = [
    { label: "Excelente (≥16)", count: notas.filter(n => n.nota >= 16).length, color: "#10B981" },
    { label: "Suficiente (10-15)", count: notas.filter(n => n.nota >= 10 && n.nota < 16).length, color: "#3B82F6" },
    { label: "Negativa (<10)", count: notas.filter(n => n.nota < 10 && n.nota !== null).length, color: "#EF4444" },
  ];

  // Propinas totais para pie
  const totalPago = chartPropinas?.reduce((a: number, b: any) => a + b.pagas, 0) ?? 0;
  const totalPend = chartPropinas?.reduce((a: number, b: any) => a + b.pendentes, 0) ?? 0;
  const piePropinas = [
    { name: "Pagas", value: totalPago },
    { name: "Pendentes", value: totalPend },
  ];
  const PIE_COLORS = ["#10B981", "#EF4444"];

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-main)" }}>
      {/* Header */}
      <div className="px-6 pt-6 pb-4">
        <h1 style={{ fontFamily: "Poppins", fontSize: "22px", fontWeight: 700, color: "#F1F5F9" }}>Business Intelligence</h1>
        <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>Dashboards analíticos, métricas e relatórios nacionais</p>
      </div>

      <div className="px-6 pb-6 animate-fade-in-up">
        {/* KPIs topo */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Total Alunos", value: stats?.alunos ?? "—", icon: Users, color: "#3B82F6" },
            { label: "Receita Total", value: stats?.receitaTotal ? formatMZN(Number(stats.receitaTotal)) : "—", icon: DollarSign, color: "#10B981" },
            { label: "Propinas Pendentes", value: stats?.propinasPendentes ?? "—", icon: TrendingUp, color: "#EF4444" },
            { label: "Matrículas Ativas", value: stats?.matriculasAtivas ?? "—", icon: Award, color: "#F97316" },
          ].map(k => (
            <div key={k.label} className="rounded-xl p-4" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
              <div className="flex items-center justify-between mb-2">
                <p style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{k.label}</p>
                <div className="flex items-center justify-center rounded-lg" style={{ width: 30, height: 30, background: `${k.color}18` }}>
                  <k.icon size={14} style={{ color: k.color }} />
                </div>
              </div>
              <p style={{ fontFamily: "Poppins", fontSize: "20px", fontWeight: 700, color: "#F1F5F9" }}>{k.value}</p>
            </div>
          ))}
        </div>

        {/* Row 1: Matrículas por mês + Propinas pagas vs pendentes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
          {/* Matrículas por mês */}
          <div className="rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <div className="flex items-center gap-2 mb-4">
              <div style={{ width: 30, height: 30, borderRadius: 8, background: "rgba(59,130,246,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <TrendingUp size={14} style={{ color: "#3B82F6" }} />
              </div>
              <div>
                <h3 style={{ fontFamily: "Poppins", fontSize: "14px", fontWeight: 600, color: "#F1F5F9" }}>Matrículas por Mês</h3>
                <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>Evolução mensal</p>
              </div>
            </div>
            {!chartMatriculas ? (
              <div className="skeleton h-48 w-full rounded-lg" />
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={chartMatriculas} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="gradMat" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="mes" tick={{ fill: "#94A3B8", fontSize: 11 }} />
                  <YAxis tick={{ fill: "#94A3B8", fontSize: 11 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="matriculas" stroke="#3B82F6" fill="url(#gradMat)" strokeWidth={2} name="Matrículas" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Propinas pagas vs pendentes */}
          <div className="rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <div className="flex items-center gap-2 mb-4">
              <div style={{ width: 30, height: 30, borderRadius: 8, background: "rgba(249,115,22,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <DollarSign size={14} style={{ color: "#F97316" }} />
              </div>
              <div>
                <h3 style={{ fontFamily: "Poppins", fontSize: "14px", fontWeight: 600, color: "#F1F5F9" }}>Propinas — 2025</h3>
                <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>Pagas vs Pendentes por mês</p>
              </div>
            </div>
            {!chartPropinas ? (
              <div className="skeleton h-48 w-full rounded-lg" />
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartPropinas} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="mes" tick={{ fill: "#94A3B8", fontSize: 10 }} />
                  <YAxis tick={{ fill: "#94A3B8", fontSize: 10 }} tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}k` : String(v)} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ color: "#94A3B8", fontSize: 12 }} />
                  <Bar dataKey="pagas" name="Pagas" fill="#10B981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pendentes" name="Pendentes" fill="#EF4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Row 2: Médias por disciplina + Distribuição notas + Pie propinas */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">
          {/* Médias por disciplina */}
          <div className="md:col-span-2 rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <div className="flex items-center gap-2 mb-4">
              <div style={{ width: 30, height: 30, borderRadius: 8, background: "rgba(168,85,247,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <BookOpen size={14} style={{ color: "#A855F7" }} />
              </div>
              <div>
                <h3 style={{ fontFamily: "Poppins", fontSize: "14px", fontWeight: 600, color: "#F1F5F9" }}>Média por Disciplina</h3>
                <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>Top 8 disciplinas</p>
              </div>
            </div>
            {mediasPorDisciplina.length === 0 ? (
              <div className="skeleton h-48 w-full rounded-lg" />
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={mediasPorDisciplina} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis type="number" domain={[0, 20]} tick={{ fill: "#94A3B8", fontSize: 11 }} />
                  <YAxis dataKey="disciplina" type="category" tick={{ fill: "#94A3B8", fontSize: 11 }} width={90} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="media" name="Média" radius={[0, 4, 4, 0]}
                    fill="url(#gradDisc)">
                    {mediasPorDisciplina.map((entry, index) => (
                      <Cell key={index} fill={entry.media >= 14 ? "#10B981" : entry.media >= 10 ? "#3B82F6" : "#EF4444"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Pie: distribuição propinas */}
          <div className="rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <div className="flex items-center gap-2 mb-4">
              <div style={{ width: 30, height: 30, borderRadius: 8, background: "rgba(16,185,129,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <BarChart3 size={14} style={{ color: "#10B981" }} />
              </div>
              <div>
                <h3 style={{ fontFamily: "Poppins", fontSize: "14px", fontWeight: 600, color: "#F1F5F9" }}>Propinas</h3>
                <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>Distribuição total 2025</p>
              </div>
            </div>
            {!chartPropinas ? (
              <div className="skeleton h-48 w-full rounded-lg" />
            ) : (
              <>
                <ResponsiveContainer width="100%" height={170}>
                  <PieChart>
                    <Pie data={piePropinas} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value">
                      {piePropinas.map((_, index) => (
                        <Cell key={index} fill={PIE_COLORS[index]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: any) => formatMZN(Number(val))} contentStyle={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#F1F5F9" }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-col gap-2 mt-2">
                  {piePropinas.map((p, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <span className="flex items-center gap-2" style={{ fontSize: "12px", color: "#94A3B8" }}>
                        <span style={{ width: 10, height: 10, borderRadius: "50%", background: PIE_COLORS[i], display: "inline-block" }} />
                        {p.name}
                      </span>
                      <span style={{ fontSize: "12px", color: "#F1F5F9", fontWeight: 600 }}>{formatMZN(p.value)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Row 3: Distribuição de notas */}
        <div className="rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
          <div className="flex items-center gap-2 mb-5">
            <div style={{ width: 30, height: 30, borderRadius: 8, background: "rgba(245,158,11,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Award size={14} style={{ color: "#F59E0B" }} />
            </div>
            <div>
              <h3 style={{ fontFamily: "Poppins", fontSize: "14px", fontWeight: 600, color: "#F1F5F9" }}>Distribuição de Notas</h3>
              <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>Por faixa de desempenho</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {distNotas.map(d => {
              const total = notas.length;
              const pct = total ? Math.round(d.count / total * 100) : 0;
              return (
                <div key={d.label} className="flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <span style={{ fontSize: "12px", color: "#94A3B8" }}>{d.label}</span>
                    <span style={{ fontSize: "12px", fontWeight: 700, color: d.color }}>{pct}%</span>
                  </div>
                  <div style={{ height: 6, borderRadius: 999, background: "rgba(255,255,255,0.06)" }}>
                    <div style={{ height: "100%", borderRadius: 999, background: d.color, width: `${pct}%`, transition: "width 0.8s ease" }} />
                  </div>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{d.count} alunos</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
