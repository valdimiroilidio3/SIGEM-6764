import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, like, sql, count } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";

export const escolas = new Hono()
  .get("/", requireAuth, async (c) => {
    const page = parseInt(c.req.query("page") ?? "1");
    const limit = parseInt(c.req.query("limit") ?? "20");
    const search = c.req.query("search") ?? "";
    const offset = (page - 1) * limit;

    const results = await db
      .select()
      .from(schema.escolas)
      .where(search ? like(schema.escolas.nome, `%${search}%`) : undefined)
      .limit(limit)
      .offset(offset)
      .orderBy(sql`created_at DESC`);

    const [totalCount] = await db
      .select({ count: count() })
      .from(schema.escolas)
      .where(search ? like(schema.escolas.nome, `%${search}%`) : undefined);

    return c.json({ escolas: results, total: totalCount.count, page, limit }, 200);
  })
  .post("/", requireAuth, async (c) => {
    const body = await c.req.json();
    const [escola] = await db.insert(schema.escolas).values(body).returning();
    return c.json({ escola }, 201);
  })
  .put("/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json();
    const [escola] = await db.update(schema.escolas).set(body).where(eq(schema.escolas.id, id)).returning();
    return c.json({ escola }, 200);
  })
  .delete("/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    await db.delete(schema.escolas).where(eq(schema.escolas.id, id));
    return c.json({ message: "Escola removida" }, 200);
  });
