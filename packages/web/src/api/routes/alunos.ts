import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, like, sql, count } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";

export const alunos = new Hono()
  .get("/", requireAuth, async (c) => {
    const page = parseInt(c.req.query("page") ?? "1");
    const limit = parseInt(c.req.query("limit") ?? "20");
    const search = c.req.query("search") ?? "";
    const offset = (page - 1) * limit;

    let query = db.select().from(schema.alunos);
    
    const results = await db
      .select()
      .from(schema.alunos)
      .where(search ? like(schema.alunos.nome, `%${search}%`) : undefined)
      .limit(limit)
      .offset(offset)
      .orderBy(sql`created_at DESC`);

    const [totalCount] = await db
      .select({ count: count() })
      .from(schema.alunos)
      .where(search ? like(schema.alunos.nome, `%${search}%`) : undefined);

    return c.json({ alunos: results, total: totalCount.count, page, limit }, 200);
  })
  .get("/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    const [aluno] = await db.select().from(schema.alunos).where(eq(schema.alunos.id, id));
    if (!aluno) return c.json({ message: "Aluno não encontrado" }, 404);
    return c.json({ aluno }, 200);
  })
  .post("/", requireAuth, async (c) => {
    const body = await c.req.json();
    const [aluno] = await db.insert(schema.alunos).values(body).returning();
    return c.json({ aluno }, 201);
  })
  .put("/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json();
    const [aluno] = await db.update(schema.alunos).set(body).where(eq(schema.alunos.id, id)).returning();
    return c.json({ aluno }, 200);
  })
  .delete("/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    await db.delete(schema.alunos).where(eq(schema.alunos.id, id));
    return c.json({ message: "Aluno removido" }, 200);
  });
