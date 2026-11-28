import { createFileRoute, Link } from "@tanstack/react-router";
import { Lock, Sparkles } from "lucide-react";
import { Hud } from "@/components/game/Hud";
import { LOCATION_ICONS } from "@/components/game/LocationIcon";
import { LOCATIONS } from "@/lib/game/content";
import { isUnlocked, UNLOCK_LEVEL, weakTopics } from "@/lib/game/engine";
import { useGame } from "@/lib/game/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mapa — Rota do Ciclo Clínico" },
      { name: "description", content: "Explore UBS, Hospital, Laboratório, Farmácia, Biblioteca e Emergência revisando Medicina." },
      { property: "og:title", content: "Rota do Ciclo Clínico" },
      { property: "og:description", content: "RPG de revisão médica com missões, casos clínicos e professor de IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MapPage,
});

function MapPage() {
  const { state } = useGame();
  const weak = weakTopics(state);

  return (
    <div className="min-h-screen">
      <Hud />
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-6">
        <h1 className="font-display text-3xl text-foreground sm:text-4xl">Rota do Ciclo Clínico</h1>
        <p className="mt-1 text-foreground/75">Domine os fundamentos e conquiste sua vaga no ciclo clínico.</p>

        {!state.introDone ? (
          <Link
            to="/missao/$local"
            params={{ local: "ubs" }}
            className="mt-6 flex items-center gap-4 rounded-2xl bg-primary p-5 text-primary-foreground shadow-glow transition hover:-translate-y-0.5"
          >
            <span className="animate-bob text-4xl" aria-hidden>🧑‍⚕️</span>
            <span className="min-w-0">
              <span className="block font-display text-xl">Missão introdutória: Diabetes tipo 2</span>
              <span className="block text-sm opacity-90">Seu primeiro plantão na UBS. Conclua para liberar o resto do mapa.</span>
            </span>
          </Link>
        ) : weak.length > 0 ? (
          <Link
            to="/missao/$local"
            params={{ local: "biblioteca" }}
            className="mt-6 flex items-center gap-3 rounded-2xl border-2 border-accent bg-secondary p-4 text-foreground hover:bg-secondary/80"
          >
            <Sparkles className="size-6 shrink-0 text-accent" />
            <span className="min-w-0 text-sm">
              <strong className="block font-display text-base">Revisão personalizada pronta</strong>
              {weak.slice(0, 4).join(", ")}{weak.length > 4 ? "…" : ""} — vá à Biblioteca para consolidar.
            </span>
          </Link>
        ) : null}

        <section aria-label="Mapa" className="relative mt-8 overflow-hidden rounded-3xl bg-map p-4 shadow-pixel sm:p-8">
          <div aria-hidden className="pointer-events-none absolute inset-x-10 top-1/2 h-0 border-t-4 border-dashed border-map-path/50" />
          <div aria-hidden className="pointer-events-none absolute inset-y-10 left-1/2 w-0 border-l-4 border-dashed border-map-path/50" />
          <div className="relative grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-8">
            {LOCATIONS.map((loc) => {
              const Icon = LOCATION_ICONS[loc.id];
              const open = isUnlocked(state, loc.id);
              const done = state.missions[loc.id] ?? 0;
              const card = (
                <div
                  className={cn(
                    "flex h-full flex-col items-center rounded-2xl p-4 text-center transition",
                    open ? "bg-card text-card-foreground shadow-pixel hover:-translate-y-1 hover:shadow-glow" : "bg-secondary/70 text-foreground/60",
                  )}
                >
                  <div className={cn("grid size-14 place-items-center rounded-2xl", open ? "bg-primary text-primary-foreground" : "bg-background/40")}>
                    {open ? <Icon className="size-7" /> : <Lock className="size-6" />}
                  </div>
                  <h2 className="mt-3 font-display text-lg">{loc.name}</h2>
                  <p className="mt-1 text-xs leading-snug opacity-80">{loc.tagline}</p>
                  <p className="mt-2 text-xs font-bold">
                    {open
                      ? done > 0 ? `${done} ${done === 1 ? "missão concluída" : "missões concluídas"}` : "Nova missão"
                      : loc.id === "biblioteca" ? "Conclua a missão introdutória" : `Libera no nível ${UNLOCK_LEVEL[loc.id]}`}
                  </p>
                </div>
              );
              return open ? (
                <Link key={loc.id} to="/missao/$local" params={{ local: loc.id }} aria-label={loc.name}>
                  {card}
                </Link>
              ) : (
                <div key={loc.id} aria-disabled>{card}</div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
