import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { sql, count, sum, and, eq } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";

export const dashboard = new Hono()
  .get("/stats", requireAuth, async (c) => {
    const [alunosCount] = await db.select({ count: count() }).from(schema.alunos);
    const [professoresCount] = await db.select({ count: count() }).from(schema.professores);
    const [escolasCount] = await db.select({ count: count() }).from(schema.escolas);
    const [turmasCount] = await db.select({ count: count() }).from(schema.turmas);

    // Propinas pendentes
    const [propinasPendentes] = await db
      .select({ count: count() })
      .from(schema.propinas)
      .where(eq(schema.propinas.pago, false));

    // Propinas pagas (receita total)
    const [propinasPagas] = await db
      .select({ total: sum(schema.propinas.valor), count: count() })
      .from(schema.propinas)
      .where(eq(schema.propinas.pago, true));

    // Matrículas ativas
    const [matriculasAtivas] = await db
      .select({ count: count() })
      .from(schema.matriculas)
      .where(eq(schema.matriculas.status, "ativa"));

    return c.json({
      alunos: alunosCount.count,
      professores: professoresCount.count,
      escolas: escolasCount.count,
      turmas: turmasCount.count,
      propinasPendentes: propinasPendentes.count,
      propinasPagas: propinasPagas.count,
      receitaTotal: propinasPagas.total ?? 0,
      matriculasAtivas: matriculasAtivas.count,
    }, 200);
  })

  .get("/chart-matriculas", requireAuth, async (c) => {
    // Matrículas por mês (últimos 12 meses)
    const rows = await db
      .select({
        mes: sql<string>`strftime('%Y-%m', datetime(data_matricula / 1000, 'unixepoch'))`,
        total: count(),
      })
      .from(schema.matriculas)
      .groupBy(sql`strftime('%Y-%m', datetime(data_matricula / 1000, 'unixepoch'))`)
      .orderBy(sql`strftime('%Y-%m', datetime(data_matricula / 1000, 'unixepoch'))`)
      .limit(12);

    const mesesPT = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
    const data = rows.map(r => ({
      mes: r.mes ? mesesPT[parseInt(r.mes.split("-")[1]) - 1] : "—",
      matriculas: r.total,
    }));

    return c.json(data, 200);
  })

  .get("/chart-propinas", requireAuth, async (c) => {
    // Propinas pagas vs pendentes por mês (ano 2025)
    const pagas = await db
      .select({ mes: schema.propinas.mes, total: count(), valor: sum(schema.propinas.valor) })
      .from(schema.propinas)
      .where(and(eq(schema.propinas.pago, true), eq(schema.propinas.ano, 2025)))
      .groupBy(schema.propinas.mes)
      .orderBy(schema.propinas.mes);

    const pendentes = await db
      .select({ mes: schema.propinas.mes, total: count(), valor: sum(schema.propinas.valor) })
      .from(schema.propinas)
      .where(and(eq(schema.propinas.pago, false), eq(schema.propinas.ano, 2025)))
      .groupBy(schema.propinas.mes)
      .orderBy(schema.propinas.mes);

    const mesesPT = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

    const data = mesesPT.map((nome, i) => {
      const mes = i + 1;
      const paga = pagas.find(p => p.mes === mes);
      const pendente = pendentes.find(p => p.mes === mes);
      return {
        mes: nome,
        pagas: paga ? Number(paga.valor ?? 0) : 0,
        pendentes: pendente ? Number(pendente.valor ?? 0) : 0,
      };
    });

    return c.json(data, 200);
  })

  .get("/recent-activity", requireAuth, async (c) => {
    const recentAlunos = await db
      .select()
      .from(schema.alunos)
      .orderBy(sql`created_at DESC`)
      .limit(8);

    const recentComunicados = await db
      .select()
      .from(schema.comunicados)
      .orderBy(sql`created_at DESC`)
      .limit(5);

    return c.json({ recentAlunos, recentComunicados }, 200);
  });
