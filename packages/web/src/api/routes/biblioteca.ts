import { Hono } from "hono";
import { db } from "../database";
import { sql, eq } from "drizzle-orm";
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { requireAuth } from "../middleware/auth";

const livros = sqliteTable("biblioteca_livros", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  titulo: text("titulo").notNull(),
  autor: text("autor"),
  isbn: text("isbn"),
  categoria: text("categoria"),
  anoPublicacao: integer("ano_publicacao"),
  editora: text("editora"),
  totalExemplares: integer("total_exemplares").default(1),
  status: text("status").default("disponivel"),
  localizacao: text("localizacao"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`),
});

const emprestimos = sqliteTable("biblioteca_emprestimos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  livroId: integer("livro_id"),
  livroTitulo: text("livro_titulo"),
  alunoNome: text("aluno_nome"),
  dataEmprestimo: integer("data_emprestimo", { mode: "timestamp_ms" }).default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`),
  dataDevolucao: text("data_devolucao"),
  devolvido: integer("devolvido", { mode: "boolean" }).default(false),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`),
});

async function ensureTables() {
  await db.run(sql`CREATE TABLE IF NOT EXISTS biblioteca_livros (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo TEXT NOT NULL,
    autor TEXT,
    isbn TEXT,
    categoria TEXT,
    ano_publicacao INTEGER,
    editora TEXT,
    total_exemplares INTEGER DEFAULT 1,
    status TEXT DEFAULT 'disponivel',
    localizacao TEXT,
    created_at INTEGER DEFAULT (cast(unixepoch('subsecond') * 1000 as integer))
  )`);
  await db.run(sql`CREATE TABLE IF NOT EXISTS biblioteca_emprestimos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    livro_id INTEGER,
    livro_titulo TEXT,
    aluno_nome TEXT,
    data_emprestimo INTEGER DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)),
    data_devolucao TEXT,
    devolvido INTEGER DEFAULT 0,
    created_at INTEGER DEFAULT (cast(unixepoch('subsecond') * 1000 as integer))
  )`);
}

ensureTables().catch(console.error);

export const biblioteca = new Hono()
  .get("/livros", requireAuth, async (c) => {
    const rows = await db.select().from(livros).orderBy(sql`created_at DESC`);
    return c.json({ livros: rows }, 200);
  })
  .post("/livros", requireAuth, async (c) => {
    const body = await c.req.json();
    const [row] = await db.insert(livros).values(body).returning();
    return c.json({ livro: row }, 201);
  })
  .put("/livros/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json();
    const { id: _id, createdAt: _c, ...data } = body;
    const [row] = await db.update(livros).set(data).where(eq(livros.id, id)).returning();
    return c.json({ livro: row }, 200);
  })
  .get("/emprestimos", requireAuth, async (c) => {
    const rows = await db.select().from(emprestimos).orderBy(sql`created_at DESC`);
    return c.json({ emprestimos: rows }, 200);
  })
  .post("/emprestimos", requireAuth, async (c) => {
    const body = await c.req.json();
    // Get livro title
    let livroTitulo = "";
    if (body.livroId) {
      const [livro] = await db.select({ titulo: livros.titulo }).from(livros).where(eq(livros.id, parseInt(body.livroId)));
      livroTitulo = livro?.titulo ?? "";
      // Mark as emprestado
      await db.update(livros).set({ status: "emprestado" }).where(eq(livros.id, parseInt(body.livroId)));
    }
    const [row] = await db.insert(emprestimos).values({ ...body, livroTitulo, livroId: parseInt(body.livroId) }).returning();
    return c.json({ emprestimo: row }, 201);
  })
  .put("/emprestimos/:id/devolver", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    const [emp] = await db.update(emprestimos).set({ devolvido: true }).where(eq(emprestimos.id, id)).returning();
    // Mark livro as disponivel
    if (emp?.livroId) {
      await db.update(livros).set({ status: "disponivel" }).where(eq(livros.id, emp.livroId));
    }
    return c.json({ emprestimo: emp }, 200);
  });
