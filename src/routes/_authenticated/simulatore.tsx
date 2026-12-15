import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, FlaskConical, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { useSchool, todayISO } from "@/lib/data";
import { fmt, generalMean, isValidGrade, subjectStats } from "@/lib/calc";
import { PageHeader, Panel, GradeBadge, Empty, Field, Pill, Trend, gradeTone } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/simulatore")({ head: () => ({ meta: [{ title: "Simulatore voti — MySchool Premium" }, { name: "description", content: "Prova voti futuri senza salvarli nel registro." }] }), component: Sim });

type Hyp = { id: number; subject_id: string; value: number; weight: number };

function Sim() {
  const { data, derived: d } = useSchool();
  const [hyp, setHyp] = useState<Hyp[]>([]);
  const [sub, setSub] = useState(""); const [v, setV] = useState("8"); const [w, setW] = useState("1");
  if (!data || !d) return null;
  const simGrades = [...d.grades, ...hyp.map((h) => ({ ...h, date: todayISO(), kind: "scritto" }))];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const after = subjectStats(d.subjects, simGrades as any, data.settings.q1_end);
  const genAfter = generalMean(after);
  const val = Number(v.replace(",", ".")), wt = Number(w.replace(",", "."));
  const diff = d.general != null && genAfter != null ? genAfter - d.general : null;
  const touched = after.filter((a) => hyp.some((h) => h.subject_id === a.subject.id));
  return (
    <>
      <PageHeader title="Simulatore" desc="Prova uno o più voti futuri: niente viene salvato nel registro reale."
        actions={hyp.length > 0 ? <Button variant="outline" onClick={() => setHyp([])}><RotateCcw className="h-4 w-4" />Azzera simulazione</Button> : undefined} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-6">
        <Panel title="Aggiungi un voto ipotetico">
          <form className="grid gap-3" onSubmit={(e) => {
            e.preventDefault();
            if (!sub) { toast.error("Scegli una materia"); return; }
            if (!isValidGrade(val)) { toast.error("Il voto deve essere tra 1 e 10"); return; }
            if (!(wt > 0)) { toast.error("Il peso deve essere maggiore di 0"); return; }
            setHyp([...hyp, { id: Date.now(), subject_id: sub, value: val, weight: wt }]);
          }}>
            <Field label="Materia"><Select value={sub} onValueChange={setSub}><SelectTrigger aria-label="Materia"><SelectValue placeholder="Scegli la materia" /></SelectTrigger><SelectContent>{d.subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Voto (1–10)"><Input aria-label="Voto ipotetico" inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} aria-invalid={!isValidGrade(val)} /></Field>
              <Field label="Peso"><Input aria-label="Peso" inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} /></Field>
            </div>
            <Button size="lg" disabled={!d.subjects.length}><FlaskConical className="h-4 w-4" />Simula voto</Button>
          </form>
          {hyp.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{hyp.map((h) => (
            <li key={h.id} className="inline-flex max-w-full items-center gap-2 rounded-full bg-secondary py-1 pl-3 pr-1 text-sm text-secondary-foreground animate-pop">
              <span className="truncate">{d.subjects.find((s) => s.id === h.subject_id)?.name}</span><b className="tabular shrink-0">{fmt(h.value)}</b><span className="shrink-0 text-xs opacity-70">p. {fmt(h.weight)}</span>
              <button type="button" aria-label="Rimuovi voto ipotetico" className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-card" onClick={() => setHyp(hyp.filter((x) => x.id !== h.id))}><X className="h-3.5 w-3.5" /></button></li>))}</ul>}
        </Panel>

        <section className="rounded-3xl bg-hero p-5 text-on-brand shadow-lift animate-rise sm:p-6">
          <div className="text-sm font-medium opacity-75">Media generale</div>
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
            <div className="rounded-2xl bg-on-brand/10 p-3 text-center"><div className="text-xs opacity-75">Attuale</div><div className="tabular font-display text-4xl font-semibold">{fmt(d.general)}</div></div>
            <ArrowRight className="h-5 w-5 opacity-70" />
            <div className="rounded-2xl bg-on-brand/15 p-3 text-center ring-1 ring-on-brand/50"><div className="text-xs opacity-75">Simulata</div><div className="tabular font-display text-4xl font-semibold">{fmt(genAfter)}</div></div>
          </div>
          <p className="mt-4 text-sm opacity-85">{!hyp.length ? "Aggiungi dei voti ipotetici per vedere il confronto." : diff == null ? "Media non calcolabile." : <>Differenza: <b className="tabular">{diff >= 0 ? "+" : ""}{fmt(diff)}</b> · {hyp.length} {hyp.length === 1 ? "voto simulato" : "voti simulati"}, non salvati.</>}</p>
        </section>
      </div>

      <Panel title="Effetto per materia" desc="Situazione attuale a confronto con quella simulata." className="mt-4 lg:mt-6">
        {touched.length ? <ul className="grid gap-2 md:grid-cols-2">{touched.map((a) => { const b = d.stats.find((s) => s.subject.id === a.subject.id)!; const rec = b.weighted != null && b.weighted < 6 && (a.weighted ?? 0) >= 6; const still = (a.weighted ?? 0) < 6; return (
          <li key={a.subject.id} className="min-w-0 rounded-2xl bg-secondary/50 p-3">
            <div className="break-words text-sm font-semibold">{a.subject.name}</div>
            <div className="mt-2 flex flex-wrap items-center gap-2"><GradeBadge v={b.weighted} /><ArrowRight className="h-4 w-4 text-muted-foreground" /><GradeBadge v={a.weighted} />
              {b.weighted != null && a.weighted != null && <Trend v={a.weighted - b.weighted} />}
              <Pill className={cn("ml-auto", rec ? gradeTone(10) : still ? gradeTone(1) : "")}>{rec ? "Recuperata" : still ? "Ancora insufficiente" : "Sufficiente"}</Pill></div>
          </li>); })}</ul>
          : <Empty icon={FlaskConical}>Aggiungi uno o più voti ipotetici, es. “8 in matematica” oppure “7 e 8 in italiano”.</Empty>}
      </Panel>
    </>
  );
}
