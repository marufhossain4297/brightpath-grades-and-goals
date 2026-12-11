import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useSchool } from "@/lib/data";
import { fmt, weightedMean, generalMean, subjectStats } from "@/lib/calc";
import { PageHeader, Panel, Stat, Empty } from "@/components/app/ui";

export const Route = createFileRoute("/_authenticated/statistiche")({
  head: () => ({ meta: [{ title: "Statistiche — MySchool Premium" }, { name: "description", content: "Grafici di medie, andamento e frequenza." }] }),
  component: Statistiche,
});
const ax = { fontSize: 11, fill: "var(--color-muted-foreground)" };
function Statistiche() {
  const { data, derived: d } = useSchool();
  if (!data || !d) return null;
  const q1 = data.settings.q1_end;
  const dates = [...new Set(d.grades.map((g) => g.date))].sort();
  const evo = dates.map((dt) => ({ date: dt.slice(5), media: generalMean(subjectStats(d.subjects, d.grades.filter((g) => g.date <= dt), q1)) }));
  const months = [...new Set(d.grades.map((g) => g.date.slice(0, 7)))].sort();
  const monthly = months.map((m) => ({ mese: m, media: weightedMean(d.grades.filter((g) => g.date.startsWith(m))) }));
  const comp = d.stats.filter((s) => s.weighted != null).map((s) => ({ materia: s.subject.name.slice(0, 12), media: s.weighted, t1: s.t1, t2: s.t2 }));
  const recovered = d.stats.filter((s) => s.t1 != null && s.t1 < 6 && s.t2 != null && s.t2 >= 6);
  const trendAvg = d.stats.filter((s) => s.trend != null);
  const proj = d.general == null ? null : Math.min(10, Math.max(1, d.general + (trendAvg.length ? trendAvg.reduce((a, s) => a + (s.trend ?? 0), 0) / trendAvg.length / 2 : 0)));
  if (!d.grades.length) return <><PageHeader title="Statistiche" /><Empty>Registra qualche voto per vedere i grafici.</Empty></>;
  return (
    <>
      <PageHeader title="Statistiche" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Media generale" value={fmt(d.general)} />
        <Stat label="Insufficienze recuperate" value={recovered.length} hint={recovered.map((s) => s.subject.name).join(", ") || "1°Q → 2°Q"} />
        <Stat label="Previsione fine anno" value={fmt(proj)} hint="Stima: media attuale + metà dell'andamento medio" />
        <Stat label="Frequenza" value={d.abs.attendancePct == null ? "—" : fmt(d.abs.attendancePct, 1) + "%"} hint={`${fmt(d.abs.consumedPct, 0)}% del limite assenze usato`} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Evoluzione della media generale"><div className="h-64"><ResponsiveContainer><LineChart data={evo}><CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" /><XAxis dataKey="date" tick={ax} /><YAxis domain={[1, 10]} tick={ax} /><Tooltip formatter={(v: number) => fmt(v)} /><ReferenceLine y={6} stroke="var(--color-destructive)" strokeDasharray="4 4" /><Line dataKey="media" stroke="var(--color-primary)" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div></Panel>
        <Panel title="Andamento mensile"><div className="h-64"><ResponsiveContainer><BarChart data={monthly}><CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" /><XAxis dataKey="mese" tick={ax} /><YAxis domain={[0, 10]} tick={ax} /><Tooltip formatter={(v: number) => fmt(v)} /><ReferenceLine y={6} stroke="var(--color-destructive)" strokeDasharray="4 4" /><Bar dataKey="media" fill="var(--color-accent)" radius={6} /></BarChart></ResponsiveContainer></div></Panel>
        <Panel title="Confronto tra materie e progressi (1°Q vs 2°Q)" className="lg:col-span-2"><div className="h-80"><ResponsiveContainer><BarChart data={comp}><CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" /><XAxis dataKey="materia" tick={ax} interval={0} angle={-30} textAnchor="end" height={60} /><YAxis domain={[0, 10]} tick={ax} /><Tooltip formatter={(v: number) => fmt(v)} /><ReferenceLine y={6} stroke="var(--color-destructive)" strokeDasharray="4 4" /><Bar dataKey="t1" name="1° Q" fill="var(--color-muted-foreground)" radius={4} /><Bar dataKey="t2" name="2° Q" fill="var(--color-primary)" radius={4} /></BarChart></ResponsiveContainer></div></Panel>
      </div>
    </>
  );
}
