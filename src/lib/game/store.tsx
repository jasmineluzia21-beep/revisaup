import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { initialState, newAchievements } from "./engine";
import type { GameState } from "./types";

const KEY = "rota-ciclo-clinico-v1";

interface Ctx {
  state: GameState;
  ready: boolean;
  user: User | null;
  update: (fn: (s: GameState) => GameState) => string[];
  reset: () => void;
}

const GameCtx = createContext<Ctx | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>(initialState);
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [synced, setSynced] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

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

  // Track signed-in user
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED" || event === "INITIAL_SESSION") {
        setUser(session?.user ?? null);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // On sign-in: load cloud progress (keep whichever has more XP), else upload local
  useEffect(() => {
    if (!ready) return;
    setSynced(false);
    if (!user) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase.from("game_progress").select("state").eq("user_id", user.id).maybeSingle();
      if (cancelled) return;
      const cloud = data?.state as Partial<GameState> | undefined;
      const local = stateRef.current;
      if (cloud && (cloud.xp ?? 0) >= local.xp) {
        setState({ ...initialState, ...cloud });
      } else {
        await supabase.from("game_progress").upsert({ user_id: user.id, state: JSON.parse(JSON.stringify(local)), updated_at: new Date().toISOString() });
      }
      if (!cancelled) setSynced(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [user, ready]);

  // Save changes to the cloud (debounced)
  useEffect(() => {
    if (!user || !synced) return;
    const t = setTimeout(() => {
      void supabase.from("game_progress").upsert({ user_id: user.id, state: JSON.parse(JSON.stringify(state)), updated_at: new Date().toISOString() });
    }, 800);
    return () => clearTimeout(t);
  }, [state, user, synced]);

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

  return <GameCtx.Provider value={{ state, ready, user, update, reset }}>{children}</GameCtx.Provider>;
}

export function useGame(): Ctx {
  const c = useContext(GameCtx);
  if (!c) throw new Error("useGame outside GameProvider");
  return c;
}
