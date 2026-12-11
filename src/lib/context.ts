import { fmt, neededVote, absenceSummary, subjectStats, generalMean, riskOf, termOf } from "./calc";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;
/** Plain-text snapshot of the student's real data, with exact calculations, for the AI. */
export function buildContext(d: { settings: Row; subjects: Row[]; grades: Row[]; absences: Row[]; events: Row[] }, today: string) {
  const subs = d.subjects.map((s) => ({ id: s.id, name: s.name, weekly_hours: Number(s.weekly_hours), target: Number(s.target) }));
  const gs = d.grades.map((g) => ({ ...g, value: Number(g.value), weight: Number(g.weight) }));
  const stats = subjectStats(subs, gs as any, d.settings.q1_end);
  const weekly = subs.reduce((a, s) => a + s.weekly_hours, 0);
  const abs = absenceSummary(d.absences.map((a) => ({ ...a, hours: Number(a.hours) })) as any, {
    weeklyHours: weekly, annualHours: d.settings.annual_hours == null ? null : Number(d.settings.annual_hours),
    lessonsDone: d.settings.lessons_done_hours == null ? null : Number(d.settings.lessons_done_hours), limitPct: Number(d.settings.absence_limit_pct),
  });
  const lines: string[] = [];
  lines.push(`Data di oggi: ${today}. Scuola: ${d.settings.school}, ${d.settings.location}. Classe ${d.settings.class_name}, a.s. ${d.settings.school_year}. Fine 1° quadrimestre: ${d.settings.q1_end}. Scala voti 1–10.`);
  lines.push(`Media generale (media delle medie ponderate per materia): ${fmt(generalMean(stats))}.`);
  lines.push("MATERIE (media ponderata | n. voti | 1°Q | 2°Q | andamento | obiettivo | voto necessario prossima verifica peso 1):");
  for (const s of stats) {
    const n = neededVote(gs.filter((g) => g.subject_id === s.subject.id), s.subject.target);
    const need = n.kind === "already" ? "obiettivo già raggiunto" : n.kind === "single" ? fmt(n.vote) : "impossibile con un voto; " + n.combos.map((c) => `${c.count}×${fmt(c.vote)}`).join(", ");
    lines.push(`- ${s.subject.name}: ${fmt(s.weighted)} | ${s.count} | ${fmt(s.t1)} | ${fmt(s.t2)} | ${s.trend == null ? "n.d." : (s.trend >= 0 ? "+" : "") + fmt(s.trend)} | ${s.subject.target} | ${s.count ? need : "nessun voto"}`);
  }
  lines.push("VOTI:");
  for (const g of gs) lines.push(`- ${g.date} ${subs.find((s) => s.id === g.subject_id)?.name}: ${g.value} (${g.kind}, peso ${g.weight}, Q${termOf(g.date, d.settings.q1_end)})${g.notes ? " – " + g.notes : ""}`);
  lines.push(`ASSENZE: monte ore ${fmt(abs.annualHours)}${abs.estimated ? " (STIMA da orario settimanale × 33 settimane)" : " (ufficiale inserito)"}; limite ${d.settings.absence_limit_pct}% = ${fmt(abs.limitHours)} h; ore di assenza conteggiate ${fmt(abs.absentHours)} (+${fmt(abs.derogationHours)} h in deroga); ore rimanenti ${fmt(abs.remaining)}; giorni equivalenti ${fmt(abs.daysEquivalent, 1)}; consumato ${fmt(abs.consumedPct, 1)}% del limite.`);
  const up = d.events.filter((e) => !e.done && e.date >= today);
  lines.push("EVENTI FUTURI:");
  for (const e of up) lines.push(`- ${e.date} ${e.kind}: ${e.title} (${subs.find((s) => s.id === e.subject_id)?.name ?? "generale"})`);
  const r = riskOf(stats, abs);
  lines.push(`Indicatore qualitativo interno di rischio: ${r.level} – ${r.reasons.join(" ")}`);
  return lines.join("\n");
}
