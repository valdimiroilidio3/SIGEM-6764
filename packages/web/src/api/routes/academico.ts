import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, and, sql, count } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";

export const academico = new Hono()
  // ── GET notas por turma + disciplina + trimestre ────────────────────────
  .get("/notas", requireAuth, async (c) => {
    const turmaId  = c.req.query("turmaId");
    const disciplina = c.req.query("disciplina");
    const trimestre  = c.req.query("trimestre");
    const anoLetivo  = c.req.query("anoLetivo") ?? "2025";

    const conditions = [eq(schema.notas.anoLetivo, anoLetivo)];
    if (turmaId)   conditions.push(eq(schema.notas.turmaId, parseInt(turmaId)));
    if (disciplina) conditions.push(eq(schema.notas.disciplina, disciplina));
    if (trimestre)  conditions.push(eq(schema.notas.trimestre, parseInt(trimestre)));

    const rows = await db
      .select({
        id: schema.notas.id,
        alunoId: schema.notas.alunoId,
        turmaId: schema.notas.turmaId,
        disciplina: schema.notas.disciplina,
        trimestre: schema.notas.trimestre,
        nota: schema.notas.nota,
        anoLetivo: schema.notas.anoLetivo,
        observacao: schema.notas.observacao,
        createdAt: schema.notas.createdAt,
        // join aluno
        nomeAluno: schema.alunos.nome,
        apelidoAluno: schema.alunos.apelido,
        numCaderneta: schema.alunos.numeroCaderneta,
      })
      .from(schema.notas)
      .leftJoin(schema.alunos, eq(schema.notas.alunoId, schema.alunos.id))
      .where(and(...conditions))
      .orderBy(schema.alunos.nome);

    return c.json({ notas: rows }, 200);
  })

  // ── POST lançar/actualizar nota individual ──────────────────────────────
  .post("/notas", requireAuth, async (c) => {
    const body = await c.req.json() as {
      alunoId: number; turmaId: number; disciplina: string;
      trimestre: number; nota: number; anoLetivo?: string; observacao?: string;
    };

    // upsert: se já existe nota para mesmo aluno+turma+disciplina+trimestre+ano, actualiza
    const existing = await db
      .select()
      .from(schema.notas)
      .where(
        and(
          eq(schema.notas.alunoId, body.alunoId),
          eq(schema.notas.turmaId, body.turmaId),
          eq(schema.notas.disciplina, body.disciplina),
          eq(schema.notas.trimestre, body.trimestre),
          eq(schema.notas.anoLetivo, body.anoLetivo ?? "2025"),
        )
      )
      .limit(1);

    if (existing.length) {
      const [updated] = await db
        .update(schema.notas)
        .set({ nota: body.nota, observacao: body.observacao })
        .where(eq(schema.notas.id, existing[0].id))
        .returning();
      return c.json({ nota: updated }, 200);
    }

    const [nota] = await db.insert(schema.notas).values({
      ...body,
      anoLetivo: body.anoLetivo ?? "2025",
    }).returning();
    return c.json({ nota }, 201);
  })

  // ── POST lançar notas em lote (pauta inteira de uma vez) ────────────────
  .post("/notas/lote", requireAuth, async (c) => {
    const { notas } = await c.req.json() as {
      notas: { alunoId: number; turmaId: number; disciplina: string; trimestre: number; nota: number; anoLetivo?: string }[]
    };

    const results: any[] = [];
    for (const item of notas) {
      const existing = await db
        .select()
        .from(schema.notas)
        .where(
          and(
            eq(schema.notas.alunoId, item.alunoId),
            eq(schema.notas.turmaId, item.turmaId),
            eq(schema.notas.disciplina, item.disciplina),
            eq(schema.notas.trimestre, item.trimestre),
            eq(schema.notas.anoLetivo, item.anoLetivo ?? "2025"),
          )
        )
        .limit(1);

      if (existing.length) {
        const [u] = await db.update(schema.notas).set({ nota: item.nota })
          .where(eq(schema.notas.id, existing[0].id)).returning();
        results.push(u);
      } else {
        const [n] = await db.insert(schema.notas).values({ ...item, anoLetivo: item.anoLetivo ?? "2025" }).returning();
        results.push(n);
      }
    }

    return c.json({ saved: results.length }, 200);
  })

  // ── DELETE nota ─────────────────────────────────────────────────────────
  .delete("/notas/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    await db.delete(schema.notas).where(eq(schema.notas.id, id));
    return c.json({ message: "Nota removida" }, 200);
  })

  // ── GET pauta: alunos + todas as notas da turma num trimestre ───────────
  .get("/pauta", requireAuth, async (c) => {
    const turmaId   = c.req.query("turmaId");
    const trimestre = c.req.query("trimestre");
    const anoLetivo = c.req.query("anoLetivo") ?? "2025";

    if (!turmaId || !trimestre) {
      return c.json({ error: "turmaId e trimestre são obrigatórios" }, 400);
    }

    // Alunos da turma
    const alunosDaTurma = await db
      .select()
      .from(schema.alunos)
      .where(
        sql`escola_id IN (
          SELECT escola_id FROM turmas WHERE id = ${parseInt(turmaId)}
        ) AND status = 'matriculado'`
      )
      .orderBy(schema.alunos.nome);

    // Notas da turma no trimestre
    const notasDaTurma = await db
      .select()
      .from(schema.notas)
      .where(
        and(
          eq(schema.notas.turmaId, parseInt(turmaId)),
          eq(schema.notas.trimestre, parseInt(trimestre)),
          eq(schema.notas.anoLetivo, anoLetivo),
        )
      );

    // Disciplinas únicas
    const disciplinas = [...new Set(notasDaTurma.map(n => n.disciplina))].sort();

    // Montar pauta
    const pauta = alunosDaTurma.map(aluno => {
      const notasAluno = notasDaTurma.filter(n => n.alunoId === aluno.id);
      const notasPorDisc: Record<string, number | null> = {};
      disciplinas.forEach(d => {
        const n = notasAluno.find(n => n.disciplina === d);
        notasPorDisc[d] = n ? n.nota : null;
      });
      const validas = Object.values(notasPorDisc).filter(v => v !== null) as number[];
      const media = validas.length ? parseFloat((validas.reduce((a, b) => a + b, 0) / validas.length).toFixed(1)) : null;
      return {
        aluno: { id: aluno.id, nome: aluno.nome, apelido: aluno.apelido, numeroCaderneta: aluno.numeroCaderneta },
        notas: notasPorDisc,
        media,
        situacao: media === null ? "sem_notas" : media >= 10 ? "aprovado" : "reprovado",
      };
    });

    return c.json({ pauta, disciplinas, turmaId: parseInt(turmaId), trimestre: parseInt(trimestre), anoLetivo }, 200);
  })

  // ── GET médias por aluno (todos os trimestres) ──────────────────────────
  .get("/medias/:alunoId", requireAuth, async (c) => {
    const alunoId = parseInt(c.req.param("alunoId"));
    const anoLetivo = c.req.query("anoLetivo") ?? "2025";

    const rows = await db
      .select()
      .from(schema.notas)
      .where(and(eq(schema.notas.alunoId, alunoId), eq(schema.notas.anoLetivo, anoLetivo)));

    const byTrimestre: Record<number, { disciplina: string; nota: number }[]> = { 1: [], 2: [], 3: [] };
    rows.forEach(r => {
      byTrimestre[r.trimestre]?.push({ disciplina: r.disciplina, nota: r.nota });
    });

    const medias = [1, 2, 3].map(t => {
      const notas = byTrimestre[t];
      const media = notas.length ? parseFloat((notas.reduce((a, b) => a + b.nota, 0) / notas.length).toFixed(1)) : null;
      return { trimestre: t, notas, media };
    });

    const todasNotas = rows.map(r => r.nota);
    const mediaAnual = todasNotas.length
      ? parseFloat((todasNotas.reduce((a, b) => a + b, 0) / todasNotas.length).toFixed(1))
      : null;

    return c.json({ alunoId, anoLetivo, medias, mediaAnual }, 200);
  })

  // ── GET disciplinas disponíveis (lista pré-definida) ───────────────────
  .get("/disciplinas", requireAuth, async (c) => {
    const disciplinas = [
      "Matemática", "Português", "Inglês", "Francês",
      "Ciências Naturais", "Física", "Química", "Biologia",
      "História", "Geografia", "Educação Física", "Educação Visual",
      "Educação Moral e Cívica", "Introdução à Tecnologia",
      "Informática", "Filosofia", "Psicologia", "Economia",
    ];
    return c.json({ disciplinas }, 200);
  });
