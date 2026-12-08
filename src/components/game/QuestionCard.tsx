import { useState } from "react";
import { CheckCircle2, XCircle, BookMarked } from "lucide-react";
import type { Question } from "@/lib/game/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LETTERS = ["A", "B", "C", "D"];

export function QuestionCard({
  question,
  onAnswer,
  onNext,
  nextLabel,
}: {
  question: Question;
  onAnswer: (correct: boolean) => void;
  onNext: () => void;
  nextLabel: string;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const correct = picked === question.correctIndex;

  function choose(i: number) {
    if (answered) return;
    setPicked(i);
    onAnswer(i === question.correctIndex);
  }

  return (
    <div className="rounded-2xl bg-card p-5 text-card-foreground shadow-pixel animate-in fade-in slide-in-from-bottom-2 sm:p-6">
      <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
        {question.topic} · {question.subtopic}
      </p>
      <p className="mt-2 text-base leading-relaxed sm:text-lg">{question.stem}</p>
      <div className="mt-5 grid gap-2.5">
        {question.options.map((opt, i) => {
          const isRight = i === question.correctIndex;
          const isPicked = i === picked;
          return (
            <button
              key={i}
              type="button"
              onClick={() => choose(i)}
              disabled={answered}
              className={cn(
                "grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-xl border-2 border-border bg-muted/40 p-3 text-left transition",
                !answered && "hover:border-primary hover:bg-primary/10",
                answered && isRight && "border-success bg-success/15",
                answered && isPicked && !isRight && "border-destructive bg-destructive/10",
                answered && !isRight && !isPicked && "opacity-60",
              )}
            >
              <span className="grid size-7 place-items-center rounded-lg bg-secondary font-display text-sm text-secondary-foreground">
                {LETTERS[i]}
              </span>
              <span className="min-w-0">
                <span className="block">{opt}</span>
                {answered && (isRight || isPicked) && (
                  <span className="mt-1 block text-sm text-muted-foreground">{question.optionNotes[i]}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="mt-5 animate-in fade-in zoom-in-95">
          {correct ? (
            <div className="rounded-xl bg-success/15 p-4">
              <p className="flex items-center gap-2 font-display text-lg text-success"><CheckCircle2 className="size-5" />Correto!</p>
              <p className="mt-2 text-sm"><strong>Mecanismo:</strong> {question.explanation.mechanism}</p>
              <p className="mt-2 text-sm"><strong>Para memorizar:</strong> {question.explanation.memorize}</p>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl bg-destructive/10 p-4 text-sm">
              <p className="flex items-center gap-2 font-display text-lg text-destructive"><XCircle className="size-5" />Vamos aprender com isso</p>
              <Item n={1} title="Conceito avaliado" text={question.explanation.concept} />
              <Item n={2} title="Por que sua resposta está incorreta" text={question.explanation.whyWrong} />
              <Item n={3} title="Resposta correta" text={`${LETTERS[question.correctIndex]}) ${question.explanation.correctAnswer}`} />
              <Item n={4} title="Mecanismo" text={question.explanation.mechanism} />
              <Item n={5} title="O que memorizar" text={question.explanation.memorize} />
              <Item n={6} title="Na prática médica" text={question.explanation.practice} />
              <p className="text-xs text-muted-foreground">Esse assunto voltará numa revisão até você dominá-lo.</p>
            </div>
          )}
          {question.sources.length > 0 && (
            <div className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
              <BookMarked className="mt-0.5 size-3.5 shrink-0" />
              <span>Fontes: {question.sources.map((s) => `${s.name} (${s.updated})`).join("; ")}. Conteúdo gerado por IA: confira na fonte original.</span>
            </div>
          )}
          <Button className="mt-4 w-full font-bold" size="lg" onClick={onNext}>{nextLabel}</Button>
        </div>
      )}
    </div>
  );
}

function Item({ n, title, text }: { n: number; title: string; text: string }) {
  return (
    <div>
      <p className="font-bold">{n}. {title}</p>
      <p className="mt-0.5 leading-relaxed">{text}</p>
    </div>
  );
}
