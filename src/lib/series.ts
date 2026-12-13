import { generalMean, subjectStats, weightedMean, type Grade, type Subject } from "./calc";

/** General average after each date on which a grade was recorded. */
export function evolution(subjects: Subject[], grades: Grade[], q1End: string) {
  const dates = [...new Set(grades.map((g) => g.date))].sort();
  return dates.map((date) => ({ date, media: generalMean(subjectStats(subjects, grades.filter((g) => g.date <= date), q1End)) }));
}
/** Weighted mean of the grades recorded in each month. */
export function monthly(grades: Grade[]) {
  const months = [...new Set(grades.map((g) => g.date.slice(0, 7)))].sort();
  return months.map((m) => ({ mese: m, media: weightedMean(grades.filter((g) => g.date.startsWith(m))) }));
}
