import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Award, Lock } from "lucide-react";
import { Hud } from "@/components/game/Hud";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ACHIEVEMENTS, isMastered, levelFromXp } from "@/lib/game/engine";
import { useGame } from "@/lib/game/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/painel")({
  head: () => ({
    meta: [
      { title: "Painel de desempenho — Rota do Ciclo Clínico" },
      { name: "description", content: "Pontuação, nível, taxa de acertos, assuntos dominados e pontos fracos." },
      { property: "og:title", content: "Painel de desempenho — Rota do Ciclo Clínico" },
      { property: "og:description", content: "Acompanhe sua evolução na revisão de Medicina." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Painel,
});

function Painel() {
  const { state, update, reset } = useGame();
  const accuracy = state.answered ? Math.round((state.correct / state.answered) * 100) : 0;
  const topics = Object.entries(state.topics);
  const mastered = topics.filter(([, t]) => isMastered(t)).map(([k]) => k);
  const review = topics.filter(([, t]) => t.pendingReview);
  const maxAnswered = Math.max(1, ...state.history.map((h) => h.answered));

  const stats: [string, string | number][] = [
    ["Pontuação total", state.points], ["Nível", levelFromXp(state.xp)], ["Questões", state.answered],
    ["Taxa de acertos", `${accuracy}%`], ["Sequência atual", state.streak], ["Melhor sequência", state.bestStreak],
    ["Casos resolvidos", state.casesSolved], ["Moedas", state.coins],
  ];

  return (
    <div className="min-h-screen">
      <Hud />
      <main className="mx-auto max-w-5xl space-y-6 px-4 pb-16 pt-5">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-foreground/75 hover:text-foreground"><ArrowLeft className="size-4" /> Mapa</Link>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
          <h1 className="font-display text-3xl text-foreground">Painel de desempenho</h1>
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            Nome
            <Input className="h-9 w-36 bg-card text-card-foreground" value={state.name} maxLength={24}
              onChange={(e) => update((s) => ({ ...s, name: e.target.value || "Estudante" }))} />
          </label>
        </div>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-card p-4 text-card-foreground shadow-pixel">
              <p className="text-xs font-bold uppercase text-muted-foreground">{k}</p>
              <p className="mt-1 font-display text-2xl">{v}</p>
            </div>
          ))}
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-card p-5 text-card-foreground shadow-pixel">
            <h2 className="font-display text-lg">Assuntos dominados</h2>
            {mastered.length ? (
              <ul className="mt-3 flex flex-wrap gap-2">{mastered.map((m) => <li key={m} className="rounded-full bg-success/20 px-3 py-1 text-sm">{m}</li>)}</ul>
            ) : <p className="mt-2 text-sm text-muted-foreground">Acerte 3+ questões de um assunto com 80% de acerto para dominá-lo.</p>}
          </div>
          <div className="rounded-2xl bg-card p-5 text-card-foreground shadow-pixel">
            <h2 className="font-display text-lg">Precisam de revisão</h2>
            {review.length ? (
              <>
                <ul className="mt-3 space-y-1.5 text-sm">
                  {review.map(([k, t]) => (
                    <li key={k}><strong>{k}</strong>{t.lastMissed && <span className="text-muted-foreground"> — {t.lastMissed}</span>}</li>
                  ))}
                </ul>
                <Button asChild className="mt-4" size="sm"><Link to="/missao/$local" params={{ local: "biblioteca" }}>Fazer revisão personalizada</Link></Button>
              </>
            ) : <p className="mt-2 text-sm text-muted-foreground">Nenhum ponto fraco pendente. Continue assim!</p>}
          </div>
        </section>

        <section className="rounded-2xl bg-card p-5 text-card-foreground shadow-pixel">
          <h2 className="font-display text-lg">Histórico de evolução</h2>
          {state.history.length ? (
            <div className="mt-4 flex h-40 items-end gap-2 overflow-x-auto">
              {state.history.map((h) => (
                <div key={h.date} className="flex min-w-10 flex-1 flex-col items-center gap-1" title={`${h.correct}/${h.answered} acertos`}>
                  <span className="text-[10px] font-bold">{Math.round((h.correct / h.answered) * 100)}%</span>
                  <div className="flex w-full flex-col justify-end rounded-t-md bg-muted" style={{ height: `${(h.answered / maxAnswered) * 100}px` }}>
                    <div className="rounded-t-md bg-success" style={{ height: `${(h.correct / h.answered) * 100}%` }} />
                  </div>
                  <span className="text-[10px] text-muted-foreground">{h.date.slice(8, 10)}/{h.date.slice(5, 7)}</span>
                </div>
              ))}
            </div>
          ) : <p className="mt-2 text-sm text-muted-foreground">Seu histórico diário aparece aqui depois da primeira questão.</p>}
        </section>

        <section className="rounded-2xl bg-card p-5 text-card-foreground shadow-pixel">
          <h2 className="font-display text-lg">Conquistas e medalhas</h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {ACHIEVEMENTS.map((a) => {
              const got = state.achievements.includes(a.id);
              return (
                <li key={a.id} className={cn("rounded-xl border-2 p-3 text-center", got ? "border-coin bg-coin/15" : "border-border opacity-60")}>
                  {got ? <Award className="mx-auto size-7 text-coin" /> : <Lock className="mx-auto size-6" />}
                  <p className="mt-1 text-sm font-bold">{a.name}</p>
                  <p className="text-xs text-muted-foreground">{a.description}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="text-center">
          <Button variant="ghost" className="text-foreground/60" onClick={() => { if (confirm("Apagar todo o progresso?")) reset(); }}>
            Recomeçar jogo
          </Button>
        </div>
      </main>
    </div>
  );
}
