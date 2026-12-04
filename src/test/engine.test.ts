import { describe, expect, it } from "vitest";
import { applyAnswer, completeMission, initialState, isUnlocked, levelFromXp } from "@/lib/game/engine";

const q = { topic: "DM2", subtopic: "Resistência insulínica" };

describe("pontuação", () => {
  it("acerto vale +10 pontos", () => {
    expect(applyAnswer(initialState, { ...q, correct: true }).state.points).toBe(10);
  });
  it("erro não retira pontos", () => {
    const s = { ...initialState, points: 50 };
    expect(applyAnswer(s, { ...q, correct: false }).state.points).toBe(50);
  });
  it("acertos seguidos dão bônus de XP", () => {
    const a = applyAnswer(initialState, { ...q, correct: true }).state;
    const b = applyAnswer(a, { ...q, correct: true });
    expect(b.gain.xp).toBeGreaterThan(10);
  });
  it("caso clínico resolvido dá +30 pontos", () => {
    expect(applyAnswer(initialState, { ...q, correct: true, caseSolved: true }).gain.points).toBe(40);
  });
  it("revisar assunto antes errado dá bônus de recuperação e o marca como revisado", () => {
    const wrong = applyAnswer(initialState, { ...q, correct: false }).state;
    expect(wrong.topics["DM2"]?.pendingReview).toBe(true);
    const r = applyAnswer(wrong, { ...q, correct: true });
    expect(r.gain.points).toBe(15);
    expect(r.state.topics["DM2"]?.pendingReview).toBe(false);
  });
  it("missão concluída dá recompensa especial e libera o mapa", () => {
    const r = completeMission(initialState, "ubs");
    expect(r.gain.coins).toBeGreaterThan(0);
    expect(isUnlocked(r.state, "biblioteca")).toBe(true);
    expect(isUnlocked(initialState, "biblioteca")).toBe(false);
  });
});

describe("dificuldade e níveis", () => {
  it("sobe após 3 acertos seguidos e desce após 2 erros", () => {
    let s = initialState;
    for (let i = 0; i < 3; i++) s = applyAnswer(s, { ...q, correct: true }).state;
    expect(s.difficulty).toBe(2);
    s = applyAnswer(s, { ...q, correct: false }).state;
    s = applyAnswer(s, { ...q, correct: false }).state;
    expect(s.difficulty).toBe(1);
  });
  it("níveis seguem 0/100/300 XP", () => {
    expect(levelFromXp(99)).toBe(1);
    expect(levelFromXp(100)).toBe(2);
    expect(levelFromXp(300)).toBe(3);
  });
});

import { mostMissedTopics } from "@/lib/game/engine";
describe("assuntos mais errados", () => {
  it("lista só assuntos com erro, do mais errado ao menos errado", () => {
    const t = (correct: number, wrong: number) => ({ correct, wrong, pendingReview: false, lastMissed: "" });
    const s = { ...initialState, topics: { A: t(5, 0), B: t(1, 1), C: t(0, 3), D: t(3, 1) } };
    expect(mostMissedTopics(s).map((x) => x.topic)).toEqual(["C", "B", "D"]);
  });
});
