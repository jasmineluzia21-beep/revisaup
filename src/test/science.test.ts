import { describe, expect, it } from "vitest";
import { AUDIT_TOPICS, canUseItem, quoteSupported, sourceChanged } from "@/lib/science/rules";
import { LOCATIONS } from "@/lib/game/content";
import { checkedQuestionSchema } from "@/lib/science/schemas";
describe("auditoria científica", () => {
  it("inclui todos os assuntos cadastrados, sem duplicatas", () => {
    expect(AUDIT_TOPICS.map((t) => t.topic).sort()).toEqual(
      [...new Set(LOCATIONS.flatMap((l) => l.topics))].sort(),
    );
  });
  for (const topic of [
    "Diabetes mellitus tipo 2",
    "Hipertensão arterial sistêmica",
    "DPOC",
    "Asma",
    "Insuficiência cardíaca",
    "Doença renal crônica",
    "Pneumonia",
    "Sepse",
    "Pré-natal",
    "Pré-eclâmpsia",
    "Diabetes gestacional",
    "Parto e puerpério",
  ])
    it(`prioriza ${topic}`, () => {
      expect(AUDIT_TOPICS.find((t) => t.topic === topic)?.priority).toBe(true);
    });
  it("mantém fundamentos na etapa posterior", () => {
    expect(AUDIT_TOPICS.find((t) => t.topic === "Anatomia e fisiologia")?.priority).toBe(false);
  });
  it("rascunho não pode ser usado", () => {
    expect(canUseItem("draft", false)).toBe(false);
  });
  it("fonte conferida pode ser usada quando não suspensa", () => {
    expect(canUseItem("source_checked", false)).toBe(true);
  });
  it("revisão humana pode ser usada quando não suspensa", () => {
    expect(canUseItem("human_reviewed", false)).toBe(true);
  });
  it("necessita atualização não pode ser usado", () => {
    expect(canUseItem("needs_update", false)).toBe(false);
  });
  it("suspensão bloqueia mesmo aprovação humana", () => {
    expect(canUseItem("human_reviewed", true)).toBe(false);
  });
  it("exige trecho literal do documento, tolerando apenas espaços", () => {
    const q =
      "A resistência à insulina associa-se à deficiência progressiva de secreção de insulina.";
    expect(quoteSupported(q, q.replaceAll(" ", "\n"))).toBe(true);
    expect(
      quoteSupported(q, "A resistência à insulina sempre decorre de infecção viral no pâncreas."),
    ).toBe(false);
  });
  it("não aceita trechos curtos sem fundamentação suficiente", () => {
    expect(quoteSupported("Insulina", "Insulina")).toBe(false);
  });
  it("detecta versão alterada após conferência anterior", () => {
    expect(sourceChanged("anterior", "nova")).toBe(true);
    expect(sourceChanged("mesma", "mesma")).toBe(false);
    expect(sourceChanged("", "primeira")).toBe(false);
  });
  it("rejeita uma questão completa quando suas referências são removidas", () => {
    const valid = {
      topic: "Diabetes mellitus tipo 2",
      subtopic: "Resistência insulínica",
      stem: "Qual mecanismo explica o quadro?",
      options: ["Resistência insulínica", "Infecção viral", "Ausência de glucagon", "Hipoglicemia"],
      correctIndex: 0,
      optionNotes: ["Correta", "Incorreta", "Incorreta", "Incorreta"],
      explanation: {
        concept: "Resistência insulínica",
        whyWrong: "Mecanismos diferentes",
        correctAnswer: "Resistência insulínica",
        mechanism: "Deficiência progressiva de secreção",
        memorize: "Resistência e deficiência",
        practice: "Hiperglicemia",
      },
      discipline: "Clínica médica",
      difficulty: 1,
      objective: "Compreender o mecanismo",
      category: "fundamental",
      context: "SUS",
      sources: [
        {
          name: "PCDT DM2",
          updated: "2026",
          sourceId: "dm2",
          institution: "Ministério da Saúde",
          url: "https://www.gov.br/saude/pt-br/assuntos/pcdt/d/diabete-melito-tipo-2.pdf",
          documentUpdated: "21/02/2026",
          checkedAt: "2026-12-04T01:04:00Z",
          section: "Página 2, introdução",
          quote:
            "A resistência à insulina associa-se à deficiência progressiva de secreção de insulina.",
          supports: "Sustenta a resistência insulínica e a deficiência progressiva.",
        },
      ],
      validation: {
        id: "00000000-0000-4000-8000-000000000001",
        status: "source_checked",
        checkedAt: "2026-12-04T01:04:00Z",
      },
    };
    expect(checkedQuestionSchema.safeParse(valid).success).toBe(true);
    expect(checkedQuestionSchema.safeParse({ ...valid, sources: [] }).success).toBe(false);
  });
});
