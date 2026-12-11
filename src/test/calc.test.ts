import { describe, expect, it } from "vitest";
import { absenceSummary, isValidGrade, neededVote, votesNeeded, weightedMean, arithmeticMean, termOf, riskOf, subjectStats } from "@/lib/calc";

describe("voti", () => {
  it("accetta solo voti da 1 a 10 con decimali", () => {
    expect(isValidGrade(1)).toBe(true);
    expect(isValidGrade(6.25)).toBe(true);
    expect(isValidGrade(10)).toBe(true);
    expect(isValidGrade(0.5)).toBe(false);
    expect(isValidGrade(10.5)).toBe(false);
  });
  it("calcola media aritmetica e ponderata", () => {
    const g = [{ value: 4, weight: 1 }, { value: 8, weight: 3 }];
    expect(arithmeticMean(g)).toBe(6);
    expect(weightedMean(g)).toBe(7);
  });
  it("assegna il quadrimestre in base alla data", () => {
    expect(termOf("2027-01-31", "2027-01-31")).toBe(1);
    expect(termOf("2027-02-01", "2027-01-31")).toBe(2);
  });
});
describe("recupero", () => {
  it("voto necessario per il 6: con 4 e 5 serve 9", () => {
    const r = neededVote([{ value: 4, weight: 1 }, { value: 5, weight: 1 }], 6);
    expect(r).toMatchObject({ kind: "single", vote: 9 });
  });
  it("se un voto non basta propone combinazioni", () => {
    const r = neededVote([{ value: 2, weight: 1 }, { value: 2, weight: 1 }, { value: 3, weight: 1 }], 6);
    expect(r.kind).toBe("multi");
    // S=7, W=3: con dei 10 servono ceil((18-7)/4)=3 voti
    expect(votesNeeded(7, 3, 6, 10)).toBe(3);
  });
});
describe("assenze", () => {
  it("limite 25% su 1000 ore = 250 ore, deroghe escluse", () => {
    const s = absenceSummary([{ hours: 10, derogation: false, kind: "assenza", date: "" }, { hours: 5, derogation: true, kind: "assenza", date: "" }], { weeklyHours: 32, annualHours: 1000, lessonsDone: null, limitPct: 25 });
    expect(s.limitHours).toBe(250);
    expect(s.absentHours).toBe(10);
    expect(s.remaining).toBe(240);
    expect(s.level).toBe("green");
  });
  it("stima il monte ore da 32 ore settimanali x 33 settimane", () => {
    expect(absenceSummary([], { weeklyHours: 32, annualHours: null, lessonsDone: null, limitPct: 25 }).annualHours).toBe(1056);
  });
});
describe("rischio", () => {
  it("senza voti dichiara dati insufficienti", () => {
    const abs = absenceSummary([], { weeklyHours: 0, annualHours: null, lessonsDone: null, limitPct: 25 });
    expect(riskOf(subjectStats([{ id: "a", name: "Mat", weekly_hours: 4, target: 6 }], [], "2027-01-31"), abs).level).toBe("nd");
  });
});
