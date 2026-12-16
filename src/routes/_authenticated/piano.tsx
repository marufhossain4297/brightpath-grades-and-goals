import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, ClipboardList, Clock, Target } from "lucide-react";
import { useSchool, todayISO, addDays, subjectName } from "@/lib/data";
import { fmt, studyPlan } from "@/lib/calc";
import { PageHeader, Panel, Stat, GradeBadge, Empty, Meter, Pill, Row, DateTile, KIND_LABEL } from "@/components/app/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/piano")({
  head: () => ({ meta: [{ title: "Piano di studio — MySchool Premium" }, { name: "description", content: "Piano settimanale automatico basato sui tuoi voti." }] }),
  component: Piano,
});
const DAYS = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab"] as const;
function monday(iso: string) { const wd = (new Date(iso + "T00:00:00").getDay() + 6) % 7; return addDays(iso, -wd); }

function Piano() {
  const { data, derived: d } = useSchool();
  const today = todayISO(), week = monday(today), key = "myschool:plan-done:" + week;
  const todayIdx = Math.min(5, (new Date(today + "T00:00:00").getDay() + 6) % 7);
  const [day, setDay] = useState(todayIdx);
  const [done, setDone] = useState<Record<string, boolean>>({});
  useEffect(() => { try { setDone(JSON.parse(localStorage.getItem(key) ?? "{}")); } catch { setDone({}); } }, [key]);
  const plan = useMemo(() => (d ? studyPlan(d.stats, d.grades, d.upcoming) : []), [d]);
  // One-hour sessions spread over Mon–Sat in priority order.
  const sessions = useMemo(() => { let i = 0; return plan.flatMap((p) => Array.from({ length: p.hours }, (_, k) => ({ id: `${p.subject.id}:${k}`, p, day: i++ % 6 }))); }, [plan]);
  if (!data || !d) return null;
  const toggle = (id: string) => { const next = { ...done, [id]: !done[id] }; setDone(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* storage unavailable */ } };
  const total = sessions.length, completed = sessions.filter((s) => done[s.id]).length;
  const todays = sessions.filter((s) => s.day === day);
  const weekEnd = addDays(week, 6), tests = d.upcoming.filter((e) => e.date <= addDays(today, 7));
  return (
    <>
      <PageHeader title="Piano di studio" desc="Si aggiorna da solo a ogni nuovo voto o verifica. Spunta le ore di studio che hai fatto." />
      {plan.length ? <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Ore consigliate" value={total} icon={Clock} hint="questa settimana" />
          <Stat label="Completate" value={`${completed}/${total}`} icon={Check} tone={completed === total && total > 0 ? "ok" : undefined} hint="salvate su questo dispositivo" />
          <Stat label="Materie prioritarie" value={plan.filter((p) => p.priority > 0).length} icon={Target} hint="con obiettivo da raggiungere" />
          <Stat label="Verifiche imminenti" value={tests.length} icon={CalendarDays} hint="entro 7 giorni" />
        </div>

        <Panel className="mt-4" title="La tua settimana" desc={`Dal ${week.slice(8)}/${week.slice(5, 7)} al ${weekEnd.slice(8)}/${weekEnd.slice(5, 7)}`} right={<span className="tabular text-sm font-bold">{total ? Math.round((completed / total) * 100) : 0}%</span>}>
          <Meter value={total ? (completed / total) * 100 : 0} color="var(--color-success)" label="Avanzamento settimanale" />
          <div className="mt-4 grid grid-cols-6 gap-1.5">
            {DAYS.map((l, i) => { const ds = sessions.filter((s) => s.day === i), dn = ds.filter((s) => done[s.id]).length; return (
              <button key={l} type="button" aria-pressed={day === i} onClick={() => setDay(i)} className={cn("press flex min-h-16 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border text-xs font-semibold transition-colors", day === i ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground", i === todayIdx && day !== i && "border-primary/50 text-primary")}>
                <span>{l}</span><span className="tabular text-base font-extrabold leading-none">{addDays(week, i).slice(8)}</span><span className="tabular text-[10px] opacity-80">{dn}/{ds.length}</span>
              </button>); })}
          </div>
          <ul className="mt-4 space-y-2">
            {todays.length ? todays.map((s) => { const ok = !!done[s.id]; return (
              <li key={s.id}>
                <button type="button" role="checkbox" aria-checked={ok} onClick={() => toggle(s.id)} className={cn("press flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition-colors", ok ? "border-success/40 bg-success/10" : "border-border bg-card hover:bg-secondary/40")}>
                  <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition-colors", ok ? "border-success bg-success text-on-brand" : "border-input")}>{ok && <Check className="h-4 w-4 animate-pop" />}</span>
                  <span className="min-w-0 flex-1"><span className={cn("block truncate text-sm font-semibold", ok && "line-through opacity-70")}>{s.p.subject.name}</span><span className="block truncate text-xs text-muted-foreground">1 ora · {s.p.avg == null ? "preparati per il primo voto" : s.p.needed.kind === "already" ? `mantieni la media ≥ ${fmt(s.p.goal)}` : `obiettivo ${fmt(s.p.goal)}`}</span></span>
                  <GradeBadge v={s.p.avg} />
                </button>
              </li>); }) : <Empty>Nessuna sessione in questo giorno.</Empty>}
          </ul>
        </Panel>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <Panel className="lg:col-span-2" title="Priorità e obiettivi" desc="Ordinate per urgenza: distanza dall'obiettivo, insufficienze, verifiche e andamento.">
            <ul className="grid gap-3 md:grid-cols-2">{plan.map((p, i) => { const mine = sessions.filter((s) => s.p.subject.id === p.subject.id), dn = mine.filter((s) => done[s.id]).length; return (
              <li key={p.subject.id} className="rounded-xl border border-border p-3">
                <div className="flex items-center gap-3"><span className="tabular grid h-7 w-7 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground">{i + 1}</span><span className="min-w-0 flex-1 truncate text-sm font-bold">{p.subject.name}</span><GradeBadge v={p.avg} /></div>
                <div className="mt-2 flex flex-wrap gap-1.5"><Pill>{p.hours} h a settimana</Pill><Pill className="bg-muted text-muted-foreground">Obiettivo {fmt(p.goal)}</Pill>{p.upcoming > 0 && <Pill className="bg-caution/15 text-caution-ink">{p.upcoming} verifiche</Pill>}</div>
                <p className="mt-2 text-xs text-muted-foreground">{p.needed.kind === "single" ? <>Voto da raggiungere alla prossima: <b className="tabular text-foreground">{fmt(p.needed.vote)}</b></> : p.needed.kind === "multi" ? <>Servono più voti: <b className="tabular text-foreground">{p.needed.combos.slice(0, 2).map((c) => `${c.count} × ${fmt(c.vote)}`).join(" oppure ")}</b></> : p.avg == null ? "Ancora nessun voto." : "Obiettivo raggiunto: mantieni il ritmo."}</p>
                <div className="mt-2 flex items-center gap-2"><Meter className="h-1.5" value={mine.length ? (dn / mine.length) * 100 : 0} color="var(--color-success)" label={`Ore completate in ${p.subject.name}`} /><span className="tabular shrink-0 text-[11px] font-semibold text-muted-foreground">{dn}/{mine.length}</span></div>
              </li>); })}</ul>
          </Panel>
          <Panel title="Verifiche imminenti" desc="Nei prossimi 7 giorni.">
            {tests.length ? <ul className="space-y-2">{tests.map((e) => <Row key={e.id}><DateTile iso={e.date} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{e.title}</span><span className="block truncate text-xs text-muted-foreground">{KIND_LABEL[e.kind]} · {subjectName(data.subjects, e.subject_id)}</span></span></Row>)}</ul> : <Empty icon={CalendarDays}>Nessuna verifica in arrivo.</Empty>}
          </Panel>
        </div>
      </> : <Empty icon={ClipboardList}>Aggiungi le materie per generare il piano.</Empty>}
    </>
  );
}
