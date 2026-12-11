// Pure school math. All averages are on a 1–10 scale with decimals.
export type Grade = { id?: string; subject_id: string; value: number; weight: number; date: string; kind?: string };
export type Subject = { id: string; name: string; weekly_hours: number; target: number };
export type Absence = { hours: number; derogation: boolean; kind: string; date: string };

export const MIN_GRADE = 1;
export const MAX_GRADE = 10;
export const isValidGrade = (v: number) => Number.isFinite(v) && v >= MIN_GRADE && v <= MAX_GRADE;
export const round2 = (n: number) => Math.round(n * 100) / 100;
export const fmt = (n: number | null | undefined, d = 2) =>
  n == null || !Number.isFinite(n) ? "—" : n.toLocaleString("it-IT", { maximumFractionDigits: d, minimumFractionDigits: 0 });

export function arithmeticMean(gs: { value: number }[]): number | null {
  if (!gs.length) return null;
  return gs.reduce((s, g) => s + Number(g.value), 0) / gs.length;
}
export function weightedMean(gs: { value: number; weight: number }[]): number | null {
  const W = gs.reduce((s, g) => s + Number(g.weight), 0);
  if (!gs.length || W <= 0) return null;
  return gs.reduce((s, g) => s + Number(g.value) * Number(g.weight), 0) / W;
}
export function termOf(date: string, q1End: string): 1 | 2 {
  return date <= q1End ? 1 : 2;
}

export type SubjectStat = {
  subject: Subject; count: number; weighted: number | null; arithmetic: number | null;
  t1: number | null; t2: number | null; trend: number | null; status: "nd" | "ok" | "insuff" | "grave";
};
export function statusOf(avg: number | null): SubjectStat["status"] {
  if (avg == null) return "nd";
  if (avg >= 6) return "ok";
  if (avg >= 5) return "insuff";
  return "grave";
}
/** Trend = weighted mean of the most recent half minus the older half (needs ≥ 2 grades). */
export function trendOf(gs: Grade[]): number | null {
  if (gs.length < 2) return null;
  const s = [...gs].sort((a, b) => a.date.localeCompare(b.date));
  const h = Math.floor(s.length / 2);
  const a = weightedMean(s.slice(0, h)), b = weightedMean(s.slice(h));
  return a == null || b == null ? null : b - a;
}
export function subjectStats(subjects: Subject[], grades: Grade[], q1End: string): SubjectStat[] {
  return subjects.map((subject) => {
    const gs = grades.filter((g) => g.subject_id === subject.id);
    const w = weightedMean(gs);
    return {
      subject, count: gs.length, weighted: w, arithmetic: arithmeticMean(gs),
      t1: weightedMean(gs.filter((g) => termOf(g.date, q1End) === 1)),
      t2: weightedMean(gs.filter((g) => termOf(g.date, q1End) === 2)),
      trend: trendOf(gs), status: statusOf(w),
    };
  });
}
/** General average = mean of the weighted subject averages (subjects without grades excluded). */
export function generalMean(stats: { weighted: number | null }[]): number | null {
  const v = stats.map((s) => s.weighted).filter((x): x is number => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

export type Needed =
  | { kind: "already"; current: number | null }
  | { kind: "single"; vote: number; current: number | null }
  | { kind: "multi"; current: number | null; combos: { vote: number; count: number }[] };
/** Vote needed in the next test (weight w) to reach target; if >10, combos of equal future votes. */
export function neededVote(gs: { value: number; weight: number }[], target: number, w = 1): Needed {
  const S = gs.reduce((s, g) => s + g.value * g.weight, 0);
  const W = gs.reduce((s, g) => s + g.weight, 0);
  const current = W > 0 ? S / W : null;
  if (current != null && current >= target - 1e-9) return { kind: "already", current };
  const x = (target * (W + w) - S) / w;
  if (x <= MAX_GRADE + 1e-9) return { kind: "single", vote: Math.max(MIN_GRADE, round2(Math.ceil(x * 100 - 1e-6) / 100)), current };
  const combos: { vote: number; count: number }[] = [];
  for (const v of [10, 9.5, 9, 8.5, 8, 7.5, 7]) {
    if (v <= target) continue;
    combos.push({ vote: v, count: votesNeeded(S, W, target, v, w) });
  }
  return { kind: "multi", current, combos };
}
/** Minimum number of future votes of value v (each weight w) to reach target. */
export function votesNeeded(S: number, W: number, target: number, v: number, w = 1): number {
  if (W === 0) return v >= target ? 1 : Infinity;
  if (v <= target) return Infinity;
  return Math.max(1, Math.ceil((target * W - S) / (w * (v - target)) - 1e-9));
}
export function meanWith(gs: { value: number; weight: number }[], extra: { value: number; weight: number }[]) {
  return weightedMean([...gs, ...extra]);
}

export type AbsenceSummary = {
  annualHours: number | null; estimated: boolean; limitHours: number | null; absentHours: number;
  derogationHours: number; remaining: number | null; consumedPct: number | null; availablePct: number | null;
  daysEquivalent: number | null; lessonsDone: number | null; attendancePct: number | null;
  level: "green" | "yellow" | "orange" | "red" | "nd"; byKind: Record<string, number>;
};
export const SCHOOL_WEEKS = 33;
export function absenceSummary(abs: Absence[], opts: { weeklyHours: number; annualHours: number | null; lessonsDone: number | null; limitPct: number }): AbsenceSummary {
  const estimated = opts.annualHours == null;
  const annual = opts.annualHours ?? (opts.weeklyHours > 0 ? opts.weeklyHours * SCHOOL_WEEKS : null);
  const absentHours = abs.filter((a) => !a.derogation).reduce((s, a) => s + Number(a.hours), 0);
  const derogationHours = abs.filter((a) => a.derogation).reduce((s, a) => s + Number(a.hours), 0);
  const byKind: Record<string, number> = {};
  for (const a of abs) byKind[a.kind] = (byKind[a.kind] ?? 0) + Number(a.hours);
  const limit = annual == null ? null : (annual * opts.limitPct) / 100;
  const remaining = limit == null ? null : limit - absentHours;
  const consumedPct = limit ? (absentHours / limit) * 100 : null;
  const dailyHours = opts.weeklyHours > 0 ? opts.weeklyHours / 5 : null;
  const level = consumedPct == null ? "nd" : consumedPct >= 100 ? "red" : consumedPct >= 75 ? "orange" : consumedPct >= 50 ? "yellow" : "green";
  return {
    annualHours: annual, estimated, limitHours: limit, absentHours, derogationHours, remaining,
    consumedPct, availablePct: consumedPct == null ? null : Math.max(0, 100 - consumedPct),
    daysEquivalent: remaining != null && dailyHours ? remaining / dailyHours : null,
    lessonsDone: opts.lessonsDone,
    attendancePct: opts.lessonsDone && opts.lessonsDone > 0 ? Math.max(0, ((opts.lessonsDone - absentHours) / opts.lessonsDone) * 100) : null,
    level, byKind,
  };
}

export type Risk = { level: "nd" | "basso" | "moderato" | "alto"; reasons: string[] };
/** Qualitative, orientative only — never a probability. */
export function riskOf(stats: SubjectStat[], abs: AbsenceSummary): Risk {
  const graded = stats.filter((s) => s.weighted != null);
  if (!graded.length) return { level: "nd", reasons: ["Nessun voto registrato: dati insufficienti per una stima."] };
  const ins = graded.filter((s) => s.status !== "ok");
  const grave = graded.filter((s) => s.status === "grave");
  const reasons: string[] = [];
  if (ins.length) reasons.push(`${ins.length} materie insufficienti (${grave.length} gravi).`);
  if (abs.level === "red") reasons.push("Limite ore di assenza superato (salvo deroghe deliberate).");
  else if (abs.level === "orange") reasons.push("Ore di assenza vicine al limite.");
  let level: Risk["level"] = "basso";
  if (ins.length >= 1 || abs.level === "orange") level = "moderato";
  if (grave.length >= 2 || ins.length >= 4 || abs.level === "red") level = "alto";
  if (!reasons.length) reasons.push("Tutte le materie con voti sono sufficienti.");
  return { level, reasons };
}

export type PlanItem = { subject: Subject; avg: number | null; priority: number; hours: number; goal: number; needed: Needed; upcoming: number };
export function studyPlan(stats: SubjectStat[], grades: Grade[], upcoming: { subject_id: string | null }[]): PlanItem[] {
  return stats
    .map((s) => {
      const gs = grades.filter((g) => g.subject_id === s.subject.id);
      const gap = s.weighted == null ? 0 : Math.max(0, s.subject.target - s.weighted);
      const up = upcoming.filter((e) => e.subject_id === s.subject.id).length;
      const priority = round2(gap * 3 + (s.status === "grave" ? 3 : s.status === "insuff" ? 1.5 : 0) + up * 1.5 + (s.trend != null && s.trend < 0 ? 1 : 0));
      const hours = Math.min(8, Math.max(1, Math.round(1 + gap * 2 + up)));
      return { subject: s.subject, avg: s.weighted, priority, hours, goal: s.subject.target, needed: neededVote(gs, s.subject.target), upcoming: up };
    })
    .sort((a, b) => b.priority - a.priority);
}
