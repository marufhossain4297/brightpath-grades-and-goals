/** Grade colours: green = positive, orange = close to insufficient, red = insufficient (< 6). */
export type GradeLevel = "good" | "near" | "bad";
export function gradeLevel(v: number): GradeLevel {
  return v < 6 ? "bad" : v < 6.5 ? "near" : "good";
}
