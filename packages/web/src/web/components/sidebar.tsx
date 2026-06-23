import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, Users, GraduationCap, School, BookOpen,
  DollarSign, Bell, UserCheck, Library, Package, Bus,
  Monitor, FileText, BarChart2, Brain, LogOut, ChevronLeft,
  ChevronRight, Settings, Building2
} from "lucide-react";
import { authClient, clearToken } from "../lib/auth";
import { useState } from "react";

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Alunos", icon: Users, path: "/alunos" },
  { label: "Professores", icon: GraduationCap, path: "/professores" },
  { label: "Turmas", icon: School, path: "/turmas" },
  { label: "Académico", icon: BookOpen, path: "/academico" },
  { label: "Financeiro", icon: DollarSign, path: "/financeiro" },
  { label: "Presenças", icon: UserCheck, path: "/presencas" },
  { label: "Comunicação", icon: Bell, path: "/comunicacao" },
  { label: "Escolas", icon: Building2, path: "/escolas" },
];

const navSecondary = [
  { label: "Recursos Humanos", icon: Users, path: "/rh" },
  { label: "Biblioteca", icon: Library, path: "/biblioteca" },
  { label: "Inventário", icon: Package, path: "/inventario" },
  { label: "Transporte", icon: Bus, path: "/transporte" },
  { label: "E-Learning", icon: Monitor, path: "/elearning" },
  { label: "Documentos", icon: FileText, path: "/documentos" },
  { label: "BI & Analytics", icon: BarChart2, path: "/bi" },
  { label: "IA Educacional", icon: Brain, path: "/ia" },
];

export function Sidebar() {
  const [location] = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const handleSignOut = async () => {
    await authClient.signOut();
    clearToken();
    window.location.href = "/login";
  };

  const NavItem = ({ item }: { item: typeof navItems[0] }) => {
    const Icon = item.icon;
    const isActive = location === item.path || (item.path !== "/dashboard" && location.startsWith(item.path));

    return (
      <Link to={item.path}>
        <div
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-150 group relative"
          style={{
            background: isActive ? "rgba(29,78,216,0.15)" : "transparent",
            color: isActive ? "#60A5FA" : "#94A3B8",
            borderLeft: isActive ? "2px solid #1D4ED8" : "2px solid transparent",
          }}
        >
          <Icon size={16} style={{ flexShrink: 0, color: isActive ? "#3B82F6" : undefined }} />
          {!collapsed && (
            <span style={{ fontSize: "13px", fontWeight: isActive ? 600 : 400, fontFamily: "Inter" }}>
              {item.label}
            </span>
          )}
          {collapsed && (
            <div
              className="absolute left-full ml-2 px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 pointer-events-none z-50 whitespace-nowrap"
              style={{ background: "#1A2235", color: "#F1F5F9", border: "1px solid #1E2A3A", fontSize: "12px" }}
            >
              {item.label}
            </div>
          )}
        </div>
      </Link>
    );
  };

  return (
    <aside
      className="fixed left-0 top-0 h-screen flex flex-col z-30 transition-all duration-300"
      style={{
        width: collapsed ? "60px" : "240px",
        background: "var(--bg-sidebar)",
        borderRight: "1px solid var(--border)",
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b" style={{ borderColor: "var(--border)", minHeight: "64px" }}>
        <div
          className="flex items-center justify-center rounded-lg font-bold flex-shrink-0"
          style={{ width: 32, height: 32, background: "var(--blue-600)", fontSize: "13px", fontFamily: "Poppins", color: "#fff" }}
        >
          S
        </div>
        {!collapsed && (
          <div>
            <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: "15px", color: "#F1F5F9", lineHeight: 1 }}>SIGEM</div>
            <div style={{ fontSize: "10px", color: "var(--text-muted)", marginTop: 2, letterSpacing: "0.03em" }}>Gestão Escolar</div>
          </div>
        )}
      </div>

      {/* Nav */}
      <div className="flex-1 overflow-y-auto py-3 px-2" style={{ overflowX: "hidden" }}>
        <div className="flex flex-col gap-0.5">
          {navItems.map((item) => <NavItem key={item.path} item={item} />)}
        </div>

        {/* Divider */}
        <div className="my-3" style={{ height: 1, background: "var(--border-muted)" }} />

        {!collapsed && (
          <div style={{ fontSize: "10px", color: "var(--text-muted)", paddingLeft: "12px", marginBottom: "6px", letterSpacing: "0.08em", fontWeight: 600 }}>
            MÓDULOS AVANÇADOS
          </div>
        )}

        <div className="flex flex-col gap-0.5">
          {navSecondary.map((item) => <NavItem key={item.path} item={item} />)}
        </div>
      </div>

      {/* Bottom */}
      <div className="border-t p-2 flex flex-col gap-0.5" style={{ borderColor: "var(--border)" }}>
        <Link to="/configuracoes">
          <div
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer"
            style={{ color: "#94A3B8", fontSize: "13px" }}
          >
            <Settings size={16} style={{ flexShrink: 0 }} />
            {!collapsed && "Configurações"}
          </div>
        </Link>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer w-full text-left"
          style={{ color: "#EF4444", fontSize: "13px", background: "transparent", border: "none" }}
        >
          <LogOut size={16} style={{ flexShrink: 0 }} />
          {!collapsed && "Sair"}
        </button>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center justify-center p-2 rounded-lg mt-1"
          style={{ color: "#94A3B8", background: "transparent", border: "none", cursor: "pointer", width: "100%" }}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
    </aside>
  );
}
