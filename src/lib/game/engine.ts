import type { GameState, LocationId, TopicStat } from "./types";

export const POINTS_CORRECT = 10;
export const POINTS_CASE = 30;
export const POINTS_RECOVERY = 5;
export const MISSION_COINS = 50;
export const MISSION_XP = 25;

export const initialState: GameState = {
  name: "Estudante",
  points: 0,
  xp: 0,
  coins: 0,
  streak: 0,
  bestStreak: 0,
  answered: 0,
  correct: 0,
  casesSolved: 0,
  recoveries: 0,
  difficulty: 1,
  wrongRun: 0,
  introDone: false,
  missions: {},
  topics: {},
  achievements: [],
  history: [],
};

/** Total XP needed to reach a level: L1=0, L2=100, L3=300, L4=600... */
export function xpForLevel(level: number): number {
  return 50 * level * (level - 1);
}

export function levelFromXp(xp: number): number {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  return level;
}

export function streakBonusXp(streak: number): number {
  if (streak < 2) return 0;
  return Math.min(streak - 1, 5) * 2;
}

export const UNLOCK_LEVEL: Record<LocationId, number> = {
  ubs: 1,
  biblioteca: 1,
  laboratorio: 2,
  farmacia: 3,
  hospital: 4,
  emergencia: 5,
};

export function isUnlocked(state: GameState, id: LocationId): boolean {
  if (id === "ubs") return true;
  if (!state.introDone) return false;
  return levelFromXp(state.xp) >= UNLOCK_LEVEL[id];
}

export interface Gain {
  points: number;
  xp: number;
  coins: number;
  labels: string[];
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function bumpHistory(state: GameState, correct: boolean, points: number): GameState["history"] {
  const d = today();
  const history = [...state.history];
  const last = history[history.length - 1];
  if (last && last.date === d) {
    history[history.length - 1] = {
      ...last,
      answered: last.answered + 1,
      correct: last.correct + (correct ? 1 : 0),
      points: last.points + points,
    };
  } else {
    history.push({ date: d, answered: 1, correct: correct ? 1 : 0, points });
  }
  return history.slice(-30);
}

export function applyAnswer(
  state: GameState,
  input: { topic: string; subtopic: string; correct: boolean; caseSolved?: boolean },
): { state: GameState; gain: Gain } {
  const gain: Gain = { points: 0, xp: 0, coins: 0, labels: [] };
  const prev: TopicStat = state.topics[input.topic] ?? {
    correct: 0,
    wrong: 0,
    pendingReview: false,
    lastMissed: "",
  };
  let topic: TopicStat;
  let streak = state.streak;
  let difficulty = state.difficulty;
  let wrongRun = state.wrongRun;
  let recoveries = state.recoveries;

  if (input.correct) {
    streak += 1;
    wrongRun = 0;
    gain.points += POINTS_CORRECT;
    gain.xp += POINTS_CORRECT;
    gain.labels.push(`+${POINTS_CORRECT} pontos`);
    const bonus = streakBonusXp(streak);
    if (bonus > 0) {
      gain.xp += bonus;
      gain.labels.push(`Sequência x${streak}: +${bonus} XP`);
    }
    if (prev.pendingReview) {
      gain.points += POINTS_RECOVERY;
      gain.xp += POINTS_RECOVERY;
      recoveries += 1;
      gain.labels.push(`Recuperação: +${POINTS_RECOVERY}`);
    }
    if (input.caseSolved) {
      gain.points += POINTS_CASE;
      gain.xp += POINTS_CASE;
      gain.labels.push(`Caso resolvido: +${POINTS_CASE}`);
    }
    if (streak % 3 === 0) difficulty = Math.min(3, difficulty + 1);
    topic = { ...prev, correct: prev.correct + 1, pendingReview: false };
  } else {
    streak = 0;
    wrongRun += 1;
    if (wrongRun >= 2) {
      difficulty = Math.max(1, difficulty - 1);
      wrongRun = 0;
    }
    topic = { ...prev, wrong: prev.wrong + 1, pendingReview: true, lastMissed: input.subtopic };
  }

  const next: GameState = {
    ...state,
    points: state.points + gain.points,
    xp: state.xp + gain.xp,
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    answered: state.answered + 1,
    correct: state.correct + (input.correct ? 1 : 0),
    casesSolved: state.casesSolved + (input.caseSolved && input.correct ? 1 : 0),
    recoveries,
    difficulty,
    wrongRun,
    topics: { ...state.topics, [input.topic]: topic },
    history: bumpHistory(state, input.correct, gain.points),
  };
  return { state: next, gain };
}

export function completeMission(state: GameState, location: LocationId): { state: GameState; gain: Gain } {
  const gain: Gain = {
    points: 0,
    xp: MISSION_XP,
    coins: MISSION_COINS,
    labels: [`Missão concluída: +${MISSION_COINS} moedas`, `+${MISSION_XP} XP`],
  };
  return {
    state: {
      ...state,
      xp: state.xp + gain.xp,
      coins: state.coins + gain.coins,
      introDone: true,
      missions: { ...state.missions, [location]: (state.missions[location] ?? 0) + 1 },
    },
    gain,
  };
}

export function isMastered(t: TopicStat): boolean {
  const total = t.correct + t.wrong;
  return t.correct >= 3 && total > 0 && t.correct / total >= 0.8 && !t.pendingReview;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  test: (s: GameState) => boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "primeiro", name: "Primeiro plantão", description: "Responda a primeira questão", test: (s) => s.answered >= 1 },
  { id: "intro", name: "Jaleco branco", description: "Conclua a missão introdutória de DM2", test: (s) => s.introDone },
  { id: "seq5", name: "Mão firme", description: "Acerte 5 seguidas", test: (s) => s.bestStreak >= 5 },
  { id: "seq10", name: "Raciocínio afiado", description: "Acerte 10 seguidas", test: (s) => s.bestStreak >= 10 },
  { id: "caso", name: "Detetive clínico", description: "Resolva um caso clínico", test: (s) => s.casesSolved >= 1 },
  { id: "recupera", name: "Volta por cima", description: "Recupere 3 assuntos errados", test: (s) => s.recoveries >= 3 },
  { id: "q50", name: "Maratonista", description: "Responda 50 questões", test: (s) => s.answered >= 50 },
  { id: "nivel5", name: "Pronto para o internato", description: "Alcance o nível 5", test: (s) => levelFromXp(s.xp) >= 5 },
];

export function newAchievements(s: GameState): string[] {
  return ACHIEVEMENTS.filter((a) => !s.achievements.includes(a.id) && a.test(s)).map((a) => a.id);
}

export function weakTopics(s: GameState): string[] {
  return Object.entries(s.topics)
    .filter(([, t]) => t.pendingReview)
    .map(([k]) => k);
}

/** Topics the player misses most: at least one error, sorted by errors, then error rate. */
export function mostMissedTopics(s: GameState, limit = 6): { topic: string; stat: TopicStat; rate: number }[] {
  return Object.entries(s.topics)
    .filter(([, t]) => t.wrong > 0)
    .map(([topic, stat]) => ({ topic, stat, rate: stat.wrong / (stat.correct + stat.wrong) }))
    .sort((a, b) => b.stat.wrong - a.stat.wrong || b.rate - a.rate)
    .slice(0, limit);
}
