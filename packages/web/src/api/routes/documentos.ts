import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { sql, eq } from "drizzle-orm";
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { requireAuth } from "../middleware/auth";
import { randomBytes } from "crypto";

const documentos = sqliteTable("documentos_digitais", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  alunoId: integer("aluno_id"),
  alunoNome: text("aluno_nome"),
  tipoDocumento: text("tipo_documento").notNull(),
  anoLetivo: text("ano_letivo"),
  codigo: text("codigo").notNull().unique(),
  observacoes: text("observacoes"),
  validado: integer("validado", { mode: "boolean" }).default(false),
  criadoEm: integer("criado_em", { mode: "timestamp_ms" }).default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`),
});

async function ensureTable() {
  await db.run(sql`CREATE TABLE IF NOT EXISTS documentos_digitais (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    aluno_id INTEGER,
    aluno_nome TEXT,
    tipo_documento TEXT NOT NULL,
    ano_letivo TEXT,
    codigo TEXT NOT NULL UNIQUE,
    observacoes TEXT,
    validado INTEGER DEFAULT 0,
    criado_em INTEGER DEFAULT (cast(unixepoch('subsecond') * 1000 as integer))
  )`);
}

ensureTable().catch(console.error);

function gerarCodigo(tipo: string): string {
  const prefix = tipo === "declaracao_matricula" ? "DM" : tipo === "certidao_notas" ? "CN" : tipo === "historico_escolar" ? "HE" : "TR";
  const ano = new Date().getFullYear();
  const random = randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${ano}-${random}`;
}

export const documentosRoute = new Hono()
  .get("/lista", requireAuth, async (c) => {
    const rows = await db.select().from(documentos).orderBy(sql`criado_em DESC`);
    return c.json({ documentos: rows }, 200);
  })
  .post("/emitir", requireAuth, async (c) => {
    const body = await c.req.json();
    
    // Get aluno name
    let alunoNome = "";
    if (body.alunoId) {
      const [aluno] = await db.select({ nome: schema.alunos.nome, apelido: schema.alunos.apelido })
        .from(schema.alunos).where(eq(schema.alunos.id, parseInt(body.alunoId)));
      if (aluno) alunoNome = `${aluno.nome} ${aluno.apelido}`;
    }

    const codigo = gerarCodigo(body.tipoDocumento);
    const [doc] = await db.insert(documentos).values({
      alunoId: body.alunoId ? parseInt(body.alunoId) : null,
      alunoNome,
      tipoDocumento: body.tipoDocumento,
      anoLetivo: body.anoLetivo,
      codigo,
      observacoes: body.observacoes,
    }).returning();

    return c.json({ documento: doc }, 201);
  })
  .get("/validar/:codigo", requireAuth, async (c) => {
    const codigo = c.req.param("codigo");
    const [doc] = await db.select().from(documentos).where(eq(documentos.codigo, codigo));
    if (!doc) return c.json({ valido: false }, 200);
    // Mark as validated
    await db.update(documentos).set({ validado: true }).where(eq(documentos.id, doc.id));
    return c.json({ valido: true, documento: doc }, 200);
  });
