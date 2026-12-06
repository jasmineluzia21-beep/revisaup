import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { checkedQuestionSchema, checkedCaseSchema, checkedReviewSchema } from "./science/schemas";
import type { ClinicalCase, Question, Source, Validation } from "./game/types";

const input = z.object({
  kind: z.enum(["question", "case"]),
  focus: z.string().max(300),
  topic: z.string().max(120),
  difficulty: z.number().int().min(1).max(3),
  reviewOf: z.string().max(200),
  avoid: z.array(z.string().max(400)).max(10),
  complex: z.boolean().optional(),
});

export type TutorResult =
  | { kind: "question"; question: Question; error?: never }
  | { kind: "case"; clinicalCase: ClinicalCase; error?: never }
  | { kind: "error"; error: string };

function validQuestion(q: Question): boolean {
  return q.options.length === 4 && q.correctIndex >= 0 && q.correctIndex < 4;
}

export const generateItem = createServerFn({ method: "POST" })
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data }): Promise<TutorResult> => {
    const { makeQuestion, makeCase, friendlyError } = await import("./tutor.server");
    try {
      if (data.kind === "case") {
        const c = checkedCaseSchema.parse(await makeCase(data));
        if (
          c.steps.length !== (data.complex ? 5 : 3) ||
          !c.steps.every((s) => validQuestion(s.question))
        )
          throw new Error("bad case");
        return { kind: "case", clinicalCase: c };
      }
      const q = checkedQuestionSchema.parse(await makeQuestion(data));
      if (!validQuestion(q)) throw new Error("bad question");
      return { kind: "question", question: q };
    } catch (e) {
      return { kind: "error", error: friendlyError(e) };
    }
  });

export interface ReviewPage {
  validation?: Validation;
  title: string;
  summary: string;
  sections: { heading: string; body: string }[];
  memorize: string[];
  sources: Source[];
}

export const generateReview = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ topic: z.string().min(2).max(120) }).parse(d))
  .handler(async ({ data }): Promise<{ page: ReviewPage } | { error: string }> => {
    const { makeReview, friendlyError } = await import("./tutor.server");
    try {
      const page = checkedReviewSchema.parse(await makeReview(data.topic));
      if (!page.sections.length) throw new Error("empty review");
      return { page };
    } catch (e) {
      return { error: friendlyError(e) };
    }
  });
