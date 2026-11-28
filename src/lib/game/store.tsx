import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { initialState, newAchievements } from "./engine";
import type { GameState } from "./types";

const KEY = "rota-ciclo-clinico-v1";

interface Ctx {
  state: GameState;
  ready: boolean;
  update: (fn: (s: GameState) => GameState) => string[];
  reset: () => void;
}

const GameCtx = createContext<Ctx | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>(initialState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState({ ...initialState, ...(JSON.parse(raw) as Partial<GameState>) });
    } catch {
      /* ignore corrupt save */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(state));
  }, [state, ready]);

  const update = useCallback(
    (fn: (s: GameState) => GameState) => {
      const next = fn(state);
      const unlocked = newAchievements(next);
      setState(unlocked.length ? { ...next, achievements: [...next.achievements, ...unlocked] } : next);
      return unlocked;
    },
    [state],
  );

  const reset = useCallback(() => setState(initialState), []);

  return <GameCtx.Provider value={{ state, ready, update, reset }}>{children}</GameCtx.Provider>;
}

export function useGame(): Ctx {
  const c = useContext(GameCtx);
  if (!c) throw new Error("useGame outside GameProvider");
  return c;
}
