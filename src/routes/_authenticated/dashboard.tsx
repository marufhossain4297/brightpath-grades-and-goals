import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { useSchool, subjectName } from "@/lib/data";
import { fmt, neededVote } from "@/lib/calc";
import { PageHeader, Panel, Stat, GradeBadge, Level, Empty, KIND_LABEL } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/_authenticated/dashboard")({ head: () => ({ meta: [{ title: "Dashboard — MySchool Premium" }] }), component: Dashboard });

function Dashboard() {
  const { data, derived: d } = useSchool();
  if (!data || !d) return null;
  const a = d.abs;
  const goals = d.stats.filter((s) => s.weighted != null && s.weighted < s.subject.target);
  return (
    <>
      <PageHeader title="Dashboard" desc={`${data.settings.school} · ${data.settings.class_name} · ${data.settings.school_year}`}
        actions={<Button asChild className="bg-accent text-accent-foreground hover:bg-accent/90"><Link to="/assistente" search={{ analyze: true, rules: false }}><Sparkles className="mr-1 h-4 w-4" />Analizza la mia situazione adesso</Link></Button>} />
      {!data.subjects.length && <Panel className="mb-6"><p className="text-sm">Inizia importando le materie della tua classe dall'orario ufficiale. <Link to="/materie" className="font-semibold text-primary underline">Vai a Materie</Link></p></Panel>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Media generale" value={fmt(d.general)} tone={d.general == null ? undefined : d.general >= 6 ? "ok" : "bad"} hint="Media delle medie ponderate" />
        <Stat label="Materie" value={d.subjects.length} hint={`${d.sufficient} sufficienti · ${d.insufficient} insufficienti`} />
        <Stat label="Gravi (<5)" value={d.grave} tone={d.grave ? "bad" : "ok"} />
        <Stat label="Voti totali" value={d.grades.length} />
        <Stat label="Media migliore" value={fmt(d.best?.weighted)} hint={d.best?.subject.name ?? "—"} tone="ok" />
        <Stat label="Media peggiore" value={fmt(d.worst?.weighted)} hint={d.worst?.subject.name ?? "—"} tone={d.worst && (d.worst.weighted ?? 10) < 6 ? "bad" : undefined} />
        <Stat label="Frequenza" value={a.attendancePct == null ? "—" : fmt(a.attendancePct, 1) + "%"} hint={a.attendancePct == null ? "Inserisci le ore svolte in Assenze" : "Sulle ore svolte"} />
        <Stat label="Rischio" value={<Level l={d.risk.level} />} hint={<Link to="/rischio" className="underline">Dettagli</Link>} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Assenze" right={<Level l={a.level} />}>
          <div className="text-sm">Consumate <b>{fmt(a.absentHours)} h</b> su {fmt(a.limitHours)} h consentite</div>
          <Progress value={Math.min(100, a.consumedPct ?? 0)} className="my-3" />
          <div className="text-sm text-muted-foreground">Rimanenti: <b className="text-foreground">{fmt(a.remaining)} h</b> (~{fmt(a.daysEquivalent, 1)} giorni){a.estimated && " · monte ore stimato"}</div>
        </Panel>
        <Panel title="Prossime verifiche">
          {d.upcoming.length ? <ul className="space-y-2 text-sm">{d.upcoming.slice(0, 6).map((e) => (
            <li key={e.id} className="flex justify-between gap-2"><span><b>{e.title}</b> · {subjectName(data.subjects, e.subject_id)}</span><span className="text-muted-foreground">{e.date} · {KIND_LABEL[e.kind]}</span></li>
          ))}</ul> : <Empty>Nessun evento. <Link to="/calendario" className="underline">Aggiungi</Link></Empty>}
        </Panel>
        <Panel title="Obiettivi da raggiungere">
          {goals.length ? <ul className="space-y-2 text-sm">{goals.map((s) => {
            const n = neededVote(d.grades.filter((g) => g.subject_id === s.subject.id), s.subject.target);
            return <li key={s.subject.id} className="flex items-center justify-between gap-2"><span>{s.subject.name} → {s.subject.target}</span>
              <span className="text-muted-foreground">{n.kind === "single" ? <>serve <b className="text-foreground">{fmt(n.vote)}</b></> : n.kind === "multi" ? "più voti" : "ok"}</span></li>;
          })}</ul> : <Empty>{d.grades.length ? "Tutti gli obiettivi raggiunti." : "Nessun voto ancora."}</Empty>}
        </Panel>
      </div>
      <Panel title="Materie" className="mt-6">
        {d.stats.length ? <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{d.stats.map((s) => (
          <div key={s.subject.id} className="flex items-center justify-between rounded-xl border px-3 py-2 text-sm"><span>{s.subject.name}</span><GradeBadge v={s.weighted} /></div>
        ))}</div> : <Empty>Nessuna materia.</Empty>}
      </Panel>
    </>
  );
}
