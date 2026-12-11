import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const NAMES: Record<string, string> = {
  "INFO RETI": "Informatica", "LAB INFO RETI": "Informatica (laboratorio)", "TECN. DISEGNO": "Tecnologie e tecniche di rappresentazione grafica",
  "LAB TEC DIS GRAFICA": "Tecn. rappresentazione grafica (laboratorio)", "LAB SCIENZE": "Scienze (laboratorio)", "RELIGIONE CATTOLICA": "Religione cattolica",
  "SCIENZE MOTORIE": "Scienze motorie",
};
const title = (s: string) => NAMES[s] ?? s.charAt(0) + s.slice(1).toLowerCase();

/** Reads the official timetable published by the school (calvino.edu.it/orario/data.json). */
export const fetchOfficialTimetable = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { className: string }) => ({ className: String(i.className).toUpperCase().slice(0, 10) }))
  .handler(async ({ data }) => {
    const res = await fetch("https://calvino.edu.it/orario/data.json", { headers: { accept: "application/json" } });
    if (!res.ok) throw new Error(`Il sito della scuola ha risposto ${res.status}`);
    const json = (await res.json()) as { giorni: string[]; lezioni: Record<string, { g: number; h: number; d: number; m: string; a: string }[]> };
    const lessons = json.lezioni[data.className];
    if (!lessons) return { found: false as const, subjects: [], slots: [] };
    const hours = new Map<string, number>();
    for (const l of lessons) hours.set(l.m, (hours.get(l.m) ?? 0) + l.d);
    return {
      found: true as const,
      subjects: [...hours].map(([code, h]) => ({ code, name: title(code), weekly_hours: h })),
      slots: lessons.map((l) => ({ day: json.giorni[l.g] ?? String(l.g), hour: l.h, duration: l.d, subject: title(l.m), room: l.a })),
    };
  });
