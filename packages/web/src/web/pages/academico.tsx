import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import {
  BookOpen, ClipboardList, BarChart2, Save, Loader2, Check,
  X, ChevronDown, FileText, Printer, AlertCircle, Search, Filter
} from "lucide-react";

// ── helpers ────────────────────────────────────────────────────────────────
const DISCIPLINAS = [
  "Matemática","Português","Inglês","Francês","Ciências Naturais",
  "Física","Química","Biologia","História","Geografia",
  "Educação Física","Educação Visual","Educação Moral e Cívica",
  "Introdução à Tecnologia","Informática","Filosofia",
];

const TRIMESTRES = [
  { value: 1, label: "1º Trimestre" },
  { value: 2, label: "2º Trimestre" },
  { value: 3, label: "3º Trimestre" },
];

function notaColor(nota: number | null) {
  if (nota === null) return "var(--text-muted)";
  if (nota >= 14) return "#34D399";
  if (nota >= 10) return "#60A5FA";
  return "#FCA5A5";
}

function notaBg(nota: number | null) {
  if (nota === null) return "transparent";
  if (nota >= 14) return "rgba(16,185,129,0.1)";
  if (nota >= 10) return "rgba(59,130,246,0.08)";
  return "rgba(239,68,68,0.1)";
}

function Select({
  label, value, onChange, options, placeholder, small
}: {
  label?: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[]; placeholder?: string; small?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</label>}
      <div className="relative">
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          style={{
            width: "100%",
            padding: small ? "6px 28px 6px 10px" : "9px 32px 9px 12px",
            background: "var(--bg-surface)",
            border: "1px solid var(--border)",
            borderRadius: 8,
            color: value ? "#F1F5F9" : "var(--text-muted)",
            fontSize: small ? "12px" : "13px",
            appearance: "none",
            cursor: "pointer",
          }}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown size={14} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", pointerEvents: "none" }} />
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// ABA 1 — LANÇAR NOTAS
// ══════════════════════════════════════════════════════════════════════════════
function LancarNotasTab() {
  const qc = useQueryClient();
  const [turmaId, setTurmaId] = useState("");
  const [disciplina, setDisciplina] = useState("");
  const [trimestre, setTrimestre] = useState("");
  const [notasInput, setNotasInput] = useState<Record<number, string>>({});
  const [saved, setSaved] = useState(false);

  const { data: turmasData } = useQuery({
    queryKey: ["turmas-list"],
    queryFn: async () => {
      const res = await api.turmas.$get();
      return res.json();
    },
  });

  // Alunos da turma via pauta (já temos o endpoint)
  const { data: pautaData, isLoading: loadingAlunos } = useQuery({
    queryKey: ["pauta-lancar", turmaId, trimestre],
    queryFn: async () => {
      const res = await (api.academico as any).pauta.$get({
        query: { turmaId, trimestre, anoLetivo: "2025" }
      });
      return res.json() as Promise<{
        pauta: { aluno: { id: number; nome: string; apelido: string; numeroCaderneta: string }; notas: Record<string, number | null> }[];
        disciplinas: string[];
      }>;
    },
    enabled: !!turmaId && !!trimestre,
  });

  // Pre-fill notas existentes quando mudar disciplina
  const initNotas = () => {
    if (!pautaData || !disciplina) return;
    const novo: Record<number, string> = {};
    pautaData.pauta.forEach(row => {
      const v = row.notas[disciplina];
      novo[row.aluno.id] = v !== null && v !== undefined ? String(v) : "";
    });
    setNotasInput(novo);
  };

  // whenever disciplina or pautaData changes, re-init
  useState(() => { initNotas(); });

  const mutation = useMutation({
    mutationFn: async () => {
      if (!pautaData) return;
      const notas = pautaData.pauta
        .filter(row => notasInput[row.aluno.id] !== "" && notasInput[row.aluno.id] !== undefined)
        .map(row => ({
          alunoId: row.aluno.id,
          turmaId: parseInt(turmaId),
          disciplina,
          trimestre: parseInt(trimestre),
          nota: parseFloat(notasInput[row.aluno.id] ?? "0"),
          anoLetivo: "2025",
        }));

      const res = await fetch("/api/academico/notas/lote", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("sigem_bearer_token")}`,
        },
        body: JSON.stringify({ notas }),
      });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pauta-lancar"] });
      qc.invalidateQueries({ queryKey: ["pauta"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    },
  });

  const turmaOptions = turmasData?.turmas?.map((t: any) => ({
    value: String(t.id),
    label: `${t.nome} — ${t.classe}ª Classe (${t.turno})`,
  })) ?? [];

  const disciOptions = DISCIPLINAS.map(d => ({ value: d, label: d }));
  const trimestreOpts = TRIMESTRES.map(t => ({ value: String(t.value), label: t.label }));

  const allFilled = pautaData && pautaData.pauta.every(r => notasInput[r.aluno.id] !== undefined && notasInput[r.aluno.id] !== "");
  const filledCount = pautaData ? pautaData.pauta.filter(r => notasInput[r.aluno.id] !== undefined && notasInput[r.aluno.id] !== "").length : 0;

  return (
    <div>
      {/* Filters */}
      <div
        className="rounded-xl p-5 mb-6"
        style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
      >
        <div className="flex items-center gap-2 mb-4">
          <Filter size={14} style={{ color: "#F97316" }} />
          <span style={{ fontSize: "13px", fontWeight: 600, color: "#F1F5F9" }}>Selecionar Pauta</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Select
            label="Turma"
            value={turmaId}
            onChange={v => { setTurmaId(v); setNotasInput({}); }}
            options={turmaOptions}
            placeholder="Seleccionar turma..."
          />
          <Select
            label="Disciplina"
            value={disciplina}
            onChange={v => { setDisciplina(v); initNotas(); }}
            options={disciOptions}
            placeholder="Seleccionar disciplina..."
          />
          <Select
            label="Trimestre"
            value={trimestre}
            onChange={v => { setTrimestre(v); setNotasInput({}); }}
            options={trimestreOpts}
            placeholder="Seleccionar trimestre..."
          />
        </div>
      </div>

      {/* Table */}
      {turmaId && disciplina && trimestre && (
        <div
          className="rounded-xl overflow-hidden"
          style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
        >
          <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
            <div>
              <h3 style={{ fontFamily: "Poppins", fontSize: "15px", fontWeight: 600, color: "#F1F5F9" }}>
                Lançamento de Notas
              </h3>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 2 }}>
                {disciplina} · {TRIMESTRES.find(t => String(t.value) === trimestre)?.label} · 2025
              </p>
            </div>
            <div className="flex items-center gap-3">
              {pautaData && (
                <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                  {filledCount}/{pautaData.pauta.length} preenchidas
                </span>
              )}
              <button
                onClick={() => mutation.mutate()}
                disabled={mutation.isPending || !pautaData?.pauta.length}
                className="flex items-center gap-2 px-4 py-2 rounded-lg"
                style={{
                  background: saved ? "rgba(16,185,129,0.2)" : "#1D4ED8",
                  color: saved ? "#34D399" : "#fff",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: 600,
                  transition: "all 0.2s",
                }}
              >
                {mutation.isPending ? <Loader2 size={14} className="animate-spin" /> : saved ? <Check size={14} /> : <Save size={14} />}
                {saved ? "Guardado!" : "Guardar Pauta"}
              </button>
            </div>
          </div>

          {loadingAlunos ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 size={24} className="animate-spin" style={{ color: "var(--text-muted)" }} />
            </div>
          ) : !pautaData?.pauta.length ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2">
              <AlertCircle size={28} style={{ color: "var(--text-muted)" }} />
              <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>Nenhum aluno encontrado nesta turma</p>
            </div>
          ) : (
            <div>
              {/* Header */}
              <div
                className="grid px-5 py-3"
                style={{
                  gridTemplateColumns: "40px 1fr 140px 80px 100px",
                  background: "var(--bg-surface)",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                {["#", "Aluno", "Caderneta", "Nota (0-20)", ""].map(h => (
                  <span key={h} style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</span>
                ))}
              </div>

              {pautaData.pauta.map((row, i) => {
                const val = notasInput[row.aluno.id] ?? "";
                const num = parseFloat(val);
                const valid = val === "" || (!isNaN(num) && num >= 0 && num <= 20);
                return (
                  <div
                    key={row.aluno.id}
                    className="grid px-5 py-3 items-center"
                    style={{
                      gridTemplateColumns: "40px 1fr 140px 80px 100px",
                      borderBottom: "1px solid var(--border-muted)",
                      background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)",
                    }}
                  >
                    <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>{i + 1}</span>
                    <div className="flex items-center gap-2">
                      <div
                        className="flex-shrink-0 rounded-full flex items-center justify-center text-xs font-bold"
                        style={{ width: 26, height: 26, background: "rgba(59,130,246,0.12)", color: "#60A5FA" }}
                      >
                        {row.aluno.nome[0]}{row.aluno.apelido[0]}
                      </div>
                      <span style={{ fontSize: "13px", color: "#F1F5F9", fontWeight: 500 }}>
                        {row.aluno.nome} {row.aluno.apelido}
                      </span>
                    </div>
                    <span style={{ fontSize: "12px", color: "var(--text-muted)", fontFamily: "monospace" }}>
                      {row.aluno.numeroCaderneta ?? "—"}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      step={0.5}
                      value={val}
                      onChange={e => setNotasInput(prev => ({ ...prev, [row.aluno.id]: e.target.value }))}
                      placeholder="—"
                      style={{
                        width: 64,
                        padding: "5px 8px",
                        background: !valid ? "rgba(239,68,68,0.1)" : notaBg(!isNaN(num) && val ? num : null),
                        border: `1px solid ${!valid ? "#EF4444" : "var(--border)"}`,
                        borderRadius: 6,
                        color: notaColor(!isNaN(num) && val ? num : null),
                        fontSize: "14px",
                        fontWeight: 600,
                        textAlign: "center",
                        outline: "none",
                      }}
                    />
                    {val && !isNaN(num) && (
                      <span style={{ fontSize: "11px", color: notaColor(num), fontWeight: 600 }}>
                        {num >= 14 ? "Muito Bom" : num >= 10 ? "Satisfaz" : "Não Satisfaz"}
                      </span>
                    )}
                  </div>
                );
              })}

              {/* Summary footer */}
              <div
                className="px-5 py-3 flex items-center justify-between"
                style={{ borderTop: "1px solid var(--border)", background: "var(--bg-surface)" }}
              >
                <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                  Total: {pautaData.pauta.length} alunos
                </span>
                <div className="flex items-center gap-4">
                  {(() => {
                    const vals = pautaData.pauta
                      .map(r => parseFloat(notasInput[r.aluno.id] ?? ""))
                      .filter(v => !isNaN(v));
                    if (!vals.length) return null;
                    const media = (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
                    const aprovados = vals.filter(v => v >= 10).length;
                    return (
                      <>
                        <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                          Média da turma: <strong style={{ color: notaColor(parseFloat(media)) }}>{media}</strong>
                        </span>
                        <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                          Aprovados: <strong style={{ color: "#34D399" }}>{aprovados}</strong>
                          {" / "}
                          <strong style={{ color: "#FCA5A5" }}>{vals.length - aprovados} reprovados</strong>
                        </span>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {(!turmaId || !disciplina || !trimestre) && (
        <div className="flex flex-col items-center justify-center py-20 gap-3 opacity-50">
          <BookOpen size={40} style={{ color: "var(--text-muted)" }} />
          <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>
            Seleccione turma, disciplina e trimestre para lançar notas
          </p>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// ABA 2 — PAUTA DE TURMA
// ══════════════════════════════════════════════════════════════════════════════
function PautaTab() {
  const [turmaId, setTurmaId] = useState("");
  const [trimestre, setTrimestre] = useState("1");
  const pautaRef = useRef<HTMLDivElement>(null);

  const { data: turmasData } = useQuery({
    queryKey: ["turmas-list"],
    queryFn: async () => {
      const res = await api.turmas.$get();
      return res.json();
    },
  });

  const { data: pauta, isLoading } = useQuery({
    queryKey: ["pauta", turmaId, trimestre],
    queryFn: async () => {
      const res = await fetch(
        `/api/academico/pauta?turmaId=${turmaId}&trimestre=${trimestre}&anoLetivo=2025`,
        { headers: { Authorization: `Bearer ${localStorage.getItem("sigem_bearer_token")}` } }
      );
      return res.json() as Promise<{
        pauta: {
          aluno: { id: number; nome: string; apelido: string; numeroCaderneta: string };
          notas: Record<string, number | null>;
          media: number | null;
          situacao: string;
        }[];
        disciplinas: string[];
        turmaId: number;
        trimestre: number;
      }>;
    },
    enabled: !!turmaId,
  });

  const handlePrint = () => {
    window.print();
  };

  const turmaOptions = turmasData?.turmas?.map((t: any) => ({
    value: String(t.id),
    label: `${t.nome} — ${t.classe}ª Classe (${t.turno})`,
  })) ?? [];

  const turmaSel = turmasData?.turmas?.find((t: any) => String(t.id) === turmaId);

  return (
    <div>
      {/* Filters */}
      <div className="rounded-xl p-5 mb-6" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <Select
              label="Turma"
              value={turmaId}
              onChange={setTurmaId}
              options={turmaOptions}
              placeholder="Seleccionar turma..."
            />
          </div>
          <Select
            label="Trimestre"
            value={trimestre}
            onChange={setTrimestre}
            options={TRIMESTRES.map(t => ({ value: String(t.value), label: t.label }))}
          />
        </div>
      </div>

      {!turmaId ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 opacity-50">
          <ClipboardList size={40} style={{ color: "var(--text-muted)" }} />
          <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>Seleccione uma turma para ver a pauta</p>
        </div>
      ) : isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin" style={{ color: "var(--text-muted)" }} />
        </div>
      ) : !pauta?.pauta.length ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <AlertCircle size={32} style={{ color: "var(--text-muted)" }} />
          <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>Nenhuma nota lançada para esta turma neste trimestre</p>
          <p style={{ color: "var(--text-muted)", fontSize: "12px" }}>Use o separador "Lançar Notas" para começar</p>
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
          {/* Header bar */}
          <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
            <div>
              <h3 style={{ fontFamily: "Poppins", fontSize: "15px", fontWeight: 600, color: "#F1F5F9" }}>
                Pauta — {turmaSel?.nome}
              </h3>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 2 }}>
                {TRIMESTRES.find(t => String(t.value) === trimestre)?.label} · Ano Lectivo 2025
              </p>
            </div>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 rounded-lg"
              style={{ background: "rgba(249,115,22,0.12)", color: "#F97316", border: "1px solid rgba(249,115,22,0.3)", cursor: "pointer", fontSize: "13px", fontWeight: 600 }}
            >
              <Printer size={14} />
              Imprimir PDF
            </button>
          </div>

          {/* Stats summary */}
          <div className="grid grid-cols-3 gap-0" style={{ borderBottom: "1px solid var(--border)" }}>
            {[
              { label: "Total Alunos", value: pauta.pauta.length, color: "#60A5FA" },
              { label: "Aprovados", value: pauta.pauta.filter(r => r.situacao === "aprovado").length, color: "#34D399" },
              { label: "Reprovados", value: pauta.pauta.filter(r => r.situacao === "reprovado").length, color: "#FCA5A5" },
            ].map((s, i) => (
              <div
                key={s.label}
                className="flex flex-col items-center py-4"
                style={{ borderRight: i < 2 ? "1px solid var(--border)" : "none", background: "var(--bg-surface)" }}
              >
                <span style={{ fontFamily: "Poppins", fontSize: "22px", fontWeight: 700, color: s.color }}>{s.value}</span>
                <span style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: 2 }}>{s.label}</span>
              </div>
            ))}
          </div>

          {/* Table */}
          <div ref={pautaRef} style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 600 }}>
              <thead>
                <tr style={{ background: "var(--bg-surface)" }}>
                  <th style={thStyle}>#</th>
                  <th style={{ ...thStyle, textAlign: "left" }}>Aluno</th>
                  {pauta.disciplinas.map(d => (
                    <th key={d} style={thStyle} title={d}>{d.length > 6 ? d.slice(0, 6) + "." : d}</th>
                  ))}
                  <th style={{ ...thStyle, color: "#F97316" }}>Média</th>
                  <th style={thStyle}>Situação</th>
                </tr>
              </thead>
              <tbody>
                {pauta.pauta.map((row, i) => (
                  <tr
                    key={row.aluno.id}
                    style={{
                      background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)",
                      borderBottom: "1px solid var(--border-muted)",
                    }}
                  >
                    <td style={tdStyle}>{i + 1}</td>
                    <td style={{ ...tdStyle, textAlign: "left" }}>
                      <div style={{ fontWeight: 500, color: "#F1F5F9", fontSize: "13px" }}>
                        {row.aluno.nome} {row.aluno.apelido}
                      </div>
                      <div style={{ fontSize: "11px", color: "var(--text-muted)", fontFamily: "monospace" }}>
                        {row.aluno.numeroCaderneta}
                      </div>
                    </td>
                    {pauta.disciplinas.map(d => {
                      const n = row.notas[d];
                      return (
                        <td key={d} style={tdStyle}>
                          {n !== null && n !== undefined ? (
                            <span
                              style={{
                                display: "inline-block",
                                padding: "2px 8px",
                                borderRadius: 5,
                                background: notaBg(n),
                                color: notaColor(n),
                                fontWeight: 700,
                                fontSize: "13px",
                              }}
                            >
                              {n}
                            </span>
                          ) : (
                            <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>—</span>
                          )}
                        </td>
                      );
                    })}
                    <td style={tdStyle}>
                      <span style={{
                        fontWeight: 700,
                        fontSize: "14px",
                        color: notaColor(row.media),
                      }}>
                        {row.media ?? "—"}
                      </span>
                    </td>
                    <td style={tdStyle}>
                      <span style={{
                        display: "inline-block",
                        padding: "2px 8px",
                        borderRadius: 20,
                        fontSize: "11px",
                        fontWeight: 700,
                        background: row.situacao === "aprovado" ? "rgba(16,185,129,0.12)" : row.situacao === "reprovado" ? "rgba(239,68,68,0.12)" : "rgba(148,163,184,0.1)",
                        color: row.situacao === "aprovado" ? "#34D399" : row.situacao === "reprovado" ? "#FCA5A5" : "var(--text-muted)",
                      }}>
                        {row.situacao === "aprovado" ? "Aprovado" : row.situacao === "reprovado" ? "Reprovado" : "Sem Notas"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div
            className="px-5 py-3 flex items-center justify-between"
            style={{ borderTop: "1px solid var(--border)", background: "var(--bg-surface)" }}
          >
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              Taxa de aprovação: {pauta.pauta.length ? Math.round(pauta.pauta.filter(r => r.situacao === "aprovado").length / pauta.pauta.length * 100) : 0}%
            </span>
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              SIGEM · Módulo Académico · 2025
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// ABA 3 — MÉDIAS & ESTATÍSTICAS
// ══════════════════════════════════════════════════════════════════════════════
function MediasTab() {
  const [turmaId, setTurmaId] = useState("");
  const [search, setSearch] = useState("");

  const { data: turmasData } = useQuery({
    queryKey: ["turmas-list"],
    queryFn: async () => {
      const res = await api.turmas.$get();
      return res.json();
    },
  });

  // fetch all 3 pautas para calcular média anual
  const { data: p1 } = useQuery({
    queryKey: ["pauta", turmaId, "1"],
    queryFn: async () => {
      const res = await fetch(`/api/academico/pauta?turmaId=${turmaId}&trimestre=1&anoLetivo=2025`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("sigem_bearer_token")}` },
      });
      return res.json() as Promise<{ pauta: any[]; disciplinas: string[] }>;
    },
    enabled: !!turmaId,
  });

  const { data: p2 } = useQuery({
    queryKey: ["pauta", turmaId, "2"],
    queryFn: async () => {
      const res = await fetch(`/api/academico/pauta?turmaId=${turmaId}&trimestre=2&anoLetivo=2025`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("sigem_bearer_token")}` },
      });
      return res.json() as Promise<{ pauta: any[]; disciplinas: string[] }>;
    },
    enabled: !!turmaId,
  });

  const { data: p3 } = useQuery({
    queryKey: ["pauta", turmaId, "3"],
    queryFn: async () => {
      const res = await fetch(`/api/academico/pauta?turmaId=${turmaId}&trimestre=3&anoLetivo=2025`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("sigem_bearer_token")}` },
      });
      return res.json() as Promise<{ pauta: any[]; disciplinas: string[] }>;
    },
    enabled: !!turmaId,
  });

  const turmaOptions = turmasData?.turmas?.map((t: any) => ({
    value: String(t.id),
    label: `${t.nome} — ${t.classe}ª Classe (${t.turno})`,
  })) ?? [];

  // Combinar dados dos 3 trimestres por aluno
  const combined = (() => {
    if (!p1 && !p2 && !p3) return [];
    const map: Record<number, any> = {};

    [p1, p2, p3].forEach((p, ti) => {
      if (!p?.pauta) return;
      p.pauta.forEach((row: any) => {
        if (!map[row.aluno.id]) {
          map[row.aluno.id] = {
            aluno: row.aluno,
            t1: null, t2: null, t3: null,
          };
        }
        map[row.aluno.id][`t${ti + 1}`] = row.media;
      });
    });

    return Object.values(map).map((entry: any) => {
      const vals = [entry.t1, entry.t2, entry.t3].filter((v): v is number => v !== null);
      const mediaAnual = vals.length ? parseFloat((vals.reduce((a: number, b: number) => a + b, 0) / vals.length).toFixed(1)) : null;
      return { ...entry, mediaAnual };
    }).sort((a: any, b: any) => {
      if (a.mediaAnual === null) return 1;
      if (b.mediaAnual === null) return -1;
      return b.mediaAnual - a.mediaAnual;
    });
  })();

  const filtered = combined.filter((r: any) =>
    `${r.aluno.nome} ${r.aluno.apelido}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="rounded-xl p-5 mb-6" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Turma"
            value={turmaId}
            onChange={setTurmaId}
            options={turmaOptions}
            placeholder="Seleccionar turma..."
          />
          <div className="flex flex-col gap-1">
            <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Pesquisar aluno</label>
            <div className="relative">
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Nome do aluno..."
                style={{
                  width: "100%", padding: "9px 12px 9px 32px",
                  background: "var(--bg-surface)", border: "1px solid var(--border)",
                  borderRadius: 8, color: "#F1F5F9", fontSize: "13px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {!turmaId ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 opacity-50">
          <BarChart2 size={40} style={{ color: "var(--text-muted)" }} />
          <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>Seleccione uma turma para ver as médias</p>
        </div>
      ) : !filtered.length ? (
        <div className="flex flex-col items-center justify-center py-16 gap-2">
          <AlertCircle size={28} style={{ color: "var(--text-muted)" }} />
          <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>Nenhuma nota encontrada</p>
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
          <div className="px-5 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
            <h3 style={{ fontFamily: "Poppins", fontSize: "15px", fontWeight: 600, color: "#F1F5F9" }}>
              Médias por Aluno — Ano Lectivo 2025
            </h3>
            <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 2 }}>
              Classificação por ordem decrescente de média anual
            </p>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "var(--bg-surface)" }}>
                  <th style={{ ...thStyle, width: 40 }}>Rank</th>
                  <th style={{ ...thStyle, textAlign: "left" }}>Aluno</th>
                  <th style={thStyle}>1º Trim.</th>
                  <th style={thStyle}>2º Trim.</th>
                  <th style={thStyle}>3º Trim.</th>
                  <th style={{ ...thStyle, color: "#F97316" }}>Média Anual</th>
                  <th style={thStyle}>Situação</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row: any, i: number) => (
                  <tr
                    key={row.aluno.id}
                    style={{
                      background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)",
                      borderBottom: "1px solid var(--border-muted)",
                    }}
                  >
                    <td style={tdStyle}>
                      <span style={{
                        display: "inline-flex", alignItems: "center", justifyContent: "center",
                        width: 24, height: 24, borderRadius: "50%", fontSize: "11px", fontWeight: 700,
                        background: i === 0 ? "rgba(251,191,36,0.2)" : i === 1 ? "rgba(148,163,184,0.15)" : i === 2 ? "rgba(217,119,6,0.15)" : "transparent",
                        color: i === 0 ? "#FCD34D" : i === 1 ? "#94A3B8" : i === 2 ? "#D97706" : "var(--text-muted)",
                      }}>
                        {i + 1}
                      </span>
                    </td>
                    <td style={{ ...tdStyle, textAlign: "left" }}>
                      <span style={{ fontWeight: 500, color: "#F1F5F9", fontSize: "13px" }}>
                        {row.aluno.nome} {row.aluno.apelido}
                      </span>
                    </td>
                    {[row.t1, row.t2, row.t3].map((m: number | null, ti: number) => (
                      <td key={ti} style={tdStyle}>
                        {m !== null ? (
                          <span style={{ color: notaColor(m), fontWeight: 600, fontSize: "13px" }}>{m}</span>
                        ) : (
                          <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>—</span>
                        )}
                      </td>
                    ))}
                    <td style={tdStyle}>
                      <span style={{
                        fontFamily: "Poppins", fontSize: "15px", fontWeight: 700,
                        color: notaColor(row.mediaAnual),
                      }}>
                        {row.mediaAnual ?? "—"}
                      </span>
                    </td>
                    <td style={tdStyle}>
                      {row.mediaAnual !== null ? (
                        <span style={{
                          display: "inline-block", padding: "2px 10px", borderRadius: 20,
                          fontSize: "11px", fontWeight: 700,
                          background: row.mediaAnual >= 10 ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.12)",
                          color: row.mediaAnual >= 10 ? "#34D399" : "#FCA5A5",
                        }}>
                          {row.mediaAnual >= 10 ? "Aprovado" : "Reprovado"}
                        </span>
                      ) : (
                        <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Sem dados</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── shared table styles ────────────────────────────────────────────────────
const thStyle: React.CSSProperties = {
  padding: "10px 12px",
  fontSize: "11px",
  color: "var(--text-muted)",
  fontWeight: 600,
  textTransform: "uppercase",
  letterSpacing: "0.05em",
  textAlign: "center",
  whiteSpace: "nowrap",
};
const tdStyle: React.CSSProperties = {
  padding: "10px 12px",
  textAlign: "center",
  verticalAlign: "middle",
};

// ══════════════════════════════════════════════════════════════════════════════
// MAIN PAGE
// ══════════════════════════════════════════════════════════════════════════════
const TABS = [
  { id: "lancar", label: "Lançar Notas", icon: BookOpen },
  { id: "pauta",  label: "Pauta da Turma", icon: ClipboardList },
  { id: "medias", label: "Médias & Ranking", icon: BarChart2 },
];

export default function AcademicoPage() {
  const [tab, setTab] = useState("lancar");

  return (
    <div className="p-6 max-w-[1400px]">
        {/* Header */}
        <div className="mb-6">
          <h1 style={{ fontFamily: "Poppins", fontSize: "22px", fontWeight: 700, color: "#F1F5F9", marginBottom: 4 }}>
            Gestão Académica
          </h1>
          <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
            Lançamento de notas, pautas por turma e cálculo de médias
          </p>
        </div>

        {/* Tabs */}
        <div
          className="flex gap-1 p-1 rounded-xl mb-6 w-fit"
          style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
        >
          {TABS.map(t => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg transition-all"
                style={{
                  background: active ? "#1D4ED8" : "transparent",
                  color: active ? "#fff" : "var(--text-muted)",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: active ? 600 : 500,
                }}
              >
                <t.icon size={14} />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        {tab === "lancar" && <LancarNotasTab />}
        {tab === "pauta"  && <PautaTab />}
        {tab === "medias" && <MediasTab />}
      </div>
  );
}
