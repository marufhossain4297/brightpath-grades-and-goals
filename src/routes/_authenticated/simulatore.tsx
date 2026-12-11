import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useSchool } from "@/lib/data";
import { fmt, generalMean, isValidGrade, subjectStats } from "@/lib/calc";
import { PageHeader, Panel, GradeBadge, Empty, Stat } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { todayISO } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/simulatore")({ head: () => ({ meta: [{ title: "Simulatore voti — MySchool Premium" }] }), component: Sim });

type Hyp = { id: number; subject_id: string; value: number; weight: number };

function Sim() {
  const { data, derived: d } = useSchool();
  const [hyp, setHyp] = useState<Hyp[]>([]);
  const [sub, setSub] = useState(""); const [v, setV] = useState("8"); const [w, setW] = useState("1");
  if (!data || !d) return null;
  const simGrades = [...d.grades, ...hyp.map((h) => ({ ...h, date: todayISO(), kind: "scritto" }))];
  const after = subjectStats(d.subjects, simGrades as any, data.settings.q1_end);
  const genAfter = generalMean(after);
  const val = Number(v.replace(",", ".")), wt = Number(w.replace(",", "."));
  return (
    <>
      <PageHeader title="Simulatore dei voti" desc="Prova voti futuri: niente viene salvato." />
      <Panel title="Aggiungi un voto ipotetico">
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (!sub || !isValidGrade(val) || !(wt > 0)) return; setHyp([...hyp, { id: Date.now(), subject_id: sub, value: val, weight: wt }]); }}>
          <div className="min-w-48 flex-1"><Label>Materia</Label><Select value={sub} onValueChange={setSub}><SelectTrigger><SelectValue placeholder="Materia" /></SelectTrigger><SelectContent>{d.subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="w-28"><Label>Voto (1–10)</Label><Input inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} aria-invalid={!isValidGrade(val)} /></div>
          <div className="w-24"><Label>Peso</Label><Input inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} /></div>
          <Button disabled={!sub || !isValidGrade(val)}>Simula</Button>
          {hyp.length > 0 && <Button type="button" variant="outline" onClick={() => setHyp([])}>Azzera</Button>}
        </form>
        {hyp.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{hyp.map((h) => (
          <span key={h.id} className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-sm">{d.subjects.find((s) => s.id === h.subject_id)?.name}: <b>{fmt(h.value)}</b> (p. {fmt(h.weight)})
            <button aria-label="Rimuovi" onClick={() => setHyp(hyp.filter((x) => x.id !== h.id))}><Trash2 className="h-3.5 w-3.5" /></button></span>))}</div>}
      </Panel>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
        <Stat label="Media generale attuale" value={fmt(d.general)} />
        <Stat label="Media generale simulata" value={fmt(genAfter)} tone={genAfter == null ? undefined : genAfter >= 6 ? "ok" : "bad"} />
        <Stat label="Differenza" value={d.general != null && genAfter != null ? (genAfter - d.general >= 0 ? "+" : "") + fmt(genAfter - d.general) : "—"} />
      </div>
      <Panel title="Effetto per materia" className="mt-6">
        {hyp.length ? <table className="w-full text-sm"><thead className="text-left text-xs uppercase text-muted-foreground"><tr><th className="py-2">Materia</th><th>Prima</th><th>Dopo</th><th>Esito</th></tr></thead>
          <tbody>{after.filter((a) => hyp.some((h) => h.subject_id === a.subject.id)).map((a) => { const b = d.stats.find((s) => s.subject.id === a.subject.id)!; return (
            <tr key={a.subject.id} className="border-t"><td className="py-2">{a.subject.name}</td><td><GradeBadge v={b.weighted} /></td><td><GradeBadge v={a.weighted} /></td>
              <td>{b.weighted != null && b.weighted < 6 && (a.weighted ?? 0) >= 6 ? <span className="text-success">Recuperata ✓</span> : (a.weighted ?? 0) < 6 ? <span className="text-destructive">Ancora insufficiente</span> : "Sufficiente"}</td></tr>); })}</tbody></table>
          : <Empty>Aggiungi uno o più voti ipotetici, es. “8 in matematica” o “7 e 8 in italiano”.</Empty>}
      </Panel>
    </>
  );
}
