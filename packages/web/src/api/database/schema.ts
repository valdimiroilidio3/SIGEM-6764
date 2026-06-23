import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export * from "./auth-schema";

// Extended user profile with SIGEM role
export const userProfile = sqliteTable("user_profile", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull().unique(),
  role: text("role", { enum: ["admin", "diretor", "professor", "pai", "aluno"] }).notNull().default("admin"),
  escola: text("escola"),
  provincia: text("provincia"),
  telefone: text("telefone"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull(),
});

// Escolas
export const escolas = sqliteTable("escolas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nome: text("nome").notNull(),
  provincia: text("provincia").notNull(),
  distrito: text("distrito").notNull(),
  codigo: text("codigo").notNull().unique(),
  tipo: text("tipo", { enum: ["primaria", "secundaria", "tecnica", "superior"] }).notNull(),
  diretor: text("diretor"),
  telefone: text("telefone"),
  email: text("email"),
  totalAlunos: integer("total_alunos").default(0),
  totalProfessores: integer("total_professores").default(0),
  status: text("status", { enum: ["ativa", "inativa", "suspensa"] }).notNull().default("ativa"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull(),
});

// Alunos
export const alunos = sqliteTable("alunos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nome: text("nome").notNull(),
  apelido: text("apelido").notNull(),
  dataNascimento: text("data_nascimento"),
  genero: text("genero", { enum: ["masculino", "feminino"] }),
  numeroBI: text("numero_bi"),
  numeroCaderneta: text("numero_caderneta").unique(),
  escolaId: integer("escola_id"),
  turma: text("turma"),
  classe: integer("classe"),
  turno: text("turno", { enum: ["manha", "tarde", "nocturno"] }),
  provincia: text("provincia"),
  distrito: text("distrito"),
  nomeEncarregado: text("nome_encarregado"),
  telefoneEncarregado: text("telefone_encarregado"),
  status: text("status", { enum: ["matriculado", "transferido", "desistiu", "concluiu"] }).notNull().default("matriculado"),
  foto: text("foto"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull(),
});

// Professores
export const professores = sqliteTable("professores", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nome: text("nome").notNull(),
  apelido: text("apelido").notNull(),
  email: text("email"),
  telefone: text("telefone"),
  especialidade: text("especialidade"),
  formacao: text("formacao"),
  escolaId: integer("escola_id"),
  numero: text("numero_funcionario").unique(),
  status: text("status", { enum: ["ativo", "inativo", "licenca"] }).notNull().default("ativo"),
  dataAdmissao: text("data_admissao"),
  foto: text("foto"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull(),
});

// Turmas
export const turmas = sqliteTable("turmas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nome: text("nome").notNull(),
  classe: integer("classe").notNull(),
  turno: text("turno", { enum: ["manha", "tarde", "nocturno"] }).notNull(),
  escolaId: integer("escola_id"),
  professorId: integer("professor_id"),
  totalAlunos: integer("total_alunos").default(0),
  sala: text("sala"),
  anoLetivo: text("ano_letivo").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull(),
});

// Notas
export const notas = sqliteTable("notas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  alunoId: integer("aluno_id").notNull(),
  turmaId: integer("turma_id"),
  disciplina: text("disciplina").notNull(),
  trimestre: integer("trimestre").notNull(),
  nota: real("nota").notNull(),
  anoLetivo: text("ano_letivo").notNull(),
  professorId: integer("professor_id"),
  observacao: text("observacao"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull(),
});

// Matrículas
export const matriculas = sqliteTable("matriculas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  alunoId: integer("aluno_id").notNull(),
  escolaId: integer("escola_id").notNull(),
  turmaId: integer("turma_id"),
  anoLetivo: text("ano_letivo").notNull(),
  dataMatricula: integer("data_matricula", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`),
  status: text("status", { enum: ["ativa", "cancelada", "transferida"] }).notNull().default("ativa"),
  valorPago: real("valor_pago").default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull(),
});

// Presenças
export const presencas = sqliteTable("presencas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  alunoId: integer("aluno_id").notNull(),
  turmaId: integer("turma_id").notNull(),
  data: text("data").notNull(),
  presente: integer("presente", { mode: "boolean" }).notNull().default(true),
  justificado: integer("justificado", { mode: "boolean" }).default(false),
  metodo: text("metodo", { enum: ["manual", "qr", "rfid", "nfc"] }).default("manual"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull(),
});

// Financeiro — Propinas
export const propinas = sqliteTable("propinas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  alunoId: integer("aluno_id").notNull(),
  escolaId: integer("escola_id").notNull(),
  mes: integer("mes").notNull(),
  ano: integer("ano").notNull(),
  valor: real("valor").notNull(),
  pago: integer("pago", { mode: "boolean" }).notNull().default(false),
  dataPagamento: integer("data_pagamento", { mode: "timestamp_ms" }),
  metodoPagamento: text("metodo_pagamento", { enum: ["dinheiro", "mpesa", "emola", "banco"] }),
  referencia: text("referencia"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull(),
});

// Comunicados
export const comunicados = sqliteTable("comunicados", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  titulo: text("titulo").notNull(),
  conteudo: text("conteudo").notNull(),
  tipo: text("tipo", { enum: ["geral", "urgente", "academico", "financeiro"] }).notNull().default("geral"),
  escolaId: integer("escola_id"),
  autorId: text("autor_id"),
  publicadoEm: integer("publicado_em", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull(),
});

// User Preferences (tema, idioma, timezone, moeda)
export const userPreferences = sqliteTable("user_preferences", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull().unique(),
  tema: text("tema", { enum: ["dark", "light", "auto"] }).notNull().default("dark"),
  idioma: text("idioma").notNull().default("pt-MZ"),
  timezone: text("timezone").notNull().default("Africa/Maputo"),
  moeda: text("moeda").notNull().default("MZN"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull(),
});

// Notification Preferences
export const notificationPreferences = sqliteTable("notification_preferences", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull().unique(),
  emailNovosAlunos: integer("email_novos_alunos", { mode: "boolean" }).notNull().default(true),
  emailPagamentos: integer("email_pagamentos", { mode: "boolean" }).notNull().default(true),
  emailRelatorios: integer("email_relatorios", { mode: "boolean" }).notNull().default(false),
  emailComunicados: integer("email_comunicados", { mode: "boolean" }).notNull().default(true),
  pushAlertas: integer("push_alertas", { mode: "boolean" }).notNull().default(true),
  pushMensagens: integer("push_mensagens", { mode: "boolean" }).notNull().default(false),
  pushAprovacoes: integer("push_aprovacoes", { mode: "boolean" }).notNull().default(true),
  smsUrgente: integer("sms_urgente", { mode: "boolean" }).notNull().default(false),
  smsPagamentos: integer("sms_pagamentos", { mode: "boolean" }).notNull().default(true),
  resumoDiario: integer("resumo_diario", { mode: "boolean" }).notNull().default(true),
  resumoSemanal: integer("resumo_semanal", { mode: "boolean" }).notNull().default(false),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull(),
});
