import { LOCATIONS, topicSlug } from "@/lib/game/content";
export const SAFETY_MESSAGE =
  "Não encontrei fundamentação documental suficiente para validar esta questão.";
export const STATUS_LABELS = {
  draft: "Rascunho",
  source_checked: "Fonte conferida",
  human_reviewed: "Revisão humana",
  needs_update: "Necessita atualização",
} as const;
export type ScienceStatus = keyof typeof STATUS_LABELS;
const PRIORITY = new Set([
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
  "Pré-eclâmpsia grave e eclâmpsia",
  "Crise de asma",
  "Exacerbação de DPOC",
  "Insuficiência cardíaca descompensada",
  "Cetoacidose diabética",
]);
export const AUDIT_TOPICS = [...new Set(LOCATIONS.flatMap((l) => l.topics))]
  .map((topic) => ({
    topic,
    slug: topicSlug(topic),
    priority: PRIORITY.has(topic),
    modules: LOCATIONS.filter((l) => l.topics.includes(topic)).map((l) => l.name),
  }))
  .sort(
    (a, b) => Number(b.priority) - Number(a.priority) || a.topic.localeCompare(b.topic, "pt-BR"),
  );
export function normalizeEvidence(text: string) {
  return text.normalize("NFKC").replace(/\s+/g, " ").trim();
}
export function quoteSupported(document: string, quote: string): boolean {
  const q = normalizeEvidence(quote);
  return q.length >= 40 && normalizeEvidence(document).includes(q);
}
export function canUseItem(status: string, suspended: boolean) {
  return !suspended && (status === "source_checked" || status === "human_reviewed");
}
export function sourceChanged(oldHash: string, newHash: string) {
  return oldHash.length > 0 && oldHash !== newHash;
}
