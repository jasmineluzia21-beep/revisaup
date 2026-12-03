import { Link } from "@tanstack/react-router";
import { Coins, Flame, Star, BarChart3, User, BookOpen } from "lucide-react";
import { levelFromXp, xpForLevel } from "@/lib/game/engine";
import { useGame } from "@/lib/game/store";

export function Hud() {
  const { state, user } = useGame();
  const level = levelFromXp(state.xp);
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const pct = Math.round(((state.xp - base) / (next - base)) * 100);

  return (
    <header className="sticky top-0 z-20 border-b border-secondary bg-background/90 backdrop-blur">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
        <Link to="/" className="flex min-w-0 items-center gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-2xl shadow-pixel" aria-hidden>
            🩺
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="truncate font-display text-lg text-foreground">{state.name}</span>
              <span className="shrink-0 rounded-md bg-xp px-1.5 font-display text-xs text-foreground">Nv {level}</span>
            </div>
            <div className="mt-1 h-2.5 w-full max-w-56 overflow-hidden rounded-full bg-secondary" title={`${state.xp} / ${next} XP`}>
              <div className="h-full rounded-full bg-xp transition-all duration-700" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-[11px] text-foreground/70">{state.xp - base}/{next - base} XP para o nível {level + 1}</span>
          </div>
        </Link>
        <div className="flex items-center gap-2 text-sm font-bold sm:gap-4">
          <span className="flex items-center gap-1 text-coin" title="Moedas"><Coins className="size-4" />{state.coins}</span>
          <span className="flex items-center gap-1 text-primary" title="Pontos"><Star className="size-4" />{state.points}</span>
          <span className="hidden items-center gap-1 text-destructive sm:flex" title="Sequência"><Flame className="size-4" />{state.streak}</span>
          <Link to="/auth" className="flex items-center gap-1 rounded-lg bg-secondary px-2.5 py-1.5 text-foreground hover:bg-secondary/70" aria-label={user ? "Conta" : "Entrar"}>
            <User className="size-4" /><span className="hidden sm:inline">{user ? "Conta" : "Entrar"}</span>
          </Link>
          <Link to="/revisao" className="flex items-center gap-1 rounded-lg bg-secondary px-2.5 py-1.5 text-foreground hover:bg-secondary/70" aria-label="Revisão">
            <BookOpen className="size-4" /><span className="hidden sm:inline">Revisão</span>
          </Link>
          <Link to="/painel" className="flex items-center gap-1 rounded-lg bg-secondary px-2.5 py-1.5 text-foreground hover:bg-secondary/70" aria-label="Painel">
            <BarChart3 className="size-4" /><span className="hidden sm:inline">Painel</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
