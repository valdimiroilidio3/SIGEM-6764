import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, sql, count } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";

export const comunicados = new Hono()
  .get("/", requireAuth, async (c) => {
    const results = await db
      .select()
      .from(schema.comunicados)
      .orderBy(sql`created_at DESC`)
      .limit(50);
    return c.json({ comunicados: results }, 200);
  })
  .post("/", requireAuth, async (c) => {
    const user = c.get("user");
    const body = await c.req.json();
    const [comunicado] = await db
      .insert(schema.comunicados)
      .values({ ...body, autorId: user?.id })
      .returning();
    return c.json({ comunicado }, 201);
  })
  .delete("/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    await db.delete(schema.comunicados).where(eq(schema.comunicados.id, id));
    return c.json({ message: "Comunicado removido" }, 200);
  });
