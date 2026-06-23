import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, and, sql, count } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";

export const presencas = new Hono()
  // GET presenças por turma + data
  .get("/", requireAuth, async (c) => {
    const turmaId = c.req.query("turmaId");
    const data    = c.req.query("data"); // YYYY-MM-DD

    if (!turmaId || !data) return c.json({ error: "turmaId e data obrigatórios" }, 400);

    const rows = await db
      .select({
        id: schema.presencas.id,
        alunoId: schema.presencas.alunoId,
        turmaId: schema.presencas.turmaId,
        data: schema.presencas.data,
        presente: schema.presencas.presente,
        justificado: schema.presencas.justificado,
        metodo: schema.presencas.metodo,
        nomeAluno: schema.alunos.nome,
        apelidoAluno: schema.alunos.apelido,
        numeroCaderneta: schema.alunos.numeroCaderneta,
      })
      .from(schema.presencas)
      .leftJoin(schema.alunos, eq(schema.presencas.alunoId, schema.alunos.id))
      .where(and(
        eq(schema.presencas.turmaId, parseInt(turmaId)),
        eq(schema.presencas.data, data),
      ))
      .orderBy(schema.alunos.nome);

    return c.json({ presencas: rows }, 200);
  })

  // GET alunos de uma turma sem presença ainda (para pré-preencher formulário)
  .get("/alunos-turma", requireAuth, async (c) => {
    const turmaId = c.req.query("turmaId");
    if (!turmaId) return c.json({ error: "turmaId obrigatório" }, 400);

    const turma = await db.select().from(schema.turmas).where(eq(schema.turmas.id, parseInt(turmaId))).limit(1);
    if (!turma.length) return c.json({ error: "Turma não encontrada" }, 404);

    // Buscar alunos da mesma escola da turma
    const alunosDaTurma = await db
      .select()
      .from(schema.alunos)
      .where(and(
        eq(schema.alunos.escolaId, turma[0].escolaId!),
        eq(schema.alunos.turma, turma[0].nome),
        eq(schema.alunos.status, "matriculado"),
      ))
      .orderBy(schema.alunos.nome);

    return c.json({ alunos: alunosDaTurma, turma: turma[0] }, 200);
  })

  // POST registar presenças em lote (1 dia inteiro de uma turma)
  .post("/lote", requireAuth, async (c) => {
    const { turmaId, data, registos } = await c.req.json() as {
      turmaId: number;
      data: string;
      registos: { alunoId: number; presente: boolean; justificado?: boolean }[];
    };

    // Apagar registos anteriores do mesmo dia/turma
    await db.delete(schema.presencas).where(and(
      eq(schema.presencas.turmaId, turmaId),
      eq(schema.presencas.data, data),
    ));

    const valores = registos.map(r => ({
      alunoId: r.alunoId,
      turmaId,
      data,
      presente: r.presente,
      justificado: r.justificado ?? false,
      metodo: "manual" as const,
    }));

    if (valores.length) {
      await db.insert(schema.presencas).values(valores);
    }

    return c.json({ saved: valores.length }, 200);
  })

  // GET estatísticas de presença por turma (todos os dias)
  .get("/stats", requireAuth, async (c) => {
    const turmaId = c.req.query("turmaId");
    if (!turmaId) return c.json({ error: "turmaId obrigatório" }, 400);

    const total   = await db.select({ count: count() }).from(schema.presencas).where(eq(schema.presencas.turmaId, parseInt(turmaId)));
    const present = await db.select({ count: count() }).from(schema.presencas).where(and(eq(schema.presencas.turmaId, parseInt(turmaId)), eq(schema.presencas.presente, true)));
    const faltasJ = await db.select({ count: count() }).from(schema.presencas).where(and(eq(schema.presencas.turmaId, parseInt(turmaId)), eq(schema.presencas.presente, false), eq(schema.presencas.justificado, true)));

    // Por dia (últimos 30 dias)
    const porDia = await db
      .select({
        data: schema.presencas.data,
        total: count(),
        presentes: sql<number>`SUM(CASE WHEN presente = 1 THEN 1 ELSE 0 END)`,
      })
      .from(schema.presencas)
      .where(eq(schema.presencas.turmaId, parseInt(turmaId)))
      .groupBy(schema.presencas.data)
      .orderBy(schema.presencas.data)
      .limit(30);

    const totalReg = total[0]?.count ?? 0;
    const presenteReg = present[0]?.count ?? 0;
    const pct = totalReg ? Math.round(presenteReg / totalReg * 100) : 0;

    return c.json({
      total: totalReg,
      presentes: presenteReg,
      faltas: totalReg - presenteReg,
      faltasJustificadas: faltasJ[0]?.count ?? 0,
      percentagem: pct,
      porDia,
    }, 200);
  })

  // GET histórico de 1 aluno
  .get("/historico/:alunoId", requireAuth, async (c) => {
    const alunoId = parseInt(c.req.param("alunoId"));
    const rows = await db
      .select()
      .from(schema.presencas)
      .where(eq(schema.presencas.alunoId, alunoId))
      .orderBy(sql`data DESC`)
      .limit(60);

    const total     = rows.length;
    const presentes = rows.filter(r => r.presente).length;
    const pct = total ? Math.round(presentes / total * 100) : 0;

    return c.json({ historico: rows, total, presentes, faltas: total - presentes, percentagem: pct }, 200);
  });
