import { createFileRoute, Link } from "@tanstack/react-router";
import { Area, AreaChart, Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, ArrowRight, Award, BookOpen, CalendarDays, CheckCircle2, ListChecks, ScanSearch, TrendingDown, XCircle } from "lucide-react";
import { useSchool, subjectName, todayISO } from "@/lib/data";
import { useUser } from "@/lib/user";
import { fmt, neededVote } from "@/lib/calc";
import { evolution, monthly } from "@/lib/series";
import { Panel, Stat, GradeBadge, Level, Empty, Trend, Ring, Meter, Pill, KIND_LABEL, fmtDate, gradeColor, levelColor, tooltipStyle, axisTick } from "@/components/app/ui";

export const Route = createFileRoute("/_authenticated/dashboard")({ head: () => ({ meta: [{ title: "Dashboard — MySchool Premium" }, { name: "description", content: "Media generale, andamento, verifiche e assenze in un colpo d'occhio." }] }), component: Dashboard });

function greeting() { const h = new Date().getHours(); return h < 13 ? "Buongiorno" : h < 18 ? "Buon pomeriggio" : "Buonasera"; }
function More({ to, children }: { to: "/calendario" | "/recupero" | "/materie" | "/assenze" | "/voti" | "/statistiche"; children: string }) {
  return <Link to={to} className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-primary">{children}<ArrowRight className="h-3.5 w-3.5" /></Link>;
}

function Dashboard() {
  const { data, derived: d } = useSchool();
  const { name } = useUser();
  if (!data || !d) return null;
  const a = d.abs, s = data.settings, today = todayISO();
  const evo = evolution(d.subjects, d.grades, s.q1_end);
  const prev = evo.length > 1 ? evo[evo.length - 2]!.media : null;
  const delta = d.general != null && prev != null ? d.general - prev : null;
  const months = monthly(d.grades);
  const toRecover = d.stats.filter((x) => x.weighted != null && x.weighted < 6).sort((x, y) => (x.weighted ?? 0) - (y.weighted ?? 0));
  const goals = d.stats.filter((x) => x.weighted != null).sort((x, y) => (x.weighted! - x.subject.target) - (y.weighted! - y.subject.target)).slice(0, 5);
  const latest = [...data.grades].sort((x, y) => y.date.localeCompare(x.date) || y.created_at.localeCompare(x.created_at)).slice(0, 5);
  return (
    <>
      <div className="mb-5 animate-rise">
        <p className="text-sm text-muted-foreground">{greeting()},</p>
        <h1 className="truncate text-2xl font-semibold sm:text-3xl">{name || "studente"}</h1>
        <div className="mt-3 flex flex-wrap gap-2"><Pill>{s.school}</Pill><Pill>Classe {s.class_name}</Pill><Pill>a.s. {s.school_year}</Pill></div>
      </div>

      {!data.subjects.length && <Panel className="mb-4"><p className="text-sm">Inizia importando le materie della tua classe dall'orario ufficiale. <Link to="/materie" className="font-semibold text-primary underline">Vai a Materie</Link></p></Panel>}

      <section className="relative overflow-hidden rounded-3xl bg-hero p-5 text-on-brand shadow-lift animate-rise sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-sky/25 blur-3xl" />
        <div className="relative grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] md:items-end">
          <div>
            <div className="text-sm font-medium opacity-75">Media generale</div>
            <div className="mt-1 flex items-end gap-3">
              <span className="tabular font-display text-6xl font-semibold leading-none sm:text-7xl">{fmt(d.general)}</span>
              {delta != null && <span className="mb-1.5 rounded-full bg-on-brand/15 px-2.5 py-1 text-xs font-semibold tabular">{delta >= 0 ? "▲ +" : "▼ "}{fmt(delta)}</span>}
            </div>
            <p className="mt-3 text-sm opacity-80">{d.general == null ? "Registra i primi voti per calcolare la media." : prev != null ? <>Media precedente <b className="tabular">{fmt(prev)}</b> · prima dell'ultimo voto</> : "Media delle medie ponderate per materia."}</p>
            <Link to="/assistente" search={{ analyze: true, rules: false }} className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gold-gradient px-5 text-sm font-bold uppercase tracking-wide text-gold-foreground shadow-lg transition-transform active:scale-[0.98] sm:w-auto">
              <ScanSearch className="h-5 w-5 shrink-0" /><span>Analizza la mia situazione adesso</span>
            </Link>
          </div>
          <div className="h-36 min-w-0 sm:h-44">
            {evo.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={evo} margin={{ top: 8, right: 4, bottom: 0, left: 4 }}>
                  <defs><linearGradient id="hero-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--color-on-brand)" stopOpacity={0.35} /><stop offset="1" stopColor="var(--color-on-brand)" stopOpacity={0} /></linearGradient></defs>
                  <XAxis dataKey="date" hide /><YAxis domain={["dataMin - 0.5", "dataMax + 0.5"]} hide />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={(l: string) => fmtDate(l, true)} formatter={(v: number) => [fmt(v), "Media generale"]} />
                  <ReferenceLine y={6} stroke="var(--color-gold)" strokeDasharray="4 4" strokeOpacity={0.8} />
                  <Area type="monotone" dataKey="media" stroke="var(--color-on-brand)" strokeWidth={2.5} fill="url(#hero-fill)" dot={false} activeDot={{ r: 5, fill: "var(--color-gold)", stroke: "var(--color-on-brand)" }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : <div className="grid h-full place-items-center rounded-2xl bg-on-brand/10 px-4 text-center text-sm opacity-80">Il grafico dei progressi compare dopo voti in almeno due date diverse.</div>}
          </div>
        </div>
        {evo.length > 1 && <div className="relative mt-2 flex justify-between text-[11px] opacity-70"><span>{fmtDate(evo[0]!.date)}</span><span>linea oro = sufficienza (6)</span><span>{fmtDate(evo[evo.length - 1]!.date)}</span></div>}
      </section>

      <div className="mt-4 grid grid-cols-6 gap-3 sm:gap-4 lg:grid-cols-5">
        <Stat className="col-span-3 lg:col-span-1" label="Materie" value={d.subjects.length} icon={BookOpen} />
        <Stat className="col-span-3 lg:col-span-1" label="Voti totali" value={d.grades.length} icon={ListChecks} />
        <Stat className="col-span-2 lg:col-span-1" label="Sufficienti" value={d.sufficient} icon={CheckCircle2} tone="ok" />
        <Stat className="col-span-2 lg:col-span-1" label="Insufficienti" value={d.insufficient} icon={XCircle} tone={d.insufficient ? "caution" : "ok"} />
        <Stat className="col-span-2 lg:col-span-1" label="Gravi (<5)" value={d.grave} icon={AlertTriangle} tone={d.grave ? "bad" : "ok"} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:mt-4 sm:gap-4">
        <Stat label="Media migliore" value={fmt(d.best?.weighted)} hint={<span className="line-clamp-1">{d.best?.subject.name ?? "—"}</span>} icon={Award} tone={d.best ? "ok" : undefined} />
        <Stat label="Media peggiore" value={fmt(d.worst?.weighted)} hint={<span className="line-clamp-1">{d.worst?.subject.name ?? "—"}</span>} icon={TrendingDown} tone={d.worst && (d.worst.weighted ?? 10) < 6 ? "bad" : undefined} />
      </div>

      <div className="mt-4 grid gap-4 lg:mt-6 lg:grid-cols-2 lg:gap-6">
        <Panel title="Prossime verifiche" right={<More to="/calendario">Agenda</More>}>
          {d.upcoming.length ? <ul className="space-y-2">{d.upcoming.slice(0, 5).map((e) => (
            <li key={e.id} className="flex items-center gap-3 rounded-2xl bg-secondary/60 p-2.5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-card text-center leading-none shadow-soft"><span className="tabular font-display text-base font-semibold">{e.date.slice(8)}</span><span className="text-[10px] uppercase text-muted-foreground">{new Date(e.date + "T00:00:00").toLocaleDateString("it-IT", { month: "short" })}</span></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{e.title}</span><span className="block truncate text-xs text-muted-foreground">{KIND_LABEL[e.kind]} · {subjectName(data.subjects, e.subject_id)}</span></span>
              {e.date === today && <Pill className="bg-primary text-primary-foreground">Oggi</Pill>}
            </li>
          ))}</ul> : <Empty icon={CalendarDays}>Nessun evento in programma. <Link to="/calendario" className="font-semibold text-primary underline">Aggiungi</Link></Empty>}
        </Panel>

        <Panel title="Materie da recuperare" right={<More to="/recupero">Recupero</More>}>
          {toRecover.length ? <ul className="space-y-2">{toRecover.slice(0, 5).map((x) => {
            const n = neededVote(d.grades.filter((g) => g.subject_id === x.subject.id), 6);
            return <li key={x.subject.id} className="flex items-center gap-3 rounded-2xl bg-secondary/60 p-2.5">
              <GradeBadge v={x.weighted} />
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{x.subject.name}</span>
                <span className="block text-xs text-muted-foreground">{n.kind === "single" ? <>Per il 6 serve <b className="tabular text-foreground">{fmt(n.vote)}</b> alla prossima</> : n.kind === "multi" ? "Per il 6 servono più voti" : "Già al 6"}</span></span>
            </li>;
          })}</ul> : <Empty icon={CheckCircle2}>{d.grades.length ? "Nessuna materia sotto il 6." : "Nessun voto ancora."}</Empty>}
        </Panel>

        <Panel title="Obiettivi scolastici" desc="Media attuale rispetto all'obiettivo di ogni materia." right={<More to="/materie">Materie</More>}>
          {goals.length ? <ul className="space-y-3.5">{goals.map((x) => (
            <li key={x.subject.id}>
              <div className="mb-1.5 flex items-center justify-between gap-2 text-sm"><span className="truncate font-medium">{x.subject.name}</span><span className="tabular shrink-0 text-xs text-muted-foreground"><b className="text-foreground">{fmt(x.weighted)}</b> / {fmt(x.subject.target)}</span></div>
              <Meter value={(x.weighted! / x.subject.target) * 100} color={x.weighted! >= x.subject.target ? "var(--color-success)" : gradeColor(x.weighted)} label={`Obiettivo ${x.subject.name}`} />
            </li>
          ))}</ul> : <Empty>Gli obiettivi compaiono dopo i primi voti.</Empty>}
        </Panel>

        <Panel title="Riepilogo assenze" right={<Level l={a.level} />}>
          <div className="flex items-center gap-4">
            <Ring value={a.consumedPct} size={104} color={levelColor[a.level] ?? "var(--color-primary)"}><div><div className="tabular font-display text-xl font-semibold">{a.consumedPct == null ? "—" : fmt(a.consumedPct, 0) + "%"}</div><div className="text-[10px] text-muted-foreground">del limite</div></div></Ring>
            <dl className="grid min-w-0 flex-1 grid-cols-2 gap-x-3 gap-y-2 text-sm">
              <div><dt className="text-xs text-muted-foreground">Ore di assenza</dt><dd className="tabular font-semibold">{fmt(a.absentHours)} h</dd></div>
              <div><dt className="text-xs text-muted-foreground">Limite</dt><dd className="tabular font-semibold">{fmt(a.limitHours)} h</dd></div>
              <div><dt className="text-xs text-muted-foreground">Rimanenti</dt><dd className="tabular font-semibold">{fmt(a.remaining)} h</dd></div>
              <div><dt className="text-xs text-muted-foreground">Frequenza</dt><dd className="tabular font-semibold">{a.attendancePct == null ? "—" : fmt(a.attendancePct, 1) + "%"}</dd></div>
            </dl>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground"><span>{a.estimated ? "Monte ore stimato dall'orario." : "Monte ore ufficiale."}</span><More to="/assenze">Dettagli</More></div>
        </Panel>

        <Panel title="Ultimi voti inseriti" right={<More to="/voti">Tutti i voti</More>}>
          {latest.length ? <ul className="divide-y">{latest.map((g) => (
            <li key={g.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <GradeBadge v={Number(g.value)} />
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{subjectName(data.subjects, g.subject_id)}</span><span className="block text-xs text-muted-foreground">{fmtDate(g.date)} · {KIND_LABEL[g.kind]} · peso {fmt(Number(g.weight))}</span></span>
            </li>
          ))}</ul> : <Empty icon={ListChecks}>Nessun voto. <Link to="/voti" className="font-semibold text-primary underline">Aggiungi il primo</Link></Empty>}
        </Panel>

        <Panel title="Andamento scolastico" desc="Media ponderata dei voti di ogni mese." right={<More to="/statistiche">Statistiche</More>}>
          {months.length ? <>
            <div className="h-40"><ResponsiveContainer width="100%" height="100%"><BarChart data={months} margin={{ top: 8, right: 4, bottom: 0, left: -24 }}>
              <XAxis dataKey="mese" tick={axisTick} tickLine={false} axisLine={false} tickFormatter={(m: string) => new Date(m + "-01T00:00:00").toLocaleDateString("it-IT", { month: "short" })} />
              <YAxis domain={[0, 10]} ticks={[0, 6, 10]} tick={axisTick} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: "var(--color-muted)" }} contentStyle={tooltipStyle} formatter={(v: number) => [fmt(v), "Media del mese"]} />
              <ReferenceLine y={6} stroke="var(--color-destructive)" strokeDasharray="4 4" />
              <Bar dataKey="media" radius={[8, 8, 8, 8]} maxBarSize={44}>{months.map((m) => <Cell key={m.mese} fill={gradeColor(m.media)} />)}</Bar>
            </BarChart></ResponsiveContainer></div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-2">Rischio (orientativo) <Level l={d.risk.level} /></span>
              {d.best && <span className="inline-flex items-center gap-1.5">Andamento migliore materia <Trend v={d.best.trend} /></span>}
            </div>
          </> : <Empty>Il grafico compare dopo i primi voti.</Empty>}
        </Panel>
      </div>
    </>
  );
}
