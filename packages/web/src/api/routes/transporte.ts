import { Hono } from "hono";
import { db } from "../database";
import { sql, eq } from "drizzle-orm";
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { requireAuth } from "../middleware/auth";

const veiculos = sqliteTable("transporte_veiculos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  matricula: text("matricula").notNull(),
  modelo: text("modelo"),
  capacidade: integer("capacidade").default(30),
  motorista: text("motorista"),
  telefoneMotorista: text("telefone_motorista"),
  rota: text("rota"),
  horarioIda: text("horario_ida"),
  horarioVolta: text("horario_volta"),
  status: text("status").default("ativo"),
  observacoes: text("observacoes"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`),
});

const rotas = sqliteTable("transporte_rotas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nome: text("nome").notNull(),
  descricao: text("descricao"),
  paragens: text("paragens"),
  distanciaKm: text("distancia_km"),
  veiculoId: integer("veiculo_id"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`),
});

async function ensureTables() {
  await db.run(sql`CREATE TABLE IF NOT EXISTS transporte_veiculos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    matricula TEXT NOT NULL,
    modelo TEXT,
    capacidade INTEGER DEFAULT 30,
    motorista TEXT,
    telefone_motorista TEXT,
    rota TEXT,
    horario_ida TEXT,
    horario_volta TEXT,
    status TEXT DEFAULT 'ativo',
    observacoes TEXT,
    created_at INTEGER DEFAULT (cast(unixepoch('subsecond') * 1000 as integer))
  )`);
  await db.run(sql`CREATE TABLE IF NOT EXISTS transporte_rotas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    descricao TEXT,
    paragens TEXT,
    distancia_km TEXT,
    veiculo_id INTEGER,
    created_at INTEGER DEFAULT (cast(unixepoch('subsecond') * 1000 as integer))
  )`);
}

ensureTables().catch(console.error);

export const transporte = new Hono()
  .get("/veiculos", requireAuth, async (c) => {
    const rows = await db.select().from(veiculos).orderBy(sql`created_at DESC`);
    return c.json({ veiculos: rows }, 200);
  })
  .post("/veiculos", requireAuth, async (c) => {
    const body = await c.req.json();
    const [row] = await db.insert(veiculos).values(body).returning();
    return c.json({ veiculo: row }, 201);
  })
  .put("/veiculos/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json();
    const { id: _id, createdAt: _c, ...data } = body;
    const [row] = await db.update(veiculos).set(data).where(eq(veiculos.id, id)).returning();
    return c.json({ veiculo: row }, 200);
  })
  .get("/rotas", requireAuth, async (c) => {
    const rows = await db.select().from(rotas).orderBy(sql`created_at DESC`);
    return c.json({ rotas: rows }, 200);
  })
  .post("/rotas", requireAuth, async (c) => {
    const body = await c.req.json();
    const [row] = await db.insert(rotas).values(body).returning();
    return c.json({ rota: row }, 201);
  })
  .put("/rotas/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json();
    const { id: _id, createdAt: _c, ...data } = body;
    const [row] = await db.update(rotas).set(data).where(eq(rotas.id, id)).returning();
    return c.json({ rota: row }, 200);
  });
