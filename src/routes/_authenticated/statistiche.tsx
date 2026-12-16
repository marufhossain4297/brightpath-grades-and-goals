import { createFileRoute } from "@tanstack/react-router";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartLine, Gauge, RotateCcw, Telescope, UserCheck } from "lucide-react";
import { useSchool } from "@/lib/data";
import { fmt } from "@/lib/calc";
import { evolution, monthly } from "@/lib/series";
import { PageHeader, Panel, Stat, Empty, Ring, Level, Pill, fmtDate, gradeColor, levelColor, tooltipStyle, axisTick } from "@/components/app/ui";

export const Route = createFileRoute("/_authenticated/statistiche")({
  head: () => ({ meta: [{ title: "Statistiche — MySchool Premium" }, { name: "description", content: "Grafici di medie, andamento e frequenza." }] }),
  component: Statistiche,
});
const short = (s: string) => (s.length > 15 ? s.slice(0, 14) + "…" : s);
const grid = <CartesianGrid vertical={false} stroke="var(--color-border)" />;

function Statistiche() {
  const { data, derived: d } = useSchool();
  if (!data || !d) return null;
  if (!d.grades.length) return <><PageHeader title="Statistiche" desc="Grafici e progressi del tuo anno scolastico." /><Empty icon={ChartLine}>Registra qualche voto per vedere i grafici.</Empty></>;
  const evo = evolution(d.subjects, d.grades, data.settings.q1_end), months = monthly(d.grades);
  const graded = d.stats.filter((s) => s.weighted != null).sort((a, b) => b.weighted! - a.weighted!);
  const comp = graded.map((s) => ({ materia: short(s.subject.name), full: s.subject.name, media: s.weighted, t1: s.t1, t2: s.t2 }));
  const hasTerms = comp.some((c) => c.t1 != null && c.t2 != null);
  const recovered = d.stats.filter((s) => s.t1 != null && s.t1 < 6 && s.t2 != null && s.t2 >= 6);
  const tr = d.stats.filter((s) => s.trend != null);
  const proj = d.general == null ? null : Math.min(10, Math.max(1, d.general + (tr.length ? tr.reduce((a, s) => a + (s.trend ?? 0), 0) / tr.length / 2 : 0)));
  const a = d.abs, h = Math.max(220, comp.length * 34);
  return (
    <>
      <PageHeader title="Statistiche" desc="Grafici e progressi del tuo anno scolastico." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Media generale" value={fmt(d.general)} icon={Gauge} tone={d.general != null && d.general < 6 ? "bad" : "ok"} />
        <Stat label="Previsione fine anno" value={fmt(proj)} icon={Telescope} hint="stima: media + metà dell'andamento" />
        <Stat label="Insufficienze recuperate" value={recovered.length} icon={RotateCcw} tone={recovered.length ? "ok" : undefined} hint="dal 1° al 2° quadrimestre" />
        <Stat label="Frequenza" value={a.attendancePct == null ? "—" : fmt(a.attendancePct, 1) + "%"} icon={UserCheck} hint={a.consumedPct == null ? "dati mancanti" : `${fmt(a.consumedPct, 0)}% del limite assenze usato`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Evoluzione della media generale" desc="Dopo ogni voto registrato.">
          {evo.length > 1 ? <div className="h-60"><ResponsiveContainer width="100%" height="100%"><AreaChart data={evo} margin={{ top: 8, right: 8, bottom: 0, left: -22 }}>
            <defs><linearGradient id="st-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--color-primary)" stopOpacity={0.28} /><stop offset="1" stopColor="var(--color-primary)" stopOpacity={0} /></linearGradient></defs>
            {grid}<XAxis dataKey="date" tick={axisTick} tickLine={false} axisLine={false} minTickGap={40} tickFormatter={(v: string) => fmtDate(v)} />
            <YAxis domain={[(m: number) => Math.max(1, Math.floor(m - 0.5)), (m: number) => Math.min(10, Math.ceil(m + 0.5))]} allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={tooltipStyle} labelFormatter={(l: string) => fmtDate(l, true)} formatter={(v: number) => [fmt(v), "Media generale"]} />
            <ReferenceLine y={6} stroke="var(--color-destructive)" strokeDasharray="4 4" strokeOpacity={0.7} />
            <Area type="monotone" dataKey="media" stroke="var(--color-primary)" strokeWidth={2.5} fill="url(#st-fill)" dot={false} activeDot={{ r: 5 }} />
          </AreaChart></ResponsiveContainer></div> : <Empty>Servono voti in almeno due date diverse.</Empty>}
        </Panel>

        <Panel title="Andamento mensile" desc="Media ponderata dei voti di ogni mese.">
          <div className="h-60"><ResponsiveContainer width="100%" height="100%"><BarChart data={months} margin={{ top: 8, right: 8, bottom: 0, left: -22 }}>
            {grid}<XAxis dataKey="mese" tick={axisTick} tickLine={false} axisLine={false} tickFormatter={(v: string) => new Date(v + "-01T00:00:00").toLocaleDateString("it-IT", { month: "short" })} />
            <YAxis domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tick={axisTick} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: "var(--color-muted)" }} contentStyle={tooltipStyle} formatter={(v: number) => [fmt(v), "Media del mese"]} labelFormatter={(v: string) => new Date(v + "-01T00:00:00").toLocaleDateString("it-IT", { month: "long", year: "numeric" })} />
            <ReferenceLine y={6} stroke="var(--color-destructive)" strokeDasharray="4 4" strokeOpacity={0.7} />
            <Bar dataKey="media" radius={[8, 8, 0, 0]} maxBarSize={48}>{months.map((x) => <Cell key={x.mese} fill={gradeColor(x.media)} />)}</Bar>
          </BarChart></ResponsiveContainer></div>
        </Panel>

        <Panel title="Media per materia" desc="Verde ≥ 6,5 · arancione tra 6 e 6,5 · rosso sotto il 6.">
          <div style={{ height: h }}><ResponsiveContainer width="100%" height="100%"><BarChart layout="vertical" data={comp} margin={{ top: 0, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid horizontal={false} stroke="var(--color-border)" />
            <XAxis type="number" domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tick={axisTick} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="materia" width={112} tick={axisTick} tickLine={false} axisLine={false} interval={0} />
            <Tooltip cursor={{ fill: "var(--color-muted)" }} contentStyle={tooltipStyle} formatter={(v: number) => [fmt(v), "Media ponderata"]} labelFormatter={(_l: string, p) => (p?.[0]?.payload as { full?: string } | undefined)?.full ?? ""} />
            <ReferenceLine x={6} stroke="var(--color-destructive)" strokeDasharray="4 4" strokeOpacity={0.7} />
            <Bar dataKey="media" radius={[0, 6, 6, 0]} barSize={16}>{comp.map((x) => <Cell key={x.full} fill={gradeColor(x.media)} />)}</Bar>
          </BarChart></ResponsiveContainer></div>
        </Panel>

        <Panel title="Progressi: 1° e 2° quadrimestre" desc="Confronto delle medie per materia nei due periodi.">
          {hasTerms ? <div style={{ height: h + 30 }}><ResponsiveContainer width="100%" height="100%"><BarChart layout="vertical" data={comp} margin={{ top: 0, right: 12, bottom: 0, left: 0 }} barGap={2}>
            <CartesianGrid horizontal={false} stroke="var(--color-border)" />
            <XAxis type="number" domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tick={axisTick} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="materia" width={112} tick={axisTick} tickLine={false} axisLine={false} interval={0} />
            <Tooltip cursor={{ fill: "var(--color-muted)" }} contentStyle={tooltipStyle} formatter={(v: number, n: string) => [fmt(v), n]} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            <ReferenceLine x={6} stroke="var(--color-destructive)" strokeDasharray="4 4" strokeOpacity={0.7} />
            <Bar dataKey="t1" name="1° quadrimestre" fill="var(--color-chart-2)" radius={[0, 4, 4, 0]} barSize={8} />
            <Bar dataKey="t2" name="2° quadrimestre" fill="var(--color-chart-1)" radius={[0, 4, 4, 0]} barSize={8} />
          </BarChart></ResponsiveContainer></div> : <Empty>Il confronto compare quando ci sono voti in entrambi i quadrimestri.</Empty>}
          {recovered.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">Recuperate: {recovered.map((s) => <Pill key={s.subject.id} className="bg-success/12 text-success-ink">{s.subject.name}</Pill>)}</div>}
        </Panel>

        <Panel className="lg:col-span-2" title="Frequenza scolastica" right={<Level l={a.level} />}>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 sm:gap-8">
            <Ring value={a.attendancePct ?? (a.consumedPct == null ? null : 100 - Math.min(100, a.consumedPct))} size={112} stroke={11} color={levelColor[a.level] ?? "var(--color-primary)"}><div><div className="tabular text-xl font-extrabold leading-none">{a.attendancePct != null ? fmt(a.attendancePct, 0) + "%" : a.availablePct != null ? fmt(a.availablePct, 0) + "%" : "—"}</div><div className="mt-1 text-[10px] font-medium text-muted-foreground">{a.attendancePct != null ? "frequenza" : "limite libero"}</div></div></Ring>
            <dl className="grid min-w-0 grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
              {[["Ore di assenza", fmt(a.absentHours) + " h"], ["Limite", fmt(a.limitHours) + " h"], ["Rimanenti", fmt(a.remaining) + " h"], ["Limite usato", a.consumedPct == null ? "—" : fmt(a.consumedPct, 1) + "%"]].map(([l, v]) => <div key={l} className="min-w-0"><dt className="text-xs text-muted-foreground">{l}</dt><dd className="tabular mt-0.5 font-bold">{v}</dd></div>)}
            </dl>
          </div>
          {a.attendancePct == null && <p className="mt-3 text-xs text-muted-foreground">Per la percentuale di frequenza inserisci le ore svolte nella pagina Assenze.</p>}
        </Panel>
      </div>
    </>
  );
}
