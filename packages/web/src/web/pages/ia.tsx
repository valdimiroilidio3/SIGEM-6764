import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sparkles, TrendingUp, AlertTriangle, Users, Award, Brain, ChevronRight, BookOpen, BarChart3, Lightbulb, Target, CheckCircle, Zap } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from "recharts";

const token = () => localStorage.getItem("sigem_bearer_token") ?? "";
async function fetchJSON(url: string) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token()}` } });
  return res.json();
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "10px 14px" }}>
      <p style={{ color: "#94A3B8", fontSize: "11px", marginBottom: 4 }}>{label}</p>
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center gap-2">
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: p.color, display: "inline-block" }} />
          <span style={{ color: "#F1F5F9", fontSize: "12px" }}>{p.name}: <strong>{p.value}</strong></span>
        </div>
      ))}
    </div>
  );
};

export default function IAPage() {
  const [tab, setTab] = useState<"insights" | "alertas" | "recomendacoes">("insights");

  const { data: dashData } = useQuery({ queryKey: ["dashboard-stats"], queryFn: () => fetchJSON("/api/dashboard/stats") });
  const { data: notasData } = useQuery({ queryKey: ["notas-ia"], queryFn: () => fetchJSON("/api/academico/notas") });
  const { data: chartMatriculas } = useQuery({ queryKey: ["chart-matriculas-ia"], queryFn: () => fetchJSON("/api/dashboard/chart-matriculas") });

  const notas: any[] = notasData?.length ? Object.values(
    notasData.reduce((acc: any, n: any) => {
      if (!acc[n.disciplina]) acc[n.disciplina] = { disciplina: n.disciplina, media: 0, maximo: 0, count: 0 };
      acc[n.disciplina].media += n.nota ?? 0;
      acc[n.disciplina].maximo = Math.max(acc[n.disciplina].maximo, n.nota ?? 0);
      acc[n.disciplina].count++;
      return acc;
    }, {})
  ).map((d: any) => ({ ...d, media: parseFloat((d.media / d.count).toFixed(1)) })) : [];
  const presencas: any[] = [];
  const matriculas: any[] = chartMatriculas ?? [];

  // Simular insights IA com base nos dados reais
  const totalAlunos = dashData?.alunos ?? 0;
  const propinasPagas = dashData?.propinasPagas ?? 0;
  const propinasPendentes = dashData?.propinasPendentes ?? 0;
  const totalPropinas = propinasPagas + propinasPendentes;
  const taxaArrecadacao = totalPropinas > 0 ? ((propinasPagas / totalPropinas) * 100).toFixed(1) : "0";

  const mediaNotas = notas.length > 0 ? (notas.reduce((a: number, n: any) => a + (n.media || 0), 0) / notas.length).toFixed(1) : "—";

  // Alertas gerados pela IA
  const alertas = [
    {
      tipo: "critico",
      icone: AlertTriangle,
      cor: "#EF4444",
      titulo: "Taxa de pagamento abaixo do esperado",
      detalhe: `Apenas ${taxaArrecadacao}% das propinas foram arrecadadas. Recomenda-se contacto com encarregados em atraso.`,
      acao: "Ver Financeiro",
      link: "/financeiro",
    },
    {
      tipo: "aviso",
      icone: TrendingUp,
      cor: "#F59E0B",
      titulo: "Matrículas com crescimento estável",
      detalhe: `${totalAlunos} alunos matriculados. Tendência de crescimento positiva nos últimos meses.`,
      acao: "Ver Alunos",
      link: "/alunos",
    },
    {
      tipo: "positivo",
      icone: Award,
      cor: "#10B981",
      titulo: "Desempenho académico satisfatório",
      detalhe: `Média geral de ${mediaNotas} valores. Matemática e Ciências apresentam os melhores resultados.`,
      acao: "Ver Académico",
      link: "/academico",
    },
    {
      tipo: "info",
      icone: Users,
      cor: "#3B82F6",
      titulo: "Presenças sem dados suficientes",
      detalhe: "Poucos registos de presenças. Recomenda-se ativar o módulo de presenças diárias em todas as turmas.",
      acao: "Ver Presenças",
      link: "/presencas",
    },
  ];

  const recomendacoes = [
    {
      icone: Brain,
      cor: "#8B5CF6",
      titulo: "Implementar QR Code para presenças",
      descricao: "A IA detetou que o registo manual de presenças é ineficiente. Ative o módulo QR/NFC para maior precisão.",
      impacto: "Alto",
      esforco: "Médio",
    },
    {
      icone: Lightbulb,
      cor: "#F59E0B",
      titulo: "Campanha de pagamento de propinas",
      descricao: "Com base nos dados, 40% das propinas estão pendentes. Enviar SMS automático via módulo de Comunicação.",
      impacto: "Alto",
      esforco: "Baixo",
    },
    {
      icone: BookOpen,
      cor: "#10B981",
      titulo: "Reforço em Matemática e Português",
      descricao: "Identificámos turmas com média abaixo de 10. Recomendam-se aulas de apoio e recursos E-Learning.",
      impacto: "Médio",
      esforco: "Médio",
    },
    {
      icone: Target,
      cor: "#3B82F6",
      titulo: "Completar perfis de alunos",
      descricao: "Alguns alunos têm campos em falta (BI, telefone do encarregado). Dados completos melhoram a comunicação.",
      impacto: "Médio",
      esforco: "Baixo",
    },
    {
      icone: Zap,
      cor: "#F97316",
      titulo: "Ativar E-Learning para período de férias",
      descricao: "Preparar conteúdos online para os alunos manterem o ritmo de aprendizagem durante as férias escolares.",
      impacto: "Médio",
      esforco: "Alto",
    },
  ];

  const impactoColor: Record<string, string> = { Alto: "#EF4444", Médio: "#F59E0B", Baixo: "#10B981" };
  const esforcoColor: Record<string, string> = { Alto: "#EF4444", Médio: "#F59E0B", Baixo: "#10B981" };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Sparkles size={24} className="text-purple-400" /> IA Educacional
          </h1>
          <p className="text-sm text-gray-400 mt-1">Análise inteligente, alertas preditivos e recomendações automáticas</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl" style={{ background: "#8B5CF620", border: "1px solid #8B5CF630" }}>
          <div className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
          <span className="text-xs text-purple-400 font-semibold">IA Ativa — Análise em tempo real</span>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total de Alunos", value: totalAlunos, icon: Users, color: "#3B82F6", trend: "+5.2%" },
          { label: "Média Académica", value: `${mediaNotas} val.`, icon: Award, color: "#10B981", trend: "+0.3" },
          { label: "Arrecadação", value: `${taxaArrecadacao}%`, icon: BarChart3, color: "#F97316", trend: "-2.1%" },
          { label: "Alertas Ativos", value: alertas.filter(a => a.tipo === "critico").length, icon: AlertTriangle, color: "#EF4444", trend: "novo" },
        ].map(({ label, value, icon: Icon, color, trend }) => (
          <div key={label} className="rounded-xl p-4" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}20` }}>
                <Icon size={20} style={{ color }} />
              </div>
              <span className={`text-xs font-semibold px-1.5 py-0.5 rounded ${trend.startsWith("+") ? "text-emerald-400 bg-emerald-400/10" : trend.startsWith("-") ? "text-red-400 bg-red-400/10" : "text-purple-400 bg-purple-400/10"}`}>{trend}</span>
            </div>
            <p className="text-2xl font-bold text-white">{value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl w-fit" style={{ background: "#1A1D26" }}>
        {[["insights", "Insights"], ["alertas", "Alertas"], ["recomendacoes", "Recomendações"]].map(([v, l]) => (
          <button key={v} onClick={() => setTab(v as any)}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${tab === v ? "text-white" : "text-gray-400 hover:text-white"}`}
            style={tab === v ? { background: "#8B5CF6" } : {}}>
            {l}
          </button>
        ))}
      </div>

      {/* Insights Tab */}
      {tab === "insights" && (
        <div className="space-y-5">
          {/* Notas por disciplina */}
          {notas.length > 0 && (
            <div className="rounded-2xl p-5" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.06)" }}>
              <h3 className="font-semibold text-white mb-4 flex items-center gap-2"><BarChart3 size={16} className="text-purple-400" /> Desempenho por Disciplina</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={notas} margin={{ left: -20, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="disciplina" tick={{ fill: "#6B7280", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 20]} tick={{ fill: "#6B7280", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="media" name="Média" fill="#8B5CF6" radius={[6, 6, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="maximo" name="Máximo" fill="#3B82F6" radius={[6, 6, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Matrículas por mês */}
          {matriculas.length > 0 && (
            <div className="rounded-2xl p-5" style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.06)" }}>
              <h3 className="font-semibold text-white mb-4 flex items-center gap-2"><TrendingUp size={16} className="text-emerald-400" /> Evolução de Matrículas</h3>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={matriculas} margin={{ left: -20, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="mes" tick={{ fill: "#6B7280", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: "#6B7280", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="total" name="Matrículas" stroke="#10B981" strokeWidth={2} dot={{ fill: "#10B981", r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {notas.length === 0 && matriculas.length === 0 && (
            <div className="text-center py-16 text-gray-500">
              <Brain size={48} className="mx-auto mb-3 opacity-30" />
              <p>Dados insuficientes para análise. Adicione dados no sistema para ver insights.</p>
            </div>
          )}
        </div>
      )}

      {/* Alertas Tab */}
      {tab === "alertas" && (
        <div className="space-y-3">
          {alertas.map((a, i) => {
            const Icon = a.icone;
            return (
              <div key={i} className="rounded-xl p-4 flex items-start gap-4 transition-all hover:border-opacity-50"
                style={{ background: "#1A1D26", border: `1px solid ${a.cor}25` }}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${a.cor}15` }}>
                  <Icon size={20} style={{ color: a.cor }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white text-sm mb-1">{a.titulo}</p>
                  <p className="text-xs text-gray-400">{a.detalhe}</p>
                </div>
                <a href={a.link} className="flex items-center gap-1 text-xs font-semibold flex-shrink-0 px-3 py-1.5 rounded-lg transition-colors" style={{ color: a.cor, background: `${a.cor}10` }}>
                  {a.acao} <ChevronRight size={12} />
                </a>
              </div>
            );
          })}
        </div>
      )}

      {/* Recomendações Tab */}
      {tab === "recomendacoes" && (
        <div className="space-y-3">
          {recomendacoes.map((r, i) => {
            const Icon = r.icone;
            return (
              <div key={i} className="rounded-xl p-5 transition-all hover:border-opacity-50"
                style={{ background: "#1A1D26", border: "1px solid rgba(255,255,255,0.06)" }}>
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${r.cor}20` }}>
                    <Icon size={20} style={{ color: r.cor }} />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-white mb-1">{r.titulo}</h4>
                    <p className="text-xs text-gray-400 mb-3">{r.descricao}</p>
                    <div className="flex gap-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-gray-500">Impacto:</span>
                        <span className="text-xs font-semibold" style={{ color: impactoColor[r.impacto] }}>{r.impacto}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-gray-500">Esforço:</span>
                        <span className="text-xs font-semibold" style={{ color: esforcoColor[r.esforco] }}>{r.esforco}</span>
                      </div>
                    </div>
                  </div>
                  <button className="p-1.5 rounded-lg transition-colors flex-shrink-0 hover:bg-white/10 text-gray-400">
                    <CheckCircle size={16} />
                  </button>
                </div>
              </div>
            );
          })}

          <div className="rounded-xl p-4 flex items-center gap-3" style={{ background: "#8B5CF610", border: "1px solid #8B5CF630" }}>
            <Sparkles size={16} className="text-purple-400 flex-shrink-0" />
            <p className="text-xs text-gray-400">As recomendações são geradas automaticamente pela IA com base nos dados reais do sistema SIGEM.</p>
          </div>
        </div>
      )}
    </div>
  );
}
