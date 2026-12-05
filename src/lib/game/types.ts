export type LocationId = "ubs" | "hospital" | "laboratorio" | "farmacia" | "biblioteca" | "emergencia";

export interface Explanation {
  concept: string;
  whyWrong: string;
  correctAnswer: string;
  mechanism: string;
  memorize: string;
  practice: string;
}

export interface Validation { id: string; status: "draft" | "source_checked" | "human_reviewed" | "needs_update"; checkedAt: string; }

export interface Source {
  sourceId?: string; institution?: string; url?: string; documentUpdated?: string; checkedAt?: string | null; section?: string; quote?: string; supports?: string;
  name: string;
  updated: string;
}

export interface Question {
  validation?: Validation; discipline?: string; difficulty?: number; objective?: string; category?: string; context?: string;
  topic: string;
  subtopic: string;
  stem: string;
  options: string[];
  correctIndex: number;
  optionNotes: string[];
  explanation: Explanation;
  sources: Source[];
}

export interface CaseStep {
  newInfo: string;
  question: Question;
}

export interface ClinicalCase {
  title: string;
  patient: string;
  chiefComplaint: string;
  hpi: string;
  history: string;
  vitals: string;
  exam: string;
  labs: string;
  steps: CaseStep[];
}

export interface TopicStat {
  correct: number;
  wrong: number;
  pendingReview: boolean;
  lastMissed: string;
}

export interface HistoryPoint {
  date: string;
  answered: number;
  correct: number;
  points: number;
}

export interface GameState {
  name: string;
  points: number;
  xp: number;
  coins: number;
  streak: number;
  bestStreak: number;
  answered: number;
  correct: number;
  casesSolved: number;
  recoveries: number;
  difficulty: number;
  wrongRun: number;
  introDone: boolean;
  missions: Partial<Record<LocationId, number>>;
  topics: Record<string, TopicStat>;
  achievements: string[];
  history: HistoryPoint[];
}
