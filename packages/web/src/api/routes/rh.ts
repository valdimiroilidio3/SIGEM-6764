import { Hono } from "hono";
import { db } from "../database";
import { sql, eq } from "drizzle-orm";
import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { requireAuth } from "../middleware/auth";

// Inline table definition (no migration needed — SQLite auto-create)
const funcionarios = sqliteTable("rh_funcionarios", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nome: text("nome").notNull(),
  apelido: text("apelido").notNull(),
  cargo: text("cargo"),
  departamento: text("departamento"),
  email: text("email"),
  telefone: text("telefone"),
  dataAdmissao: text("data_admissao"),
  salario: real("salario"),
  status: text("status").default("ativo"),
  formacao: text("formacao"),
  especializacao: text("especializacao"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`),
});

// Auto-create table
async function ensureTable() {
  await db.run(sql`CREATE TABLE IF NOT EXISTS rh_funcionarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    apelido TEXT NOT NULL,
    cargo TEXT,
    departamento TEXT,
    email TEXT,
    telefone TEXT,
    data_admissao TEXT,
    salario REAL,
    status TEXT DEFAULT 'ativo',
    formacao TEXT,
    especializacao TEXT,
    created_at INTEGER DEFAULT (cast(unixepoch('subsecond') * 1000 as integer))
  )`);
}

ensureTable().catch(console.error);

export const rh = new Hono()
  .get("/funcionarios", requireAuth, async (c) => {
    const rows = await db.select().from(funcionarios).orderBy(sql`created_at DESC`);
    return c.json({ funcionarios: rows }, 200);
  })
  .post("/funcionarios", requireAuth, async (c) => {
    const body = await c.req.json();
    const [row] = await db.insert(funcionarios).values(body).returning();
    return c.json({ funcionario: row }, 201);
  })
  .put("/funcionarios/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json();
    const { id: _id, createdAt: _c, ...data } = body;
    const [row] = await db.update(funcionarios).set(data).where(eq(funcionarios.id, id)).returning();
    return c.json({ funcionario: row }, 200);
  })
  .delete("/funcionarios/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    await db.delete(funcionarios).where(eq(funcionarios.id, id));
    return c.json({ ok: true }, 200);
  });
