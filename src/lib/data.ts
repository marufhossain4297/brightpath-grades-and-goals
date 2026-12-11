import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { absenceSummary, generalMean, riskOf, subjectStats, weightedMean, arithmeticMean, termOf } from "./calc";

export type Settings = Tables<"settings">;
export type SubjectRow = Tables<"subjects">;
export type GradeRow = Tables<"grades">;
export type AbsenceRow = Tables<"absences">;
export type EventRow = Tables<"events">;

async function uid() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Non autenticato");
  return data.user.id;
}
export async function loadAll() {
  const user_id = await uid();
  let { data: settings } = await supabase.from("settings").select("*").eq("user_id", user_id).maybeSingle();
  if (!settings) {
    const r = await supabase.from("settings").insert({ user_id }).select("*").single();
    if (r.error) throw r.error;
    settings = r.data;
  }
  const [s, g, a, e] = await Promise.all([
    supabase.from("subjects").select("*").order("name").limit(200),
    supabase.from("grades").select("*").order("date", { ascending: true }).limit(2000),
    supabase.from("absences").select("*").order("date", { ascending: false }).limit(2000),
    supabase.from("events").select("*").order("date", { ascending: true }).limit(2000),
  ]);
  for (const r of [s, g, a, e]) if (r.error) throw r.error;
  return { user_id, settings, subjects: s.data ?? [], grades: g.data ?? [], absences: a.data ?? [], events: e.data ?? [] };
}
export const schoolKey = ["school"] as const;

export function todayISO() { return new Date().toISOString().slice(0, 10); }
export function addDays(iso: string, d: number) { const x = new Date(iso + "T00:00:00"); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); }

export function useSchool() {
  const q = useQuery({ queryKey: schoolKey, queryFn: loadAll });
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: schoolKey });
  const derived = useMemo(() => {
    if (!q.data) return null;
    const { settings, subjects, grades, absences, events } = q.data;
    const g = grades.map((x) => ({ ...x, value: Number(x.value), weight: Number(x.weight) }));
    const subs = subjects.map((x) => ({ ...x, weekly_hours: Number(x.weekly_hours), target: Number(x.target) }));
    const stats = subjectStats(subs, g, settings.q1_end);
    const graded = stats.filter((s) => s.weighted != null);
    const weeklyHours = subs.reduce((a, s) => a + s.weekly_hours, 0);
    const abs = absenceSummary(absences.map((a) => ({ ...a, hours: Number(a.hours) })), {
      weeklyHours, annualHours: settings.annual_hours == null ? null : Number(settings.annual_hours),
      lessonsDone: settings.lessons_done_hours == null ? null : Number(settings.lessons_done_hours), limitPct: Number(settings.absence_limit_pct),
    });
    const today = todayISO();
    const upcoming = events.filter((e) => !e.done && e.date >= today);
    const sorted = [...graded].sort((a, b) => (b.weighted ?? 0) - (a.weighted ?? 0));
    return {
      grades: g, subjects: subs, stats, weeklyHours, abs, upcoming,
      general: generalMean(stats),
      allArithmetic: arithmeticMean(g), allWeighted: weightedMean(g),
      t1: generalMean(subjectStats(subs, g.filter((x) => termOf(x.date, settings.q1_end) === 1), settings.q1_end)),
      t2: generalMean(subjectStats(subs, g.filter((x) => termOf(x.date, settings.q1_end) === 2), settings.q1_end)),
      best: sorted[0] ?? null, worst: sorted[sorted.length - 1] ?? null,
      sufficient: graded.filter((s) => s.status === "ok").length,
      insufficient: graded.filter((s) => s.status !== "ok").length,
      grave: graded.filter((s) => s.status === "grave").length,
      risk: riskOf(stats, abs),
    };
  }, [q.data]);
  return { ...q, refresh, derived };
}
export const subjectName = (subjects: { id: string; name: string }[], id: string | null) => subjects.find((s) => s.id === id)?.name ?? "—";
