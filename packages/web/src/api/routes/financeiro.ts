import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, sql, count, sum } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";

export const financeiro = new Hono()
  .get("/propinas", requireAuth, async (c) => {
    const results = await db
      .select()
      .from(schema.propinas)
      .orderBy(sql`created_at DESC`)
      .limit(50);
    
    const [pendentes] = await db
      .select({ count: count() })
      .from(schema.propinas)
      .where(sql`pago = 0`);
    
    const [pagas] = await db
      .select({ total: sum(schema.propinas.valor) })
      .from(schema.propinas)
      .where(sql`pago = 1`);

    return c.json({ propinas: results, pendentes: pendentes.count, totalArrecadado: pagas.total ?? 0 }, 200);
  })
  .post("/propinas", requireAuth, async (c) => {
    const body = await c.req.json();
    const [propina] = await db.insert(schema.propinas).values(body).returning();
    return c.json({ propina }, 201);
  })
  .put("/propinas/:id/pagar", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json();
    const [propina] = await db
      .update(schema.propinas)
      .set({ pago: true, dataPagamento: new Date(), ...body })
      .where(eq(schema.propinas.id, id))
      .returning();
    return c.json({ propina }, 200);
  })
  .get("/resumo", requireAuth, async (c) => {
    const [totalPago] = await db
      .select({ total: sum(schema.propinas.valor) })
      .from(schema.propinas)
      .where(sql`pago = 1`);
    
    const [totalPendente] = await db
      .select({ total: sum(schema.propinas.valor) })
      .from(schema.propinas)
      .where(sql`pago = 0`);

    const [totalMatriculas] = await db.select({ count: count() }).from(schema.matriculas);

    return c.json({
      totalArrecadado: totalPago.total ?? 0,
      totalPendente: totalPendente.total ?? 0,
      totalMatriculas: totalMatriculas.count,
    }, 200);
  });
