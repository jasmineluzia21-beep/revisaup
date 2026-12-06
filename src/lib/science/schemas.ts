import { z } from "zod";
const validation = z.object({
  id: z.uuid(),
  status: z.enum(["draft", "source_checked", "human_reviewed", "needs_update"]),
  checkedAt: z.string(),
});
const source = z.object({
  name: z.string().min(1),
  updated: z.string(),
  sourceId: z.string(),
  institution: z.string(),
  url: z.url(),
  documentUpdated: z.string(),
  checkedAt: z.string().nullable(),
  section: z.string(),
  quote: z.string().min(40),
  supports: z.string().min(20),
});
export const checkedQuestionSchema = z.object({
  topic: z.string().min(1),
  subtopic: z.string(),
  stem: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  optionNotes: z.array(z.string()).length(4),
  explanation: z.object({
    concept: z.string(),
    whyWrong: z.string(),
    correctAnswer: z.string(),
    mechanism: z.string(),
    memorize: z.string(),
    practice: z.string(),
  }),
  sources: z.array(source).min(1),
  discipline: z.string(),
  difficulty: z.number().int().min(1).max(3),
  objective: z.string(),
  category: z.enum(["fundamental", "clinical"]),
  context: z.string(),
  validation,
});
export const checkedCaseSchema = z.object({
  title: z.string(),
  patient: z.string(),
  chiefComplaint: z.string(),
  hpi: z.string(),
  history: z.string(),
  vitals: z.string(),
  exam: z.string(),
  labs: z.string(),
  steps: z
    .array(z.object({ newInfo: z.string(), question: checkedQuestionSchema }))
    .min(3)
    .max(5),
});
export const checkedReviewSchema = z.object({
  title: z.string(),
  summary: z.string(),
  sections: z.array(z.object({ heading: z.string(), body: z.string() })).length(6),
  memorize: z.array(z.string()),
  sources: z.array(source).min(1),
  validation,
});
