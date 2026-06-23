import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, sql, count } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";

export const turmas = new Hono()
  .get("/", requireAuth, async (c) => {
    const results = await db
      .select()
      .from(schema.turmas)
      .orderBy(sql`created_at DESC`);
    const [totalCount] = await db.select({ count: count() }).from(schema.turmas);
    return c.json({ turmas: results, total: totalCount.count }, 200);
  })
  .post("/", requireAuth, async (c) => {
    const body = await c.req.json();
    const [turma] = await db.insert(schema.turmas).values(body).returning();
    return c.json({ turma }, 201);
  })
  .put("/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json();
    const [turma] = await db.update(schema.turmas).set(body).where(eq(schema.turmas.id, id)).returning();
    return c.json({ turma }, 200);
  })
  .delete("/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    await db.delete(schema.turmas).where(eq(schema.turmas.id, id));
    return c.json({ message: "Turma removida" }, 200);
  });
