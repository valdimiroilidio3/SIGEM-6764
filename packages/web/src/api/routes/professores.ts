import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, like, sql, count } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";

export const professores = new Hono()
  .get("/", requireAuth, async (c) => {
    const page = parseInt(c.req.query("page") ?? "1");
    const limit = parseInt(c.req.query("limit") ?? "20");
    const search = c.req.query("search") ?? "";
    const offset = (page - 1) * limit;

    const results = await db
      .select()
      .from(schema.professores)
      .where(search ? like(schema.professores.nome, `%${search}%`) : undefined)
      .limit(limit)
      .offset(offset)
      .orderBy(sql`created_at DESC`);

    const [totalCount] = await db
      .select({ count: count() })
      .from(schema.professores)
      .where(search ? like(schema.professores.nome, `%${search}%`) : undefined);

    return c.json({ professores: results, total: totalCount.count, page, limit }, 200);
  })
  .get("/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    const [prof] = await db.select().from(schema.professores).where(eq(schema.professores.id, id));
    if (!prof) return c.json({ message: "Professor não encontrado" }, 404);
    return c.json({ professor: prof }, 200);
  })
  .post("/", requireAuth, async (c) => {
    const body = await c.req.json();
    const [prof] = await db.insert(schema.professores).values(body).returning();
    return c.json({ professor: prof }, 201);
  })
  .put("/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json();
    const [prof] = await db.update(schema.professores).set(body).where(eq(schema.professores.id, id)).returning();
    return c.json({ professor: prof }, 200);
  })
  .delete("/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    await db.delete(schema.professores).where(eq(schema.professores.id, id));
    return c.json({ message: "Professor removido" }, 200);
  });
