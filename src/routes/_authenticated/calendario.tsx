import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { BellRing, CalendarDays, Check, ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSchool, todayISO, subjectName, type EventRow } from "@/lib/data";
import { run } from "@/lib/mut";
import { PageHeader, Panel, Empty, Chips, DateTile, Pill, Field, NativeSelect, Notice, KIND_LABEL } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/calendario")({
  head: () => ({ meta: [{ title: "Calendario — MySchool Premium" }, { name: "description", content: "Verifiche, interrogazioni, compiti e scadenze." }] }),
  component: Calendario,
});
const KINDS = ["verifica", "interrogazione", "compito", "progetto", "scadenza"] as const;
const DOT: Record<string, string> = { verifica: "bg-destructive", interrogazione: "bg-caution", compito: "bg-primary", progetto: "bg-success", scadenza: "bg-muted-foreground" };
const FILTER = [{ v: "all", l: "Tutti" }, ...KINDS.map((k) => ({ v: k, l: KIND_LABEL[k] ?? k }))] as const;
const WD = ["L", "M", "M", "G", "V", "S", "D"];
const pad = (x: number) => String(x).padStart(2, "0");

function Calendario() {
  const { data, refresh } = useSchool();
  const today = todayISO();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [sel, setSel] = useState<string | null>(null);
  const [kind, setKind] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ date: today, kind: "verifica", title: "", subject_id: "", notes: "" });
  const events = useMemo(() => (data?.events ?? []).filter((e) => kind === "all" || e.kind === kind), [data, kind]);
  if (!data) return null;
  const [y, m] = month.split("-").map(Number) as [number, number];
  const first = (new Date(y, m - 1, 1).getDay() + 6) % 7, count = new Date(y, m, 0).getDate();
  const shift = (by: number) => { const dt = new Date(y, m - 1 + by, 1); setMonth(`${dt.getFullYear()}-${pad(dt.getMonth() + 1)}`); setSel(null); };
  const byDay = new Map<string, EventRow[]>();
  for (const e of events) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);
  const upcoming = events.filter((e) => !e.done && e.date >= today), past = events.filter((e) => e.done || e.date < today).reverse();
  const shown = sel ? byDay.get(sel) ?? [] : upcoming;
  const item = (e: EventRow) => (
    <li key={e.id} className={cn("flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-3", (e.done || e.date < today) && "opacity-60")}>
      <DateTile iso={e.date} />
      <span className="min-w-0 flex-1"><span className={cn("block truncate text-sm font-semibold", e.done && "line-through")}>{e.title}</span>
        <span className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground"><span className={cn("h-2 w-2 shrink-0 rounded-full", DOT[e.kind])} /><span className="truncate">{KIND_LABEL[e.kind]} · {subjectName(data.subjects, e.subject_id)}</span></span></span>
      {e.date === today && !e.done && <Pill className="bg-primary text-primary-foreground">Oggi</Pill>}
      <Button size="icon" variant={e.done ? "secondary" : "ghost"} aria-label={e.done ? "Riapri evento" : "Segna come fatto"} aria-pressed={e.done} className="shrink-0" onClick={() => run(() => supabase.from("events").update({ done: !e.done }).eq("id", e.id), e.done ? "Riaperto" : "Fatto", refresh)}><Check className="h-4 w-4" /></Button>
      <Button size="icon" variant="ghost" aria-label="Elimina evento" className="shrink-0 text-destructive-ink" onClick={() => run(() => supabase.from("events").delete().eq("id", e.id), "Eliminato", refresh)}><Trash2 className="h-4 w-4" /></Button>
    </li>
  );
  return (
    <>
      <PageHeader title="Calendario" desc="Verifiche, interrogazioni, compiti, progetti e scadenze." actions={<Button onClick={() => { setF({ ...f, date: sel ?? today }); setOpen(true); }}><Plus className="h-4 w-4" />Nuovo evento</Button>} />
      <Chips options={FILTER} value={kind} onChange={setKind} className="mb-3" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
        <Panel>
          <div className="mb-3 flex items-center justify-between gap-2">
            <Button size="icon" variant="ghost" aria-label="Mese precedente" onClick={() => shift(-1)}><ChevronLeft className="h-5 w-5" /></Button>
            <div className="text-sm font-bold capitalize">{new Date(y, m - 1, 1).toLocaleDateString("it-IT", { month: "long", year: "numeric" })}</div>
            <Button size="icon" variant="ghost" aria-label="Mese successivo" onClick={() => shift(1)}><ChevronRight className="h-5 w-5" /></Button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {WD.map((w, i) => <div key={i} className="pb-1 text-[11px] font-bold text-muted-foreground">{w}</div>)}
            {Array.from({ length: first }, (_, i) => <div key={"b" + i} />)}
            {Array.from({ length: count }, (_, i) => { const iso = `${month}-${pad(i + 1)}`, ev = byDay.get(iso) ?? [], on = sel === iso; return (
              <button key={iso} type="button" aria-pressed={on} aria-label={`${i + 1}, ${ev.length} eventi`} onClick={() => setSel(on ? null : iso)}
                className={cn("press tabular relative grid h-11 cursor-pointer place-items-center rounded-xl text-sm font-semibold transition-colors", on ? "bg-primary text-primary-foreground" : iso === today ? "bg-secondary text-primary" : "hover:bg-muted")}>
                {i + 1}
                {ev.length > 0 && <span className="absolute bottom-1 flex gap-0.5">{ev.slice(0, 3).map((e) => <span key={e.id} className={cn("h-1.5 w-1.5 rounded-full", on ? "bg-primary-foreground" : DOT[e.kind])} />)}</span>}
              </button>); })}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1.5 border-t border-border pt-3 text-[11px] text-muted-foreground">{KINDS.map((k) => <span key={k} className="inline-flex items-center gap-1.5"><span className={cn("h-2 w-2 rounded-full", DOT[k])} />{KIND_LABEL[k]}</span>)}</div>
        </Panel>
        <div className="min-w-0 space-y-4">
          <Panel title={sel ? new Date(sel + "T00:00:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" }) : "Prossimi eventi"} right={sel && <Button size="sm" variant="ghost" onClick={() => setSel(null)}>Mostra tutti</Button>}>
            {shown.length ? <ul className="space-y-2">{shown.map(item)}</ul> : <Empty icon={CalendarDays}>{sel ? "Nessun evento in questo giorno." : "Nessun evento in programma."}</Empty>}
          </Panel>
          {!sel && past.length > 0 && <Panel title="Passati e completati"><ul className="space-y-2">{past.slice(0, 20).map(item)}</ul></Panel>}
          <Notice icon={BellRing}>I promemoria per gli eventi dei prossimi 3 giorni compaiono nella campanella in alto.</Notice>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl sm:max-w-md"><DialogHeader><DialogTitle>Nuovo evento</DialogTitle><DialogDescription>Aggiungi una verifica, un compito o una scadenza.</DialogDescription></DialogHeader>
          <form className="grid grid-cols-2 gap-3" onSubmit={async (e) => {
            e.preventDefault();
            if (!f.title.trim()) { toast.error("Inserisci un titolo"); return; }
            if (await run(() => supabase.from("events").insert({ user_id: data.user_id, date: f.date, kind: f.kind, title: f.title.trim(), subject_id: f.subject_id || null, notes: f.notes || null }), "Evento aggiunto", refresh)) { setF({ ...f, title: "", notes: "" }); setOpen(false); }
          }}>
            <Field label="Titolo" className="col-span-2"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="es. Verifica equazioni" maxLength={120} /></Field>
            <Field label="Tipo"><NativeSelect value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</NativeSelect></Field>
            <Field label="Data"><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Materia" className="col-span-2"><NativeSelect value={f.subject_id} onChange={(e) => setF({ ...f, subject_id: e.target.value })}><option value="">Generale</option>{data.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</NativeSelect></Field>
            <Button type="submit" className="col-span-2">Salva evento</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
