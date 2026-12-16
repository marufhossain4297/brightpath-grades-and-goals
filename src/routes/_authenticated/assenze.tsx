import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarClock, CalendarDays, Clock, Hourglass, Info, PieChart, Plus, Trash2, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSchool, todayISO } from "@/lib/data";
import { fmt } from "@/lib/calc";
import { run } from "@/lib/mut";
import { PageHeader, Panel, Stat, Level, Empty, Ring, Notice, Row, DateTile, Pill, Field, NativeSelect, KIND_LABEL, levelColor } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/assenze")({
  head: () => ({ meta: [{ title: "Assenze — MySchool Premium" }, { name: "description", content: "Controllo ore di assenza e limite di frequenza." }] }),
  component: Assenze,
});
const KINDS = ["assenza", "parziale", "ritardo", "uscita"] as const;
const n = (s: string) => Number(s.replace(",", "."));
const MSG = { green: "Situazione tranquilla.", yellow: "Hai usato metà del limite: fai attenzione.", orange: "Sei vicino al limite: evita altre assenze.", red: "Limite superato: la validità dell'anno dipende dalle deroghe deliberate dalla scuola.", nd: "Inserisci le materie o il monte ore per calcolare il limite." };
const pct = (v: number | null, d = 1) => (v == null ? "—" : fmt(v, d) + "%");

function Assenze() {
  const { data, derived: d, refresh } = useSchool();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ date: todayISO(), kind: "assenza", hours: "", derogation: false, notes: "" });
  const [sett, setSett] = useState<{ annual: string; done: string; pct: string } | null>(null);
  if (!data || !d) return null;
  const a = d.abs, color = levelColor[a.level] ?? "var(--color-primary)";
  const s = sett ?? { annual: data.settings.annual_hours?.toString() ?? "", done: data.settings.lessons_done_hours?.toString() ?? "", pct: String(data.settings.absence_limit_pct) };
  const bar = Math.min(100, a.consumedPct ?? 0);
  return (
    <>
      <PageHeader title="Assenze" desc="Ore di assenza, limite e frequenza sempre sotto controllo." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Registra assenza</Button>} />

      <Panel>
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 sm:gap-6">
          <Ring value={a.consumedPct} size={112} stroke={11} color={color}><div><div className="tabular text-2xl font-extrabold leading-none">{pct(a.consumedPct, 0)}</div><div className="mt-1 text-[10px] font-medium text-muted-foreground">del limite</div></div></Ring>
          <div className="min-w-0">
            <Level l={a.level} />
            <p className="mt-2 text-sm font-semibold">{MSG[a.level]}</p>
            <p className="mt-1 text-xs text-muted-foreground"><b className="tabular text-foreground">{fmt(a.absentHours)} h</b> di assenza su <b className="tabular text-foreground">{fmt(a.limitHours)} h</b> consentite ({data.settings.absence_limit_pct}% del monte ore).</p>
          </div>
        </div>
        <div className="mt-5">
          <div role="progressbar" aria-label="Limite assenze consumato" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(bar)} className="relative h-3 w-full overflow-hidden rounded-full bg-muted">
            <div className="animate-grow h-full rounded-full transition-[width] duration-700" style={{ width: `${bar}%`, background: color }} />
            {[50, 75].map((t) => <span key={t} aria-hidden="true" className="absolute inset-y-0 w-px bg-card" style={{ left: `${t}%` }} />)}
          </div>
          <div className="mt-1.5 grid grid-cols-4 text-[10px] font-semibold text-muted-foreground"><span>Verde</span><span className="text-center">Giallo 50%</span><span className="text-center">Arancione 75%</span><span className="text-right">Rosso 100%</span></div>
        </div>
      </Panel>

      <Notice icon={Info} tone="warn" className="mt-4">Il limite del {data.settings.absence_limit_pct}% <b>non garantisce l'ammissione</b>: contano anche le deroghe deliberate dal collegio dei docenti e la valutazione del consiglio di classe (DPR 122/2009, art. 14 c. 7).</Notice>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Monte ore annuale" value={fmt(a.annualHours)} icon={CalendarDays} hint={a.estimated ? "stima: orario × 33 settimane" : "dato ufficiale"} />
        <Stat label="Ore svolte" value={fmt(a.lessonsDone)} icon={Clock} hint={a.lessonsDone == null ? "da inserire qui sotto" : "finora"} />
        <Stat label="Ore di assenza" value={fmt(a.absentHours)} icon={UserX} hint={`+${fmt(a.derogationHours)} h in deroga`} />
        <Stat label="Ore rimanenti" value={fmt(a.remaining)} icon={Hourglass} tone={a.level === "red" ? "bad" : a.level === "orange" ? "caution" : undefined} hint="prima del limite" />
        <Stat label="Consumato" value={pct(a.consumedPct)} icon={PieChart} tone={a.level === "red" ? "bad" : a.level === "orange" ? "caution" : undefined} hint="del limite" />
        <Stat label="Disponibile" value={pct(a.availablePct)} icon={PieChart} hint="del limite" />
        <Stat label="Giorni equivalenti" value={a.daysEquivalent == null ? "—" : "~" + fmt(a.daysEquivalent, 1)} icon={CalendarClock} hint="giorni interi rimasti" />
        <Stat label="Frequenza" value={pct(a.attendancePct)} icon={UserCheck} hint={a.attendancePct == null ? "servono le ore svolte" : "sulle ore svolte"} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Storico" desc="Assenze, ritardi e uscite registrati." right={<div className="flex flex-wrap justify-end gap-1">{KINDS.filter((k) => a.byKind[k]).map((k) => <Pill key={k}>{KIND_LABEL[k]?.split(" ")[0]} {fmt(a.byKind[k])} h</Pill>)}</div>}>
          {data.absences.length ? <ul className="space-y-2">{data.absences.map((x) => (
            <Row key={x.id}>
              <DateTile iso={x.date} />
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{KIND_LABEL[x.kind]}{x.derogation && <span className="ml-1.5 text-xs font-medium text-success-ink">· in deroga</span>}</span><span className="block truncate text-xs text-muted-foreground">{x.notes || "Nessuna nota"}</span></span>
              <span className="tabular shrink-0 text-sm font-bold">{fmt(Number(x.hours))} h</span>
              <Button size="icon" variant="ghost" aria-label="Elimina assenza" className="shrink-0 text-destructive-ink" onClick={() => run(() => supabase.from("absences").delete().eq("id", x.id), "Eliminata", refresh)}><Trash2 className="h-4 w-4" /></Button>
            </Row>
          ))}</ul> : <Empty icon={UserCheck}>Nessuna assenza registrata.</Empty>}
        </Panel>

        <Panel title="Monte ore e limite" desc="Dati usati per il calcolo. Puoi modificarli quando vuoi.">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Monte ore ufficiale"><Input inputMode="decimal" placeholder={a.estimated ? fmt(a.annualHours) : ""} value={s.annual} onChange={(e) => setSett({ ...s, annual: e.target.value })} /></Field>
            <Field label="Ore svolte finora"><Input inputMode="decimal" value={s.done} onChange={(e) => setSett({ ...s, done: e.target.value })} /></Field>
            <Field label="Limite assenze (%)"><Input inputMode="decimal" value={s.pct} onChange={(e) => setSett({ ...s, pct: e.target.value })} /></Field>
          </div>
          <Button className="mt-4 w-full sm:w-auto" variant="outline" onClick={async () => {
            const p = n(s.pct); if (!(p > 0 && p <= 100)) { toast.error("Limite non valido"); return; }
            if (await run(() => supabase.from("settings").update({ annual_hours: s.annual ? n(s.annual) : null, lessons_done_hours: s.done ? n(s.done) : null, absence_limit_pct: p }).eq("user_id", data.user_id), "Salvato", refresh)) setSett(null);
          }}>Salva dati</Button>
          <p className="mt-3 text-xs text-muted-foreground">Lascia vuoto il monte ore per usare la stima dall'orario della {data.settings.class_name} ({fmt(d.weeklyHours)} h a settimana).</p>
        </Panel>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl sm:max-w-md"><DialogHeader><DialogTitle>Registra assenza</DialogTitle><DialogDescription>Assenza intera o parziale, ritardo o uscita anticipata.</DialogDescription></DialogHeader>
          <form className="grid grid-cols-2 gap-3" onSubmit={async (e) => {
            e.preventDefault();
            const h = n(f.hours);
            if (!(h > 0 && h <= 12)) { toast.error("Inserisci le ore (tra 0 e 12)"); return; }
            if (await run(() => supabase.from("absences").insert({ user_id: data.user_id, date: f.date, kind: f.kind, hours: h, derogation: f.derogation, notes: f.notes || null }), "Assenza registrata", refresh)) { setF({ ...f, hours: "", notes: "" }); setOpen(false); }
          }}>
            <Field label="Tipo" className="col-span-2"><NativeSelect value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</NativeSelect></Field>
            <Field label="Data"><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Ore"><Input inputMode="decimal" value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} placeholder="es. 6 o 1,5" /></Field>
            <Field label="Note (facoltative)" className="col-span-2"><Input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
            <label className="col-span-2 flex min-h-12 items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm"><span>In deroga<span className="block text-xs text-muted-foreground">es. salute certificata, sport agonistico</span></span><Switch checked={f.derogation} onCheckedChange={(v) => setF({ ...f, derogation: v })} /></label>
            <Button type="submit" className="col-span-2">Salva</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
