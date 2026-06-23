import { Switch, Route, Redirect, useLocation } from "wouter";
import { useEffect } from "react";

// Pages
import LoginPage from "./pages/login";
import DashboardPage from "./pages/dashboard";
import AlunosPage from "./pages/alunos";
import ProfessoresPage from "./pages/professores";
import EscolasPage from "./pages/escolas";
import TurmasPage from "./pages/turmas";
import FinanceiroPage from "./pages/financeiro";
import ComunicacaoPage from "./pages/comunicacao";
import ConfiguracoesPage from "./pages/configuracoes";
import AcademicoPage from "./pages/academico";
import PresencasPage from "./pages/presencas";
import BIPage from "./pages/bi";
import RHPage from "./pages/rh";
import BibliotecaPage from "./pages/biblioteca";
import InventarioPage from "./pages/inventario";
import TransportePage from "./pages/transporte";
import ElearningPage from "./pages/elearning";
import DocumentosPage from "./pages/documentos";
import IAPage from "./pages/ia";

// Layout
import { DashboardLayout } from "./components/dashboard-layout";

// ─── Auth Guard ───────────────────────────────────────────────────────────────
function ProtectedRoute({ component: Component, ...props }: { component: React.ComponentType<any>; [key: string]: any }) {
  const token = localStorage.getItem("sigem_bearer_token");
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!token) navigate("/login");
  }, [token]);

  if (!token) return null;

  return (
    <DashboardLayout>
      <Component {...props} />
    </DashboardLayout>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <Switch>
      {/* Public */}
      <Route path="/login" component={LoginPage} />

      {/* Root redirect */}
      <Route path="/">
        <Redirect to="/dashboard" />
      </Route>

      {/* Core modules */}
      <Route path="/dashboard"><ProtectedRoute component={DashboardPage} /></Route>
      <Route path="/alunos"><ProtectedRoute component={AlunosPage} /></Route>
      <Route path="/professores"><ProtectedRoute component={ProfessoresPage} /></Route>
      <Route path="/escolas"><ProtectedRoute component={EscolasPage} /></Route>
      <Route path="/turmas"><ProtectedRoute component={TurmasPage} /></Route>
      <Route path="/financeiro"><ProtectedRoute component={FinanceiroPage} /></Route>
      <Route path="/comunicacao"><ProtectedRoute component={ComunicacaoPage} /></Route>
      <Route path="/academico"><ProtectedRoute component={AcademicoPage} /></Route>
      <Route path="/presencas"><ProtectedRoute component={PresencasPage} /></Route>
      <Route path="/bi"><ProtectedRoute component={BIPage} /></Route>
      <Route path="/configuracoes"><ProtectedRoute component={ConfiguracoesPage} /></Route>

      {/* Advanced modules */}
      <Route path="/rh"><ProtectedRoute component={RHPage} /></Route>
      <Route path="/biblioteca"><ProtectedRoute component={BibliotecaPage} /></Route>
      <Route path="/inventario"><ProtectedRoute component={InventarioPage} /></Route>
      <Route path="/transporte"><ProtectedRoute component={TransportePage} /></Route>
      <Route path="/elearning"><ProtectedRoute component={ElearningPage} /></Route>
      <Route path="/documentos"><ProtectedRoute component={DocumentosPage} /></Route>
      <Route path="/ia"><ProtectedRoute component={IAPage} /></Route>

      {/* 404 fallback */}
      <Route><Redirect to="/dashboard" /></Route>
    </Switch>
  );
}
