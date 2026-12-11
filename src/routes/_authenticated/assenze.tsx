import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSchool, todayISO } from "@/lib/data";
import { fmt } from "@/lib/calc";
import { run } from "@/lib/mut";
import { PageHeader, Panel, Stat, Level, Empty, KIND_LABEL } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/_authenticated/assenze")({
  head: () => ({ meta: [{ title: "Assenze — MySchool Premium" }, { name: "description", content: "Controllo ore di assenza e limite di frequenza." }] }),
  component: Assenze,
});
const KINDS = ["assenza", "parziale", "ritardo", "uscita"] as const;
const n = (s: string) => Number(s.replace(",", "."));
const MSG = { green: "Situazione tranquilla.", yellow: "Hai usato metà del limite: fai attenzione.", orange: "Sei vicino al limite: evita altre assenze.", red: "Limite superato: la validità dell'anno dipende dalle deroghe deliberate dalla scuola.", nd: "Inserisci le materie o il monte ore per calcolare il limite." };

function Assenze() {
  const { data, derived: d, refresh } = useSchool();
  const [f, setF] = useState({ date: todayISO(), kind: "assenza", hours: "", derogation: false, notes: "" });
  const [sett, setSett] = useState<{ annual: string; done: string; pct: string } | null>(null);
  if (!data || !d) return null;
  const a = d.abs;
  const s = sett ?? { annual: data.settings.annual_hours?.toString() ?? "", done: data.settings.lessons_done_hours?.toString() ?? "", pct: String(data.settings.absence_limit_pct) };
  return (
    <>
      <PageHeader title="Assenze" desc="Il limite del 25% non garantisce l'ammissione: valgono le deroghe deliberate dal collegio dei docenti (DPR 122/2009, art. 14 c. 7)." />
      <Panel className="mb-6" title="Stato" right={<Level l={a.level} />}>
        <Progress value={Math.min(100, a.consumedPct ?? 0)} />
        <p className="mt-2 text-sm">{MSG[a.level]}</p>
      </Panel>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Monte ore annuale" value={fmt(a.annualHours)} hint={a.estimated ? "Stima: orario settimanale × 33" : "Ufficiale"} />
        <Stat label="Ore svolte" value={fmt(a.lessonsDone)} />
        <Stat label="Ore di assenza" value={fmt(a.absentHours)} hint={`+${fmt(a.derogationHours)} h in deroga`} />
        <Stat label="Limite" value={fmt(a.limitHours)} hint={`${data.settings.absence_limit_pct}% del monte ore`} />
        <Stat label="Consumato" value={a.consumedPct == null ? "—" : fmt(a.consumedPct, 1) + "%"} tone={a.level === "red" ? "bad" : a.level === "orange" ? "caution" : undefined} />
        <Stat label="Disponibile" value={a.availablePct == null ? "—" : fmt(a.availablePct, 1) + "%"} />
        <Stat label="Ore rimanenti" value={fmt(a.remaining)} hint={`~${fmt(a.daysEquivalent, 1)} giorni`} />
        <Stat label="Frequenza" value={a.attendancePct == null ? "—" : fmt(a.attendancePct, 1) + "%"} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Registra">
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => {
            e.preventDefault();
            const h = n(f.hours);
            if (!(h > 0 && h <= 12)) { toast.error("Ore tra 0 e 12"); return; }
            if (await run(() => supabase.from("absences").insert({ user_id: data.user_id, date: f.date, kind: f.kind, hours: h, derogation: f.derogation, notes: f.notes || null }), "Assenza registrata", refresh)) setF({ ...f, hours: "", notes: "" });
          }}>
            <div><Label>Data</Label><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
            <div><Label>Tipo</Label><select className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select></div>
            <div><Label>Ore</Label><Input inputMode="decimal" value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} placeholder="es. 6 o 1,5" /></div>
            <div><Label>Note</Label><Input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><Switch checked={f.derogation} onCheckedChange={(v) => setF({ ...f, derogation: v })} />In deroga (es. salute certificata, sport agonistico)</label>
            <Button type="submit" className="sm:col-span-2">Aggiungi</Button>
          </form>
        </Panel>
        <Panel title="Dati ufficiali">
          <div className="grid gap-3 sm:grid-cols-3">
            <div><Label>Monte ore ufficiale</Label><Input inputMode="decimal" placeholder={a.estimated ? fmt(a.annualHours) : ""} value={s.annual} onChange={(e) => setSett({ ...s, annual: e.target.value })} /></div>
            <div><Label>Ore svolte</Label><Input inputMode="decimal" value={s.done} onChange={(e) => setSett({ ...s, done: e.target.value })} /></div>
            <div><Label>Limite %</Label><Input inputMode="decimal" value={s.pct} onChange={(e) => setSett({ ...s, pct: e.target.value })} /></div>
          </div>
          <Button className="mt-3" variant="outline" onClick={async () => {
            const pct = n(s.pct); if (!(pct > 0 && pct <= 100)) { toast.error("Limite non valido"); return; }
            if (await run(() => supabase.from("settings").update({ annual_hours: s.annual ? n(s.annual) : null, lessons_done_hours: s.done ? n(s.done) : null, absence_limit_pct: pct }).eq("user_id", data.user_id), "Salvato", refresh)) setSett(null);
          }}>Salva</Button>
          <p className="mt-3 text-xs text-muted-foreground">Lascia vuoto il monte ore per usare la stima dall'orario della 1GII ({fmt(d.weeklyHours)} h/settimana).</p>
        </Panel>
      </div>
      <Panel title="Storico" className="mt-6">
        {data.absences.length ? <ul className="divide-y text-sm">{data.absences.map((x) => (
          <li key={x.id} className="flex items-center justify-between gap-2 py-2"><span>{x.date} · {KIND_LABEL[x.kind]} · <b>{fmt(Number(x.hours))} h</b>{x.derogation && " · deroga"}{x.notes && ` · ${x.notes}`}</span>
            <Button size="icon" variant="ghost" aria-label="Elimina" onClick={() => run(() => supabase.from("absences").delete().eq("id", x.id), "Eliminata", refresh)}><Trash2 className="h-4 w-4" /></Button></li>
        ))}</ul> : <Empty>Nessuna assenza registrata.</Empty>}
      </Panel>
    </>
  );
}
