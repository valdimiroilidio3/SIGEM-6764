import { db } from "./index";
import * as schema from "./schema";

const provincias = ["Maputo", "Gaza", "Inhambane", "Sofala", "Manica", "Tete", "Zambézia", "Nampula", "Cabo Delgado", "Niassa"];
const distritos = ["Cidade", "Matola", "Boane", "Manhiça", "Moamba"];
const turnos: ("manha" | "tarde" | "nocturno")[] = ["manha", "tarde", "nocturno"];
const generos: ("masculino" | "feminino")[] = ["masculino", "feminino"];

const nomesM = ["Carlos","João","António","Manuel","Pedro","Luís","Adriano","Helder","Mário","Sérgio","Feliz","Nelson","Domingos","Marcos","Tomás"];
const nomesF = ["Ana","Maria","Sofia","Beatriz","Carla","Fátima","Helena","Inês","Joana","Lídia","Marta","Nádia","Paula","Rosa","Sandra"];
const apelidos = ["Machava","Sitoe","Tembe","Matola","Cossa","Nhantumbo","Mondlane","Mabunda","Zunguze","Macuacua","Mazive","Muiambo","Chissano","Nuvunga","Cumbi"];

function rnd<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function rndInt(min: number, max: number) { return Math.floor(Math.random() * (max - min + 1)) + min; }

async function seed() {
  console.log("🌱 Iniciando seed...");

  // Escolas
  const escolasData = [
    { nome: "EP1 de Maputo", provincia: "Maputo", distrito: "Cidade", codigo: "EP-MPT-001", tipo: "primaria" as const, diretor: "Carlos Machava", telefone: "+258 21 300 100", email: "ep1maputo@edu.gov.mz" },
    { nome: "ES de Matola", provincia: "Maputo", distrito: "Matola", codigo: "ES-MTL-001", tipo: "secundaria" as const, diretor: "Ana Sitoe", telefone: "+258 21 400 200", email: "esmatola@edu.gov.mz" },
    { nome: "ETI de Beira", provincia: "Sofala", distrito: "Cidade", codigo: "ETI-BRA-001", tipo: "tecnica" as const, diretor: "Pedro Cossa", telefone: "+258 23 320 100", email: "etibeira@edu.gov.mz" },
    { nome: "EP2 de Nampula", provincia: "Nampula", distrito: "Cidade", codigo: "EP-NMP-002", tipo: "primaria" as const, diretor: "Maria Tembe", telefone: "+258 26 218 100", email: "ep2nampula@edu.gov.mz" },
    { nome: "ES de Tete", provincia: "Tete", distrito: "Cidade", codigo: "ES-TTE-001", tipo: "secundaria" as const, diretor: "Mário Mondlane", telefone: "+258 25 222 300", email: "estete@edu.gov.mz" },
  ];

  const insertedEscolas = await db.insert(schema.escolas).values(escolasData).returning();
  console.log(`✅ ${insertedEscolas.length} escolas criadas`);

  // Professores (20)
  const professoresData = Array.from({ length: 20 }, (_, i) => {
    const isFem = i % 3 === 0;
    const nome = isFem ? rnd(nomesF) : rnd(nomesM);
    const escola = rnd(insertedEscolas);
    return {
      nome,
      apelido: rnd(apelidos),
      email: `prof${i + 1}@edu.gov.mz`,
      telefone: `+258 8${rndInt(1,9)} ${rndInt(100,999)} ${rndInt(100,999)}`,
      especialidade: rnd(["Matemática","Português","Ciências","História","Geografia","Inglês","Física","Química","Biologia","Ed. Física"]),
      formacao: rnd(["Licenciatura","Mestrado","Bacharelato"]),
      escolaId: escola.id,
      numero: `PROF-${String(i + 1).padStart(4, "0")}`,
      status: "ativo" as const,
      dataAdmissao: `${rndInt(2015, 2023)}-0${rndInt(1,9)}-${rndInt(10,28)}`,
    };
  });

  const insertedProfessores = await db.insert(schema.professores).values(professoresData).returning();
  console.log(`✅ ${insertedProfessores.length} professores criados`);

  // Turmas (15)
  const turmasData = Array.from({ length: 15 }, (_, i) => {
    const escola = rnd(insertedEscolas);
    const prof = rnd(insertedProfessores);
    const classe = rndInt(1, 12);
    const turno = rnd(turnos);
    return {
      nome: `${classe}ª ${String.fromCharCode(65 + (i % 3))}`,
      classe,
      turno,
      escolaId: escola.id,
      professorId: prof.id,
      totalAlunos: rndInt(25, 45),
      sala: `Sala ${rndInt(1, 20)}`,
      anoLetivo: "2025",
    };
  });

  const insertedTurmas = await db.insert(schema.turmas).values(turmasData).returning();
  console.log(`✅ ${insertedTurmas.length} turmas criadas`);

  // Alunos (120)
  const alunosData = Array.from({ length: 120 }, (_, i) => {
    const isFem = i % 2 === 0;
    const nome = isFem ? rnd(nomesF) : rnd(nomesM);
    const turma = rnd(insertedTurmas);
    const escola = insertedEscolas.find(e => e.id === turma.escolaId) || rnd(insertedEscolas);
    return {
      nome,
      apelido: rnd(apelidos),
      dataNascimento: `${rndInt(2005, 2015)}-${String(rndInt(1,12)).padStart(2,"0")}-${String(rndInt(1,28)).padStart(2,"0")}`,
      genero: isFem ? "feminino" as const : "masculino" as const,
      numeroCaderneta: `CADE-${String(i + 1).padStart(6, "0")}`,
      escolaId: escola.id,
      turma: turma.nome,
      classe: turma.classe,
      turno: turma.turno,
      provincia: escola.provincia,
      distrito: rnd(distritos),
      nomeEncarregado: `${rnd(nomesM)} ${rnd(apelidos)}`,
      telefoneEncarregado: `+258 8${rndInt(1,9)} ${rndInt(100,999)} ${rndInt(100,999)}`,
      status: "matriculado" as const,
    };
  });

  const insertedAlunos = await db.insert(schema.alunos).values(alunosData).returning();
  console.log(`✅ ${insertedAlunos.length} alunos criados`);

  // Matrículas — distribuídas nos últimos 12 meses
  const now = new Date();
  const matriculasData = insertedAlunos.map((aluno, i) => {
    const turma = rnd(insertedTurmas);
    // Spread across 12 months
    const monthOffset = i % 12;
    const dataMatricula = new Date(now.getFullYear(), now.getMonth() - (11 - monthOffset), rndInt(1, 28));
    return {
      alunoId: aluno.id,
      escolaId: aluno.escolaId!,
      turmaId: turma.id,
      anoLetivo: "2025",
      dataMatricula,
      status: "ativa" as const,
      valorPago: rndInt(0, 500),
    };
  });

  const insertedMatriculas = await db.insert(schema.matriculas).values(matriculasData).returning();
  console.log(`✅ ${insertedMatriculas.length} matrículas criadas`);

  // Propinas — 12 meses para cada aluno, ~30% pagas
  const propinasBatch: typeof schema.propinas.$inferInsert[] = [];
  for (const aluno of insertedAlunos) {
    for (let mes = 1; mes <= 12; mes++) {
      const pago = Math.random() > 0.35;
      propinasBatch.push({
        alunoId: aluno.id,
        escolaId: aluno.escolaId!,
        mes,
        ano: 2025,
        valor: 500,
        pago,
        dataPagamento: pago ? new Date(2025, mes - 1, rndInt(1, 20)) : null,
        metodoPagamento: pago ? rnd(["dinheiro", "mpesa", "emola", "banco"] as const) : null,
      });
    }
  }

  // Insert in batches of 200
  for (let i = 0; i < propinasBatch.length; i += 200) {
    await db.insert(schema.propinas).values(propinasBatch.slice(i, i + 200));
  }
  console.log(`✅ ${propinasBatch.length} propinas criadas`);

  // Comunicados
  const comunicadosData = [
    { titulo: "Início do Ano Letivo 2025", conteudo: "Informamos que o ano letivo 2025 inicia no dia 10 de Fevereiro.", tipo: "academico" as const, autorId: "system" },
    { titulo: "Reunião de Pais e Encarregados", conteudo: "Convocamos todos os encarregados para reunião no dia 15 de Março às 9h.", tipo: "geral" as const, autorId: "system" },
    { titulo: "Prazo de Pagamento de Propinas", conteudo: "Lembramos que o prazo para pagamento de propinas é até ao dia 10 de cada mês.", tipo: "financeiro" as const, autorId: "system" },
    { titulo: "Exames do 1º Trimestre", conteudo: "Os exames do 1º trimestre decorrerão de 15 a 25 de Abril.", tipo: "academico" as const, autorId: "system" },
    { titulo: "Alerta: Fecho Antecipado", conteudo: "Devido a condições climatéricas adversas, as aulas terminam às 13h hoje.", tipo: "urgente" as const, autorId: "system" },
  ];

  await db.insert(schema.comunicados).values(comunicadosData);
  console.log(`✅ ${comunicadosData.length} comunicados criados`);

  console.log("\n🎉 Seed concluído com sucesso!");
}

seed().catch(console.error);
