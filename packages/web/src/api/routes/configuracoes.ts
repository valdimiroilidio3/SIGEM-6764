import { Hono } from "hono";
import { requireAuth } from "../middleware/auth";
import { db } from "../database";
import { user, session } from "../database/auth-schema";
import { userProfile, userPreferences, notificationPreferences, alunos, professores, escolas, turmas, propinas, comunicados } from "../database/schema";
import { eq, and } from "drizzle-orm";
import { auth } from "../auth";

export const configuracoes = new Hono()
  .use("*", requireAuth)

  // ─── PERFIL ────────────────────────────────────────────────────────────────
  .get("/perfil", async (c) => {
    const u = c.get("user") as any;
    const [profile] = await db.select().from(userProfile).where(eq(userProfile.userId, u.id));
    return c.json({
      id: u.id,
      name: u.name,
      email: u.email,
      image: u.image,
      cargo: profile?.role ?? "admin",
      telefone: profile?.telefone ?? "",
      provincia: profile?.provincia ?? "Maputo",
      escola: profile?.escola ?? "",
    });
  })

  .put("/perfil", async (c) => {
    const u = c.get("user") as any;
    const body = await c.req.json();
    const { name, cargo, telefone, provincia, escola, image } = body;

    // Update user name (and image if provided)
    const userUpdate: any = { name, updatedAt: new Date() };
    if (image) userUpdate.image = image;
    await db.update(user).set(userUpdate).where(eq(user.id, u.id));

    // Upsert user_profile
    const existing = await db.select().from(userProfile).where(eq(userProfile.userId, u.id));
    if (existing.length > 0) {
      await db.update(userProfile)
        .set({ role: cargo, telefone, provincia, escola })
        .where(eq(userProfile.userId, u.id));
    } else {
      await db.insert(userProfile).values({ userId: u.id, role: cargo, telefone, provincia, escola });
    }

    return c.json({ ok: true });
  })

  // ─── AVATAR UPLOAD (base64 → stored as data URL in user.image) ────────────
  .post("/avatar", async (c) => {
    const u = c.get("user") as any;
    const body = await c.req.json();
    const { base64, mimeType } = body;
    if (!base64) return c.json({ error: "no image" }, 400);
    const dataUrl = `data:${mimeType ?? "image/jpeg"};base64,${base64}`;
    await db.update(user).set({ image: dataUrl, updatedAt: new Date() }).where(eq(user.id, u.id));
    return c.json({ ok: true, image: dataUrl });
  })

  // ─── PASSWORD ──────────────────────────────────────────────────────────────
  .post("/password", async (c) => {
    const body = await c.req.json();
    const { currentPassword, newPassword } = body;
    if (!currentPassword || !newPassword) return c.json({ error: "Campos obrigatórios" }, 400);
    if (newPassword.length < 8) return c.json({ error: "Mínimo 8 caracteres" }, 400);

    try {
      // Use better-auth changePassword
      const result = await auth.api.changePassword({
        body: { currentPassword, newPassword, revokeOtherSessions: false },
        headers: c.req.raw.headers,
      });
      return c.json({ ok: true });
    } catch (err: any) {
      return c.json({ error: err?.message ?? "Erro ao alterar palavra-passe" }, 400);
    }
  })

  // ─── SESSIONS ──────────────────────────────────────────────────────────────
  .get("/sessoes", async (c) => {
    const u = c.get("user") as any;
    const currentSession = c.get("session") as any;
    const sessions = await db.select().from(session).where(eq(session.userId, u.id));
    return c.json(sessions.map(s => ({
      id: s.id,
      userAgent: s.userAgent ?? "Dispositivo desconhecido",
      ipAddress: s.ipAddress ?? "—",
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      isCurrent: s.token === currentSession?.token,
    })));
  })

  .delete("/sessoes/:id", async (c) => {
    const u = c.get("user") as any;
    const sessionId = c.req.param("id");
    // Verify session belongs to user
    const [s] = await db.select().from(session).where(and(eq(session.id, sessionId), eq(session.userId, u.id)));
    if (!s) return c.json({ error: "Não encontrado" }, 404);
    await db.delete(session).where(eq(session.id, sessionId));
    return c.json({ ok: true });
  })

  // ─── NOTIFICAÇÕES ──────────────────────────────────────────────────────────
  .get("/notificacoes", async (c) => {
    const u = c.get("user") as any;
    const [prefs] = await db.select().from(notificationPreferences).where(eq(notificationPreferences.userId, u.id));
    if (!prefs) {
      // Return defaults
      return c.json({
        email_novos_alunos: true, email_pagamentos: true, email_relatorios: false, email_comunicados: true,
        push_alertas: true, push_mensagens: false, push_aprovacoes: true,
        sms_urgente: false, sms_pagamentos: true, resumo_diario: true, resumo_semanal: false,
      });
    }
    return c.json({
      email_novos_alunos: prefs.emailNovosAlunos, email_pagamentos: prefs.emailPagamentos,
      email_relatorios: prefs.emailRelatorios, email_comunicados: prefs.emailComunicados,
      push_alertas: prefs.pushAlertas, push_mensagens: prefs.pushMensagens, push_aprovacoes: prefs.pushAprovacoes,
      sms_urgente: prefs.smsUrgente, sms_pagamentos: prefs.smsPagamentos,
      resumo_diario: prefs.resumoDiario, resumo_semanal: prefs.resumoSemanal,
    });
  })

  .put("/notificacoes", async (c) => {
    const u = c.get("user") as any;
    const body = await c.req.json();
    const data = {
      emailNovosAlunos: body.email_novos_alunos,
      emailPagamentos: body.email_pagamentos,
      emailRelatorios: body.email_relatorios,
      emailComunicados: body.email_comunicados,
      pushAlertas: body.push_alertas,
      pushMensagens: body.push_mensagens,
      pushAprovacoes: body.push_aprovacoes,
      smsUrgente: body.sms_urgente,
      smsPagamentos: body.sms_pagamentos,
      resumoDiario: body.resumo_diario,
      resumoSemanal: body.resumo_semanal,
      updatedAt: new Date(),
    };
    const existing = await db.select().from(notificationPreferences).where(eq(notificationPreferences.userId, u.id));
    if (existing.length > 0) {
      await db.update(notificationPreferences).set(data).where(eq(notificationPreferences.userId, u.id));
    } else {
      await db.insert(notificationPreferences).values({ userId: u.id, ...data });
    }
    return c.json({ ok: true });
  })

  // ─── PREFERÊNCIAS (tema, idioma, etc.) ────────────────────────────────────
  .get("/preferencias", async (c) => {
    const u = c.get("user") as any;
    const [prefs] = await db.select().from(userPreferences).where(eq(userPreferences.userId, u.id));
    return c.json(prefs ?? { tema: "dark", idioma: "pt-MZ", timezone: "Africa/Maputo", moeda: "MZN" });
  })

  .put("/preferencias", async (c) => {
    const u = c.get("user") as any;
    const body = await c.req.json();
    const { tema, idioma, timezone, moeda } = body;
    const data = { tema, idioma, timezone, moeda, updatedAt: new Date() };
    const existing = await db.select().from(userPreferences).where(eq(userPreferences.userId, u.id));
    if (existing.length > 0) {
      await db.update(userPreferences).set(data).where(eq(userPreferences.userId, u.id));
    } else {
      await db.insert(userPreferences).values({ userId: u.id, ...data });
    }
    return c.json({ ok: true });
  })

  // ─── EXPORTAR DADOS ────────────────────────────────────────────────────────
  .get("/exportar", async (c) => {
    const formato = c.req.query("formato") ?? "json";
    const [alunosData, professoresData, escolasData, turmasData, propinasData, comunicadosData] = await Promise.all([
      db.select().from(alunos),
      db.select().from(professores),
      db.select().from(escolas),
      db.select().from(turmas),
      db.select().from(propinas),
      db.select().from(comunicados),
    ]);

    if (formato === "csv") {
      // Export alunos as CSV
      const header = "id,nome,apelido,email,turma,classe,status,provincia\n";
      const rows = alunosData.map(a =>
        `${a.id},"${a.nome}","${a.apelido}","","${a.turma ?? ""}",${a.classe ?? ""},"${a.status}","${a.provincia ?? ""}"`
      ).join("\n");
      c.header("Content-Type", "text/csv");
      c.header("Content-Disposition", "attachment; filename=sigem-alunos.csv");
      return c.body(header + rows);
    }

    // JSON
    const exportData = {
      exportadoEm: new Date().toISOString(),
      sistema: "SIGEM v1.0.0",
      totais: { alunos: alunosData.length, professores: professoresData.length, escolas: escolasData.length, turmas: turmasData.length },
      alunos: alunosData,
      professores: professoresData,
      escolas: escolasData,
      turmas: turmasData,
      propinas: propinasData,
      comunicados: comunicadosData,
    };
    c.header("Content-Type", "application/json");
    c.header("Content-Disposition", "attachment; filename=sigem-backup.json");
    return c.json(exportData);
  })

  // ─── IMPORTAR CSV ──────────────────────────────────────────────────────────
  .post("/importar", async (c) => {
    const body = await c.req.json();
    const { tipo, dados } = body; // tipo: "alunos" | "professores", dados: array

    if (!dados || !Array.isArray(dados)) return c.json({ error: "Dados inválidos" }, 400);

    let inseridos = 0;
    let erros = 0;

    if (tipo === "alunos") {
      for (const row of dados) {
        try {
          await db.insert(alunos).values({
            nome: row.nome ?? row.name ?? "",
            apelido: row.apelido ?? row.surname ?? "",
            turma: row.turma ?? null,
            classe: row.classe ? Number(row.classe) : null,
            provincia: row.provincia ?? null,
            status: "matriculado",
          });
          inseridos++;
        } catch { erros++; }
      }
    } else if (tipo === "professores") {
      for (const row of dados) {
        try {
          await db.insert(professores).values({
            nome: row.nome ?? "",
            apelido: row.apelido ?? "",
            email: row.email ?? null,
            telefone: row.telefone ?? null,
            especialidade: row.especialidade ?? null,
            status: "ativo",
          });
          inseridos++;
        } catch { erros++; }
      }
    }

    return c.json({ ok: true, inseridos, erros });
  });
