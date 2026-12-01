import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Trophy, ClipboardList } from "lucide-react";
import { Hud } from "@/components/game/Hud";
import { QuestionCard } from "@/components/game/QuestionCard";
import { Button } from "@/components/ui/button";
import { getLocation, INTRO_TOPIC, MISSION_LENGTH, type LocationInfo } from "@/lib/game/content";
import { ACHIEVEMENTS, applyAnswer, completeMission, isUnlocked, levelFromXp, type Gain } from "@/lib/game/engine";
import { useGame } from "@/lib/game/store";
import type { ClinicalCase, GameState, Question } from "@/lib/game/types";
import { generateItem } from "@/lib/tutor.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/missao/$local")({
  loader: ({ params }) => {
    const loc = getLocation(params.local);
    if (!loc) throw notFound();
    return { id: loc.id };
  },
  head: ({ loaderData }) => {
    const loc = loaderData ? getLocation(loaderData.id) : undefined;
    const title = loc ? `${loc.name} — Rota do Ciclo Clínico` : "Missão — Rota do Ciclo Clínico";
    const description = loc ? `Missão na ${loc.name}: ${loc.tagline}.` : "Missão de revisão médica.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: MissionPage,
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center text-foreground">
      <Link to="/" className="underline">Local não encontrado. Voltar ao mapa</Link>
    </div>
  ),
  errorComponent: () => (
    <div className="grid min-h-screen place-items-center text-foreground">
      <Link to="/" className="underline">Algo deu errado. Voltar ao mapa</Link>
    </div>
  ),
});

type Item = { kind: "question"; question: Question; reviewOf: string } | { kind: "case"; clinicalCase: ClinicalCase; reviewOf: string };

function pickTopic(state: GameState, loc: LocationInfo, intro: boolean): { topic: string; reviewOf: string } {
  if (intro) return { topic: INTRO_TOPIC, reviewOf: "" };
  const weak = Object.entries(state.topics).filter(
    ([k, t]) => t.pendingReview && (loc.id === "biblioteca" || loc.topics.includes(k)),
  );
  const reviewChance = loc.id === "biblioteca" ? 0.7 : 0.4;
  if (weak.length && Math.random() < reviewChance) {
    const [topic, stat] = weak[Math.floor(Math.random() * weak.length)]!;
    return { topic, reviewOf: stat.lastMissed || topic };
  }
  return { topic: loc.topics[Math.floor(Math.random() * loc.topics.length)] ?? loc.topics[0]!, reviewOf: "" };
}

function MissionPage() {
  const { id } = Route.useLoaderData();
  const loc = getLocation(id)!;
  const { state, ready, update } = useGame();
  const navigate = useNavigate();
  const gen = useServerFn(generateItem);
  const [intro] = useState(() => !state.introDone && id === "ubs");
  const [idx, setIdx] = useState(0);
  const [item, setItem] = useState<Item | null>(null);
  const [step, setStep] = useState(0);
  const [floats, setFloats] = useState<{ key: number; text: string }[]>([]);
  const [finished, setFinished] = useState<{ correct: number; total: number; gain: Gain } | null>(null);
  const [missionCorrect, setMissionCorrect] = useState(0);
  const [missionAnswered, setMissionAnswered] = useState(0);
  const recent = useRef<string[]>([]);

  const mutation = useMutation({
    mutationFn: async (n: number) => {
      const { topic, reviewOf } = pickTopic(state, loc, intro);
      const kind = loc.caseAt === n ? "case" : "question";
      const res = await gen({
        data: { kind, focus: loc.focus, topic, difficulty: intro ? 1 : loc.complexCase && kind === "case" ? 3 : state.difficulty, reviewOf, avoid: recent.current, complex: kind === "case" && !!loc.complexCase },
      });
      if (res.kind === "error") throw new Error(res.error);
      return res.kind === "case"
        ? ({ kind: "case", clinicalCase: res.clinicalCase, reviewOf } as Item)
        : ({ kind: "question", question: res.question, reviewOf } as Item);
    },
    onSuccess: (it) => {
      setItem(it);
      setStep(0);
      const stem = it.kind === "case" ? it.clinicalCase.title : it.question.stem;
      recent.current = [...recent.current, stem.slice(0, 200)].slice(-8);
    },
  });

  useEffect(() => {
    if (!ready) return;
    if (!isUnlocked(state, loc.id)) {
      void navigate({ to: "/" });
      return;
    }
    // Re-run on remount: a fresh mutation observer starts idle and would otherwise spin forever.
    if (mutation.isIdle && !item) mutation.mutate(0);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  function showGain(gain: Gain, unlocked: string[], prevLevel: number, newXp: number) {
    gain.labels.forEach((text, i) => {
      const key = Date.now() + i;
      setTimeout(() => setFloats((f) => [...f, { key, text }]), i * 250);
      setTimeout(() => setFloats((f) => f.filter((x) => x.key !== key)), 1800 + i * 250);
    });
    unlocked.forEach((u) => {
      const a = ACHIEVEMENTS.find((x) => x.id === u);
      if (a) toast.success(`🏅 Conquista: ${a.name}`, { description: a.description });
    });
    const lvl = levelFromXp(newXp);
    if (lvl > prevLevel) toast(`⭐ Subiu para o nível ${lvl}!`, { description: "Novos locais podem ter sido liberados no mapa." });
  }

  function handleAnswer(q: Question, correct: boolean, isLastCaseStep: boolean) {
    const prevLevel = levelFromXp(state.xp);
    let gain: Gain | null = null;
    let newXp = state.xp;
    const unlocked = update((s) => {
      const r = applyAnswer(s, { topic: q.topic || "Geral", subtopic: q.subtopic, correct, caseSolved: isLastCaseStep });
      gain = r.gain;
      newXp = r.state.xp;
      return r.state;
    });
    if (correct) setMissionCorrect((c) => c + 1);
    setMissionAnswered((a) => a + 1);
    if (gain) showGain(gain, unlocked, prevLevel, newXp);
  }

  function next() {
    if (item?.kind === "case" && step < item.clinicalCase.steps.length - 1) {
      setStep((s) => s + 1);
      return;
    }
    const n = idx + 1;
    if (n >= MISSION_LENGTH) {
      const prevLevel = levelFromXp(state.xp);
      let gain: Gain | null = null;
      let newXp = state.xp;
      const unlocked = update((s) => {
        const r = completeMission(s, loc.id);
        gain = r.gain;
        newXp = r.state.xp;
        return r.state;
      });
      if (gain) {
        setFinished({ correct: missionCorrect, total: missionAnswered, gain });
        showGain(gain, unlocked, prevLevel, newXp);
      }
      return;
    }
    setIdx(n);
    setItem(null);
    mutation.mutate(n);
  }

  const title = intro ? "Missão introdutória: Diabetes tipo 2" : `Missão ${["hospital", "laboratorio"].includes(loc.id) ? "no" : "na"} ${loc.name}`;

  return (
    <div className="min-h-screen">
      <Hud />
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-24 z-30 flex flex-col items-center gap-1">
        {floats.map((f) => (
          <span key={f.key} className="animate-float-up rounded-full bg-primary px-3 py-1 font-display text-sm text-primary-foreground shadow-pixel">
            {f.text}
          </span>
        ))}
      </div>
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-5">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-foreground/75 hover:text-foreground">
          <ArrowLeft className="size-4" /> Mapa
        </Link>
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <h1 className="truncate font-display text-2xl text-foreground">{title}</h1>
          <div className="flex gap-1.5" aria-label={`Etapa ${Math.min(idx + 1, MISSION_LENGTH)} de ${MISSION_LENGTH}`}>
            {Array.from({ length: MISSION_LENGTH }, (_, i) => (
              <span key={i} className={cn("size-3 rounded-full", i < idx || finished ? "bg-primary" : i === idx ? "bg-accent" : "bg-secondary")} />
            ))}
          </div>
        </div>

        <div className="mt-5">
          {finished ? (
            <div className="rounded-2xl bg-card p-6 text-center text-card-foreground shadow-glow animate-in zoom-in-95">
              <Trophy className="mx-auto size-14 text-coin" />
              <h2 className="mt-3 font-display text-2xl">Missão concluída!</h2>
              <p className="mt-1 text-muted-foreground">Você acertou {finished.correct} de {finished.total} perguntas.</p>
              <p className="mt-3 font-bold">Recompensa especial: +{finished.gain.coins} moedas e +{finished.gain.xp} XP</p>
              {intro && <p className="mt-2 text-sm">A Biblioteca foi liberada. Suba de nível para abrir o resto do mapa.</p>}
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Button asChild size="lg"><Link to="/">Voltar ao mapa</Link></Button>
                {!intro && (
                  <Button size="lg" variant="outline" onClick={() => { setFinished(null); setIdx(0); setMissionCorrect(0); setMissionAnswered(0); setItem(null); mutation.mutate(0); }}>
                    Nova missão aqui
                  </Button>
                )}
              </div>
            </div>
          ) : mutation.isPending || (!item && !mutation.isError) ? (
            <div className="grid place-items-center rounded-2xl bg-card p-10 text-card-foreground shadow-pixel">
              <Loader2 className="size-8 animate-spin text-primary" />
              <p className="mt-3 text-sm text-muted-foreground">O professor está preparando {loc.caseAt === idx ? (loc.complexCase ? "um caso clínico complexo (pode levar alguns segundos)" : "um caso clínico") : "sua questão"}…</p>
            </div>
          ) : mutation.isError ? (
            <div className="rounded-2xl bg-card p-6 text-center text-card-foreground shadow-pixel">
              <p>{mutation.error.message}</p>
              <Button className="mt-4" onClick={() => mutation.mutate(idx)}>Tentar novamente</Button>
            </div>
          ) : item ? (
            <>
              {item.reviewOf && (
                <p className="mb-3 inline-block rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">
                  Revisão: {item.reviewOf}
                </p>
              )}
              {item.kind === "question" ? (
                <QuestionCard
                  key={`q-${idx}`}
                  question={item.question}
                  onAnswer={(c) => handleAnswer(item.question, c, false)}
                  onNext={next}
                  nextLabel={idx + 1 >= MISSION_LENGTH ? "Concluir missão" : "Próxima"}
                />
              ) : (
                <CaseView c={item.clinicalCase} step={step} idx={idx} onAnswer={handleAnswer} onNext={next} />
              )}
            </>
          ) : null}
        </div>
      </main>
    </div>
  );
}

function CaseView({
  c, step, idx, onAnswer, onNext,
}: {
  c: ClinicalCase;
  step: number;
  idx: number;
  onAnswer: (q: Question, correct: boolean, last: boolean) => void;
  onNext: () => void;
}) {
  const current = c.steps[step];
  if (!current) return null;
  const last = step === c.steps.length - 1;
  const rows: [string, string][] = [
    ["Paciente", c.patient], ["Queixa principal", c.chiefComplaint], ["HDA", c.hpi], ["Antecedentes", c.history],
    ["Sinais vitais", c.vitals], ["Exame físico", c.exam], ["Exames", c.labs],
  ];
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border-2 border-primary bg-secondary p-5 text-foreground">
        <p className="flex items-center gap-2 font-display text-lg"><ClipboardList className="size-5 text-primary" />Caso clínico: {c.title}</p>
        <dl className="mt-3 grid gap-2 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="grid gap-0.5 sm:grid-cols-[9rem_minmax(0,1fr)]">
              <dt className="font-bold text-primary">{k}</dt>
              <dd className="text-foreground/90">{v}</dd>
            </div>
          ))}
        </dl>
        {c.steps.slice(1, step + 1).map((s, i) => s.newInfo && (
          <div key={i} className="mt-3 rounded-xl bg-background/40 p-3 text-sm animate-in fade-in">
            <span className="font-bold text-accent">Nova informação: </span>{s.newInfo}
          </div>
        ))}
        <p className="mt-3 text-xs text-foreground/70">Pergunta {step + 1} de {c.steps.length} · +30 pontos ao resolver o caso</p>
      </div>
      <QuestionCard
        key={`c-${idx}-${step}`}
        question={current.question}
        onAnswer={(ok) => onAnswer(current.question, ok, last)}
        onNext={onNext}
        nextLabel={last ? (idx + 1 >= MISSION_LENGTH ? "Concluir missão" : "Próxima") : "Liberar próxima etapa do caso"}
      />
    </div>
  );
}
