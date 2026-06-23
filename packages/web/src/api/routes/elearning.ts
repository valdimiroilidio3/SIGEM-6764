import { Hono } from "hono";
import { db } from "../database";
import { sql, eq } from "drizzle-orm";
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { requireAuth } from "../middleware/auth";

const cursos = sqliteTable("elearning_cursos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  titulo: text("titulo").notNull(),
  disciplina: text("disciplina"),
  nivel: text("nivel"),
  descricao: text("descricao"),
  duracao: text("duracao"),
  totalAulas: integer("total_aulas").default(1),
  tipo: text("tipo").default("aula"),
  professorNome: text("professor_nome"),
  linkConteudo: text("link_conteudo"),
  alunosInscritos: integer("alunos_inscritos").default(0),
  status: text("status").default("ativo"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`),
});

async function ensureTable() {
  await db.run(sql`CREATE TABLE IF NOT EXISTS elearning_cursos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo TEXT NOT NULL,
    disciplina TEXT,
    nivel TEXT,
    descricao TEXT,
    duracao TEXT,
    total_aulas INTEGER DEFAULT 1,
    tipo TEXT DEFAULT 'aula',
    professor_nome TEXT,
    link_conteudo TEXT,
    alunos_inscritos INTEGER DEFAULT 0,
    status TEXT DEFAULT 'ativo',
    created_at INTEGER DEFAULT (cast(unixepoch('subsecond') * 1000 as integer))
  )`);
}

ensureTable().catch(console.error);

export const elearning = new Hono()
  .get("/cursos", requireAuth, async (c) => {
    const rows = await db.select().from(cursos).orderBy(sql`created_at DESC`);
    return c.json({ cursos: rows }, 200);
  })
  .post("/cursos", requireAuth, async (c) => {
    const body = await c.req.json();
    const [row] = await db.insert(cursos).values(body).returning();
    return c.json({ curso: row }, 201);
  })
  .put("/cursos/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json();
    const { id: _id, createdAt: _c, ...data } = body;
    const [row] = await db.update(cursos).set(data).where(eq(cursos.id, id)).returning();
    return c.json({ curso: row }, 200);
  })
  .delete("/cursos/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    await db.delete(cursos).where(eq(cursos.id, id));
    return c.json({ ok: true }, 200);
  });
