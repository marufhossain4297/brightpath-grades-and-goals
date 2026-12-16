import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight, Download, Moon, Save, ShieldCheck, Sun, Upload, UserRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/data";
import { run } from "@/lib/mut";
import { PageHeader, Panel, Field } from "@/components/app/ui";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/impostazioni")({
  head: () => ({ meta: [{ title: "Impostazioni — MySchool Premium" }, { name: "description", content: "Dati della scuola, backup e ripristino." }] }),
  component: Impostazioni,
});
const FIELDS = [["school", "Scuola"], ["location", "Sede"], ["class_name", "Classe"], ["school_year", "Anno scolastico"], ["grade_year", "Anno"], ["q1_end", "Fine 1° quadrimestre"], ["website", "Sito"], ["timetable_url", "Orario"]] as const;
type K = (typeof FIELDS)[number][0];
function Impostazioni() {
  const { data, refresh } = useSchool();
  const [f, setF] = useState<Record<K, string> | null>(null);
  const { dark, set } = useTheme();
  if (!data) return null;
  const v = f ?? (Object.fromEntries(FIELDS.map(([k]) => [k, String(data.settings[k] ?? "")])) as Record<K, string>);
  const backup = () => {
    const { user_id: _u, ...rest } = data;
    const blob = new Blob([JSON.stringify({ app: "myschool-premium", exported: new Date().toISOString(), ...rest }, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `myschool-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };
  const restore = async (file: File) => {
    try {
      const b = JSON.parse(await file.text());
      if (b.app !== "myschool-premium") throw new Error("File non valido");
      if (!confirm("Il ripristino aggiunge materie, voti, assenze ed eventi del backup ai dati attuali. Continuare?")) return;
      const uid = data.user_id; const map: Record<string, string> = {};
      for (const s of b.subjects ?? []) {
        const ex = data.subjects.find((x) => x.name === s.name);
        if (ex) { map[s.id] = ex.id; continue; }
        const r = await supabase.from("subjects").insert({ user_id: uid, name: s.name, weekly_hours: s.weekly_hours, target: s.target }).select("id").single();
        if (r.error) throw r.error; map[s.id] = r.data.id;
      }
      const g = (b.grades ?? []).filter((x: { subject_id: string }) => map[x.subject_id]).map((x: Record<string, unknown>) => ({ user_id: uid, subject_id: map[x["subject_id"] as string]!, value: Number(x["value"]), weight: Number(x["weight"]), date: String(x["date"]), kind: String(x["kind"]), notes: (x["notes"] as string) ?? null }));
      const a = (b.absences ?? []).map((x: Record<string, unknown>) => ({ user_id: uid, date: String(x["date"]), kind: String(x["kind"]), hours: Number(x["hours"]), derogation: !!x["derogation"], notes: (x["notes"] as string) ?? null }));
      const e = (b.events ?? []).map((x: Record<string, unknown>) => ({ user_id: uid, date: String(x["date"]), kind: String(x["kind"]), title: String(x["title"]), done: !!x["done"], subject_id: x["subject_id"] ? map[x["subject_id"] as string] ?? null : null, notes: (x["notes"] as string) ?? null }));
      for (const [t, rows] of [["grades", g], ["absences", a], ["events", e]] as const) if (rows.length) { const r = await supabase.from(t).insert(rows as never); if (r.error) throw r.error; }
      toast.success("Backup ripristinato"); refresh();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Ripristino fallito"); }
  };
  return (
    <>
      <PageHeader title="Impostazioni" desc="Preferenze, dati della scuola e copie di sicurezza." />
      <div className="grid gap-4 lg:grid-cols-3 lg:items-start">
        <Panel className="lg:col-span-2" title="Dati scolastici" desc="Usati in tutta l'app per calcoli e intestazioni.">
          <div className="grid gap-3 sm:grid-cols-2">{FIELDS.map(([k, l]) => <Field key={k} label={l}><Input type={k === "q1_end" ? "date" : "text"} value={v[k]} onChange={(e) => setF({ ...v, [k]: e.target.value })} /></Field>)}</div>
          <Button className="mt-4 w-full sm:w-auto" disabled={!f} onClick={async () => { if (await run(() => supabase.from("settings").update(v).eq("user_id", data.user_id), "Impostazioni salvate", refresh)) setF(null); }}><Save className="h-4 w-4" />Salva modifiche</Button>
          <p className="mt-3 text-xs text-muted-foreground">Scala voti fissa da 1 a 10 con decimali. Il limite assenze si modifica nella pagina Assenze.</p>
        </Panel>
        <div className="space-y-4">
          <Panel title="Aspetto" desc="Scegli il tema dell'app.">
            <div className="grid grid-cols-2 gap-2">
              {([[false, "Chiaro", Sun], [true, "Scuro", Moon]] as const).map(([dk, l, I]) => (
                <button key={l} type="button" aria-pressed={dark === dk} onClick={() => set(dk)} className={cn("press flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold transition-colors", dark === dk ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground")}><I className="h-5 w-5" />{l}</button>
              ))}
            </div>
          </Panel>
          <Panel title="Backup e privacy" desc="I tuoi dati sono nel tuo account e visibili solo a te.">
            <div className="grid gap-2">
              <Button variant="outline" onClick={backup}><Download className="h-4 w-4" />Scarica backup</Button>
              <Button variant="outline" asChild><label className="cursor-pointer"><Upload className="h-4 w-4" />Ripristina backup<input type="file" accept="application/json" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) void restore(file); e.target.value = ""; }} /></label></Button>
            </div>
            <div className="mt-3 flex items-start gap-2 text-xs text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success-ink" />Il ripristino aggiunge i dati del backup a quelli attuali, senza cancellare nulla.</div>
          </Panel>
          <Button asChild variant="ghost" className="w-full justify-between"><Link to="/profilo"><span className="inline-flex items-center gap-2"><UserRound className="h-4 w-4" />Profilo e account</span><ChevronRight className="h-4 w-4" /></Link></Button>
        </div>
      </div>
    </>
  );
}
