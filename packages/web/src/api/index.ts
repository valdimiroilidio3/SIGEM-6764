import { Hono } from 'hono';
import { cors } from "hono/cors";
import { auth } from "./auth";
import { authMiddleware } from "./middleware/auth";
import { dashboard } from "./routes/dashboard";
import { alunos } from "./routes/alunos";
import { professores } from "./routes/professores";
import { escolas } from "./routes/escolas";
import { turmas } from "./routes/turmas";
import { financeiro } from "./routes/financeiro";
import { comunicados } from "./routes/comunicados";
import { configuracoes } from "./routes/configuracoes";
import { academico } from "./routes/academico";
import { presencas } from "./routes/presencas";
import { rh } from "./routes/rh";
import { biblioteca } from "./routes/biblioteca";
import { inventario } from "./routes/inventario";
import { transporte } from "./routes/transporte";
import { elearning } from "./routes/elearning";
import { documentosRoute } from "./routes/documentos";

const app = new Hono()
  .use(cors({ origin: (origin) => origin ?? "*", credentials: true, exposeHeaders: ["set-auth-token"] }))
  .on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw))
  .basePath("api")
  .use("*", authMiddleware)
  .get("/health", (c) => c.json({ status: "ok" }, 200))
  .route("/dashboard", dashboard)
  .route("/alunos", alunos)
  .route("/professores", professores)
  .route("/escolas", escolas)
  .route("/turmas", turmas)
  .route("/financeiro", financeiro)
  .route("/comunicados", comunicados)
  .route("/configuracoes", configuracoes)
  .route("/academico", academico)
  .route("/presencas", presencas)
  .route("/rh", rh)
  .route("/biblioteca", biblioteca)
  .route("/inventario", inventario)
  .route("/transporte", transporte)
  .route("/elearning", elearning)
  .route("/documentos", documentosRoute);

export type AppType = typeof app;
export default app;
