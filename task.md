# SIGEM — Task Tracker

## Status: IN PROGRESS

## Completed ✅
- Auth (login, JWT, middleware)
- Dashboard (stats KPIs, 3 charts, activity)
- Alunos (CRUD + search + paginação)
- Professores (CRUD + modal)
- Escolas (CRUD + modal)
- Turmas (CRUD + stats)
- Financeiro ✅ REBUILT — propinas table com filtros (mês/estado/search), mark-as-paid modal com M-Pesa/e-Mola, aba "Em Atraso", KPI extra
- Comunicação (comunicados)
- Configurações (perfil escola)
- Académico (notas por turma/disciplina, gráficos)
- **Presenças ✅** — API registada em index.ts, página completa (registar por aluno toggle + guardar lote, stats com gráfico área)
- **BI/Analytics ✅** — 4 charts recharts (área matrículas, barra propinas, barras horizontais média/disciplina, pie propinas, distribuição notas)

## In Progress 🔄
- RH (placeholder)
- Documentos (placeholder)

## To Build Next (priority)
1. **RH** — lista funcionários (reusar professores schema + campo cargo), add/edit modal
2. **Documentos** — emitir declaração matrícula + certidão notas, QR code validação
3. **Sidebar collapse persist** — localStorage
4. **404 page** — custom component
5. Code splitting (low priority)

## Placeholders restantes
- Biblioteca, Inventário, Transporte, E-Learning, IA (futuro)

## Environment
- Port: 4200
- PM2: web-app (id 0)
- DB: Turso LibSQL (remoto)
- Build: `cd packages/web && bun run build && cd ../.. && bunx pm2 restart web-app`
