import { Hono } from "hono";
import { db } from "../database";
import { sql, eq } from "drizzle-orm";
import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { requireAuth } from "../middleware/auth";

const items = sqliteTable("inventario_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nome: text("nome").notNull(),
  codigo: text("codigo"),
  categoria: text("categoria"),
  quantidade: integer("quantidade").default(1),
  quantidadeMinima: integer("quantidade_minima").default(1),
  localizacao: text("localizacao"),
  estado: text("estado").default("bom"),
  valorUnitario: real("valor_unitario"),
  fornecedor: text("fornecedor"),
  dataAquisicao: text("data_aquisicao"),
  observacoes: text("observacoes"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`),
});

async function ensureTable() {
  await db.run(sql`CREATE TABLE IF NOT EXISTS inventario_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    codigo TEXT,
    categoria TEXT,
    quantidade INTEGER DEFAULT 1,
    quantidade_minima INTEGER DEFAULT 1,
    localizacao TEXT,
    estado TEXT DEFAULT 'bom',
    valor_unitario REAL,
    fornecedor TEXT,
    data_aquisicao TEXT,
    observacoes TEXT,
    created_at INTEGER DEFAULT (cast(unixepoch('subsecond') * 1000 as integer))
  )`);
}

ensureTable().catch(console.error);

export const inventario = new Hono()
  .get("/items", requireAuth, async (c) => {
    const rows = await db.select().from(items).orderBy(sql`created_at DESC`);
    return c.json({ items: rows }, 200);
  })
  .post("/items", requireAuth, async (c) => {
    const body = await c.req.json();
    const [row] = await db.insert(items).values(body).returning();
    return c.json({ item: row }, 201);
  })
  .put("/items/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json();
    const { id: _id, createdAt: _c, ...data } = body;
    const [row] = await db.update(items).set(data).where(eq(items.id, id)).returning();
    return c.json({ item: row }, 200);
  })
  .delete("/items/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    await db.delete(items).where(eq(items.id, id));
    return c.json({ ok: true }, 200);
  });
