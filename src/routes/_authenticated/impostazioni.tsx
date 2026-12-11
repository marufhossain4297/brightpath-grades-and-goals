import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/data";
import { run } from "@/lib/mut";
import { PageHeader, Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/impostazioni")({
  head: () => ({ meta: [{ title: "Impostazioni — MySchool Premium" }, { name: "description", content: "Dati della scuola, backup e ripristino." }] }),
  component: Impostazioni,
});
const FIELDS = [["school", "Scuola"], ["location", "Sede"], ["class_name", "Classe"], ["school_year", "Anno scolastico"], ["grade_year", "Anno"], ["q1_end", "Fine 1° quadrimestre"], ["website", "Sito"], ["timetable_url", "Orario"]] as const;
type K = (typeof FIELDS)[number][0];
function Impostazioni() {
  const { data, refresh } = useSchool();
  const [f, setF] = useState<Record<K, string> | null>(null);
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
      <PageHeader title="Impostazioni" />
      <Panel title="Dati scolastici">
        <div className="grid gap-3 sm:grid-cols-2">{FIELDS.map(([k, l]) => <div key={k}><Label>{l}</Label><Input type={k === "q1_end" ? "date" : "text"} value={v[k]} onChange={(e) => setF({ ...v, [k]: e.target.value })} /></div>)}</div>
        <Button className="mt-4" onClick={async () => { if (await run(() => supabase.from("settings").update(v).eq("user_id", data.user_id), "Impostazioni salvate", refresh)) setF(null); }}>Salva</Button>
        <p className="mt-3 text-xs text-muted-foreground">Scala voti fissa 1–10 con decimali. Limite assenze modificabile nella pagina Assenze.</p>
      </Panel>
      <Panel title="Backup e privacy" className="mt-6">
        <p className="mb-3 text-sm text-muted-foreground">I tuoi dati sono salvati nel tuo account e visibili solo a te. Scarica una copia quando vuoi.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={backup}><Download className="mr-1 h-4 w-4" />Scarica backup</Button>
          <Button variant="outline" asChild><label className="cursor-pointer"><Upload className="mr-1 h-4 w-4" />Ripristina backup<input type="file" accept="application/json" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) void restore(file); e.target.value = ""; }} /></label></Button>
        </div>
      </Panel>
    </>
  );
}
