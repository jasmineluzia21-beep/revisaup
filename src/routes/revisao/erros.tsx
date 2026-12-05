import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { ArrowLeft, Loader2, Target } from "lucide-react";
import { Hud } from "@/components/game/Hud";
import { QuestionCard } from "@/components/game/QuestionCard";
import { Button } from "@/components/ui/button";
import { applyAnswer, mostMissedTopics } from "@/lib/game/engine";
import { useGame } from "@/lib/game/store";
import { topicSlug } from "@/lib/game/content";
import type { Question } from "@/lib/game/types";
import { generateItem } from "@/lib/tutor.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/revisao/erros")({
  head: () => ({
    meta: [
      { title: "Meus pontos fracos — Rota do Ciclo Clínico" },
      { name: "description", content: "Treine só os assuntos que você mais erra, com questões focadas." },
      { property: "og:title", content: "Meus pontos fracos — Rota do Ciclo Clínico" },
      { property: "og:description", content: "Questões focadas nos assuntos que você mais erra." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Erros,
});

function Erros() {
  const { state, ready, update } = useGame();
  const gen = useServerFn(generateItem);
  const missed = mostMissedTopics(state);
  const [chosen, setChosen] = useState<string[] | null>(null);
  const selected = chosen ?? missed.map((m) => m.topic);
  const [training, setTraining] = useState(false);
  const [q, setQ] = useState<Question | null>(null);
  const [count, setCount] = useState({ answered: 0, correct: 0 });
  const recent = useRef<string[]>([]);

  const mutation = useMutation({
    mutationFn: async () => {
      const topic = selected[Math.floor(Math.random() * selected.length)];
      if (!topic) throw new Error("Selecione um assunto para treinar.");
      const stat = state.topics[topic];
      const res = await gen({
        data: {
          kind: "question",
          focus: "revisão focada nos pontos fracos do estudante, cobrando o mecanismo por trás do erro",
          topic, difficulty: state.difficulty, reviewOf: stat?.lastMissed || topic, avoid: recent.current,
        },
      });
      if (res.kind !== "question") throw new Error(res.error ?? "Não foi possível gerar a questão.");
      return { ...res.question, topic };
    },
    onSuccess: (question) => {
      setQ(question);
      recent.current = [...recent.current, question.stem.slice(0, 200)].slice(-8);
    },
  });

  function start() { setTraining(true); setQ(null); setCount({ answered: 0, correct: 0 }); mutation.mutate(); }
  function toggle(t: string) {
    setChosen(selected.includes(t) ? selected.filter((x) => x !== t) : [...selected, t]);
  }

  return (
    <div className="min-h-screen">
      <Hud />
      <main className="mx-auto max-w-3xl space-y-5 px-4 pb-16 pt-5">
        <Link to="/revisao" className="inline-flex items-center gap-1 text-sm text-foreground/75 hover:text-foreground"><ArrowLeft className="size-4" /> Revisão</Link>
        <div>
          <h1 className="font-display text-3xl text-foreground">Meus pontos fracos</h1>
          <p className="mt-1 text-foreground/75">Os assuntos que você mais erra. Escolha quais treinar e o professor cria questões só sobre eles.</p>
        </div>

        {!ready ? null : !missed.length ? (
          <div className="rounded-2xl bg-card p-6 text-center text-card-foreground shadow-pixel">
            <p>Você ainda não errou nenhuma questão. Jogue algumas missões e seus pontos fracos aparecem aqui.</p>
            <Button asChild className="mt-4"><Link to="/">Ir ao mapa</Link></Button>
          </div>
        ) : !training ? (
          <>
            <ul className="space-y-2">
              {missed.map(({ topic, stat, rate }) => {
                const on = selected.includes(topic);
                return (
                  <li key={topic} className={cn("grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-card p-4 text-card-foreground shadow-pixel", !on && "opacity-60")}>
                    <input type="checkbox" className="size-5 accent-primary" checked={on} onChange={() => toggle(topic)} aria-label={`Treinar ${topic}`} />
                    <div className="min-w-0">
                      <p className="font-bold">{topic}</p>
                      <p className="text-xs text-muted-foreground">
                        {stat.wrong} {stat.wrong === 1 ? "erro" : "erros"} · {Math.round(rate * 100)}% de erro{stat.lastMissed && ` · último: ${stat.lastMissed}`}
                      </p>
                      <div className="mt-2 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-destructive" style={{ width: `${rate * 100}%` }} /></div>
                    </div>
                    <Link to="/revisao/$assunto" params={{ assunto: topicSlug(topic) }} className="shrink-0 text-xs underline">Ler revisão</Link>
                  </li>
                );
              })}
            </ul>
            <Button size="lg" className="w-full" disabled={!selected.length} onClick={start}>
              <Target className="size-4" /> Treinar {selected.length} {selected.length === 1 ? "assunto" : "assuntos"}
            </Button>
          </>
        ) : (
          <>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm text-foreground/80">
              <span>Acertos nesta revisão: {count.correct} de {count.answered}</span>
              <Button size="sm" variant="outline" onClick={() => setTraining(false)}>Encerrar</Button>
            </div>
            {mutation.isPending || (!q && !mutation.isError) ? (
              <div className="grid place-items-center rounded-2xl bg-card p-10 text-card-foreground shadow-pixel">
                <Loader2 className="size-8 animate-spin text-primary" />
                <p className="mt-3 text-sm text-muted-foreground">O professor está preparando uma questão sobre seus pontos fracos…</p>
              </div>
            ) : mutation.isError ? (
              <div className="rounded-2xl bg-card p-6 text-center text-card-foreground shadow-pixel">
                <p>{mutation.error.message}</p>
                <Button className="mt-4" onClick={() => mutation.mutate()}>Tentar novamente</Button>
              </div>
            ) : q ? (
              <>
                <p className="inline-block rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">Foco: {q.topic}</p>
                <QuestionCard
                  key={`${count.answered}-${q.stem.slice(0, 20)}`}
                  question={q}
                  onAnswer={(ok) => {
                    update((s) => applyAnswer(s, { topic: q.topic, subtopic: q.subtopic, correct: ok }).state);
                    setCount((c) => ({ answered: c.answered + 1, correct: c.correct + (ok ? 1 : 0) }));
                  }}
                  onNext={() => { setQ(null); mutation.mutate(); }}
                  nextLabel="Próxima questão"
                />
              </>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}
