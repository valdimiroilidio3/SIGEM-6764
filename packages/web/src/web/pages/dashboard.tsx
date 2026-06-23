import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { DashboardLayout } from "../components/dashboard-layout";
import {
  Users, GraduationCap, Building2, School,
  DollarSign, BookOpen, AlertCircle,
  ArrowUpRight, ArrowDownRight, TrendingUp
} from "lucide-react";
import { authClient } from "../lib/auth";
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";

function StatCard({
  label, value, icon: Icon, color, trend, trendValue, sub, loading
}: {
  label: string; value: string | number; icon: any; color: string;
  trend?: "up" | "down"; trendValue?: string; sub?: string; loading?: boolean;
}) {
  if (loading) {
    return (
      <div className="rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
        <div className="skeleton h-4 w-24 mb-3" />
        <div className="skeleton h-8 w-16 mb-2" />
        <div className="skeleton h-3 w-20" />
      </div>
    );
  }

  return (
    <div
      className="rounded-xl p-5 transition-all duration-200 hover:scale-[1.01]"
      style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
    >
      <div className="flex items-start justify-between mb-3">
        <p style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em" }}>
          {label}
        </p>
        <div
          className="flex items-center justify-center rounded-lg"
          style={{ width: 32, height: 32, background: `${color}18` }}
        >
          <Icon size={15} style={{ color }} />
        </div>
      </div>
      <p style={{ fontFamily: "Poppins", fontSize: "28px", fontWeight: 700, color: "#F1F5F9", lineHeight: 1, marginBottom: 6 }}>
        {typeof value === "number" ? value.toLocaleString("pt-MZ") : value}
      </p>
      {sub && (
        <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>{sub}</p>
      )}
      {trend && (
        <div className="flex items-center gap-1 mt-1">
          {trend === "up" ? (
            <ArrowUpRight size={12} style={{ color: "var(--green-500)" }} />
          ) : (
            <ArrowDownRight size={12} style={{ color: "var(--red-500)" }} />
          )}
          <span style={{ fontSize: "11px", color: trend === "up" ? "var(--green-500)" : "var(--red-500)" }}>
            {trendValue}
          </span>
          <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>vs mês passado</span>
        </div>
      )}
    </div>
  );
}

const chartTooltipStyle = {
  backgroundColor: "#1A1D26",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 8,
  fontSize: 12,
  color: "#F1F5F9",
};

export default function DashboardPage() {
  const { data: session } = authClient.useSession();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const res = await api.dashboard.stats.$get();
      return res.json();
    },
  });

  const { data: activity } = useQuery({
    queryKey: ["dashboard-activity"],
    queryFn: async () => {
      const res = await api.dashboard["recent-activity"].$get();
      return res.json();
    },
  });

  const { data: chartMatriculas } = useQuery({
    queryKey: ["chart-matriculas"],
    queryFn: async () => {
      const res = await (api.dashboard as any)["chart-matriculas"].$get();
      return res.json() as Promise<{ mes: string; matriculas: number }[]>;
    },
  });

  const { data: chartPropinas } = useQuery({
    queryKey: ["chart-propinas"],
    queryFn: async () => {
      const res = await (api.dashboard as any)["chart-propinas"].$get();
      return res.json() as Promise<{ mes: string; pagas: number; pendentes: number }[]>;
    },
  });

  const hora = new Date().getHours();
  const saudacao = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
  const primeiroNome = session?.user?.name?.split(" ")[0] ?? "Admin";

  return (
    <DashboardLayout>
      <div className="p-6 max-w-[1600px]">
        {/* Header */}
        <div className="mb-8">
          <h1 style={{ fontFamily: "Poppins", fontSize: "22px", fontWeight: 700, color: "#F1F5F9", marginBottom: 4 }}>
            {saudacao}, {primeiroNome} 👋
          </h1>
          <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
            Aqui está o resumo do sistema SIGEM — {new Date().toLocaleDateString("pt-MZ", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
          <StatCard
            label="Total Alunos"
            value={stats?.alunos ?? 0}
            icon={Users}
            color="#3B82F6"
            trend="up"
            trendValue="+3.2%"
            sub={`${stats?.matriculasAtivas ?? 0} matrículas ativas`}
            loading={isLoading}
          />
          <StatCard
            label="Professores"
            value={stats?.professores ?? 0}
            icon={GraduationCap}
            color="#10B981"
            trend="up"
            trendValue="+1.5%"
            loading={isLoading}
          />
          <StatCard
            label="Escolas"
            value={stats?.escolas ?? 0}
            icon={Building2}
            color="#8B5CF6"
            sub={`${stats?.turmas ?? 0} turmas ativas`}
            loading={isLoading}
          />
          <StatCard
            label="Propinas Pendentes"
            value={stats?.propinasPendentes ?? 0}
            icon={AlertCircle}
            color="#EF4444"
            trend="down"
            trendValue="-2.1%"
            sub="registos em atraso"
            loading={isLoading}
          />
        </div>

        {/* Second row: Receita + Matrículas */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
          <StatCard
            label="Receita Total (Propinas Pagas)"
            value={`MT ${Number(stats?.receitaTotal ?? 0).toLocaleString("pt-MZ")}`}
            icon={DollarSign}
            color="#F97316"
            trend="up"
            trendValue="+8.3%"
            sub={`${stats?.propinasPagas ?? 0} pagamentos processados`}
            loading={isLoading}
          />
          <StatCard
            label="Total Matrículas (2025)"
            value={stats?.matriculasAtivas ?? 0}
            icon={BookOpen}
            color="#60A5FA"
            trend="up"
            trendValue="+5%"
            loading={isLoading}
          />
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Matrículas por mês */}
          <div
            className="rounded-xl p-5"
            style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
          >
            <div className="flex items-center gap-2 mb-5">
              <TrendingUp size={16} style={{ color: "#3B82F6" }} />
              <h3 style={{ fontFamily: "Poppins", fontSize: "14px", fontWeight: 600, color: "#F1F5F9" }}>
                Matrículas por Mês
              </h3>
            </div>
            {!chartMatriculas?.length ? (
              <div className="flex items-center justify-center h-40">
                <div className="skeleton" style={{ width: "100%", height: 160, borderRadius: 8 }} />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={chartMatriculas} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorMatriculas" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={chartTooltipStyle} cursor={{ stroke: "rgba(255,255,255,0.05)" }} />
                  <Area
                    type="monotone"
                    dataKey="matriculas"
                    name="Matrículas"
                    stroke="#3B82F6"
                    strokeWidth={2}
                    fill="url(#colorMatriculas)"
                    dot={{ fill: "#3B82F6", r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Propinas pagas vs pendentes */}
          <div
            className="rounded-xl p-5"
            style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
          >
            <div className="flex items-center gap-2 mb-5">
              <DollarSign size={16} style={{ color: "#F97316" }} />
              <h3 style={{ fontFamily: "Poppins", fontSize: "14px", fontWeight: 600, color: "#F1F5F9" }}>
                Propinas — Pagas vs Pendentes (MT)
              </h3>
            </div>
            {!chartPropinas?.length ? (
              <div className="flex items-center justify-center h-40">
                <div className="skeleton" style={{ width: "100%", height: 160, borderRadius: 8 }} />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartPropinas} margin={{ top: 5, right: 10, left: -20, bottom: 0 }} barCategoryGap="30%">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    formatter={(value: number) => [`MT ${value.toLocaleString("pt-MZ")}`, ""]}
                    cursor={{ fill: "rgba(255,255,255,0.03)" }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: 11, color: "#64748B", paddingTop: 8 }}
                    iconSize={10}
                    iconType="circle"
                  />
                  <Bar dataKey="pagas" name="Pagas" fill="#10B981" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="pendentes" name="Pendentes" fill="#EF4444" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Bottom row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent students */}
          <div
            className="lg:col-span-2 rounded-xl p-5"
            style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 style={{ fontFamily: "Poppins", fontSize: "15px", fontWeight: 600, color: "#F1F5F9" }}>
                Alunos Recentes
              </h3>
              <a href="/alunos" style={{ fontSize: "12px", color: "var(--blue-400)", textDecoration: "none" }}>
                Ver todos →
              </a>
            </div>

            {!activity?.recentAlunos?.length ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2">
                <Users size={32} style={{ color: "var(--text-muted)" }} />
                <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>Nenhum aluno registado ainda</p>
              </div>
            ) : (
              <div className="flex flex-col gap-0">
                <div className="grid px-3 py-2 rounded mb-1" style={{ background: "var(--bg-surface)", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr" }}>
                  {["Nome", "Turma", "Classe", "Turno", "Estado"].map((h) => (
                    <span key={h} style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</span>
                  ))}
                </div>
                {activity.recentAlunos.map((aluno: any) => (
                  <div
                    key={aluno.id}
                    className="grid px-3 py-3 transition-colors hover:bg-white/[0.02]"
                    style={{ gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr", borderBottom: "1px solid var(--border-muted)" }}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="flex-shrink-0 flex items-center justify-center rounded-full text-xs font-bold"
                        style={{
                          width: 28, height: 28,
                          background: aluno.genero === "feminino" ? "rgba(236,72,153,0.15)" : "rgba(59,130,246,0.15)",
                          color: aluno.genero === "feminino" ? "#EC4899" : "#60A5FA",
                        }}
                      >
                        {aluno.nome?.[0]}{aluno.apelido?.[0]}
                      </div>
                      <span style={{ fontSize: "13px", color: "#F1F5F9", fontWeight: 500 }}>{aluno.nome} {aluno.apelido}</span>
                    </div>
                    <span style={{ fontSize: "13px", color: "var(--text-secondary)", alignSelf: "center" }}>{aluno.turma || "—"}</span>
                    <span style={{ fontSize: "13px", color: "var(--text-secondary)", alignSelf: "center" }}>{aluno.classe ? `${aluno.classe}ª` : "—"}</span>
                    <span style={{ fontSize: "13px", color: "var(--text-secondary)", alignSelf: "center", textTransform: "capitalize" }}>{aluno.turno || "—"}</span>
                    <span
                      className="inline-flex items-center px-2 py-0.5 rounded-full w-fit self-center"
                      style={{
                        fontSize: "11px",
                        background: aluno.status === "matriculado" ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
                        color: aluno.status === "matriculado" ? "#34D399" : "#FCA5A5",
                        fontWeight: 600
                      }}
                    >
                      {aluno.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Side panel */}
          <div className="flex flex-col gap-4">
            {/* Quick actions */}
            <div
              className="rounded-xl p-5"
              style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
            >
              <h3 style={{ fontFamily: "Poppins", fontSize: "14px", fontWeight: 600, color: "#F1F5F9", marginBottom: 12 }}>
                Acesso Rápido
              </h3>
              <div className="flex flex-col gap-2">
                {[
                  { label: "Novo Aluno", path: "/alunos", icon: Users, color: "#3B82F6" },
                  { label: "Nova Turma", path: "/turmas", icon: School, color: "#10B981" },
                  { label: "Registar Professor", path: "/professores", icon: GraduationCap, color: "#8B5CF6" },
                  { label: "Ver Financeiro", path: "/financeiro", icon: DollarSign, color: "#F97316" },
                ].map((item) => (
                  <a
                    key={item.path}
                    href={item.path}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all hover:scale-[1.01]"
                    style={{
                      background: "var(--bg-surface)",
                      border: "1px solid var(--border-muted)",
                      textDecoration: "none",
                      color: "#F1F5F9",
                    }}
                  >
                    <div
                      className="flex items-center justify-center rounded-md"
                      style={{ width: 28, height: 28, background: `${item.color}15` }}
                    >
                      <item.icon size={13} style={{ color: item.color }} />
                    </div>
                    <span style={{ fontSize: "13px", fontWeight: 500 }}>{item.label}</span>
                  </a>
                ))}
              </div>
            </div>

            {/* Comunicados */}
            <div
              className="rounded-xl p-5"
              style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 style={{ fontFamily: "Poppins", fontSize: "14px", fontWeight: 600, color: "#F1F5F9" }}>
                  Comunicados
                </h3>
                <a href="/comunicacao" style={{ fontSize: "11px", color: "var(--blue-400)", textDecoration: "none" }}>Ver →</a>
              </div>
              {!activity?.recentComunicados?.length ? (
                <p style={{ fontSize: "12px", color: "var(--text-muted)", textAlign: "center", padding: "16px 0" }}>
                  Sem comunicados recentes
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {activity.recentComunicados.slice(0, 4).map((c: any) => (
                    <div key={c.id} className="flex gap-2.5">
                      <div
                        className="flex-shrink-0 rounded-full mt-1.5"
                        style={{
                          width: 6, height: 6,
                          background: c.tipo === "urgente" ? "#EF4444" : c.tipo === "financeiro" ? "#F97316" : "#3B82F6"
                        }}
                      />
                      <div>
                        <p style={{ fontSize: "12px", color: "#F1F5F9", fontWeight: 500, marginBottom: 2 }}>{c.titulo}</p>
                        <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                          {c.tipo} · {c.createdAt ? new Date(c.createdAt).toLocaleDateString("pt-MZ") : "—"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
