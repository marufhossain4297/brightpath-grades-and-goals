import { createFileRoute, Link } from "@tanstack/react-router";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight, BookOpen, CalendarDays, CheckCircle2, Gauge, ListChecks, ScanSearch, ShieldAlert, UserCheck, UserX, XCircle } from "lucide-react";
import { useSchool, subjectName, todayISO } from "@/lib/data";
import { useUser } from "@/lib/user";
import { fmt, neededVote } from "@/lib/calc";
import { evolution } from "@/lib/series";
import { Panel, Stat, GradeBadge, Level, Empty, Ring, Meter, Pill, DateTile, IconTile, Row, KIND_LABEL, fmtDate, gradeColor, levelLabel, tooltipStyle, axisTick } from "@/components/app/ui";

export const Route = createFileRoute("/_authenticated/dashboard")({ head: () => ({ meta: [{ title: "Dashboard — MySchool Premium" }, { name: "description", content: "Media generale, andamento, verifiche e assenze in un colpo d'occhio." }] }), component: Dashboard });

function greeting() { const h = new Date().getHours(); return h < 13 ? "Buongiorno" : h < 18 ? "Buon pomeriggio" : "Buonasera"; }
function More({ to, children }: { to: "/calendario" | "/recupero" | "/materie" | "/assenze" | "/voti" | "/statistiche" | "/medie"; children: string }) {
  return <Link to={to} className="inline-flex min-h-9 items-center gap-1 text-xs font-bold text-primary">{children}<ArrowRight className="h-3.5 w-3.5" /></Link>;
}
const RISK_TONE = { basso: "ok", moderato: "caution", alto: "bad", nd: undefined } as const;

function Dashboard() {
  const { data, derived: d } = useSchool();
  const { name } = useUser();
  if (!data || !d) return null;
  const a = d.abs, s = data.settings, today = todayISO();
  const evo = evolution(d.subjects, d.grades, s.q1_end);
  const prev = evo.length > 1 ? evo[evo.length - 2]!.media : null;
  const delta = d.general != null && prev != null ? d.general - prev : null;
  const graded = d.stats.filter((x) => x.weighted != null).sort((x, y) => y.weighted! - x.weighted!);
  const toRecover = graded.filter((x) => x.weighted! < 6).reverse();
  const goals = [...graded].sort((x, y) => (x.weighted! - x.subject.target) - (y.weighted! - y.subject.target)).slice(0, 5);
  const activity = [
    ...data.grades.map((g) => ({ id: "g" + g.id, date: g.date, at: g.created_at, grade: Number(g.value) as number | null, title: subjectName(data.subjects, g.subject_id), sub: `Voto ${KIND_LABEL[g.kind]?.toLowerCase()} · peso ${fmt(Number(g.weight))}` })),
    ...data.absences.map((x) => ({ id: "a" + x.id, date: x.date, at: x.created_at, grade: null as number | null, title: KIND_LABEL[x.kind] ?? "Assenza", sub: `${fmt(Number(x.hours))} h${x.derogation ? " · in deroga" : ""}` })),
  ].sort((x, y) => y.date.localeCompare(x.date) || y.at.localeCompare(x.at)).slice(0, 6);
  return (
    <>
      <div className="mb-4 grid grid-cols-[minmax(0,1fr)] gap-3 sm:mb-5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{greeting()},</p>
          <h1 className="truncate text-2xl font-extrabold tracking-tight sm:text-[1.75rem]">{name || "studente"}</h1>
        </div>
        <div className="flex flex-wrap gap-2"><Pill>Classe {s.class_name}</Pill><Pill>a.s. {s.school_year}</Pill><Pill className="bg-muted text-muted-foreground">{s.school}</Pill></div>
      </div>

      {!data.subjects.length && <Panel className="mb-4"><p className="text-sm">Inizia importando le materie della tua classe dall'orario ufficiale. <Link to="/materie" className="font-semibold text-primary underline">Vai a Materie</Link></p></Panel>}

      <section className="relative overflow-hidden rounded-3xl bg-hero p-5 text-on-brand shadow-lift sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-sky/25 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-brand/40 blur-3xl" />
        <div className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-[0.14em] opacity-70">Media generale</div>
            <div className="mt-2 flex flex-wrap items-end gap-x-3 gap-y-1">
              <span className="tabular text-6xl font-extrabold leading-none tracking-tight sm:text-7xl">{fmt(d.general)}</span>
              {delta != null && <span className="tabular mb-1.5 rounded-full bg-on-brand/15 px-2.5 py-1 text-xs font-bold">{delta >= 0 ? "▲ +" : "▼ "}{fmt(delta)}</span>}
            </div>
            <p className="mt-3 text-sm opacity-80">{d.general == null ? "Registra i primi voti per calcolare la media." : prev != null ? <>Prima dell'ultimo voto: <b className="tabular">{fmt(prev)}</b></> : "Media delle medie ponderate per materia."}</p>
          </div>
          <Ring value={d.general == null ? 0 : d.general * 10} size={104} stroke={10} color="var(--color-on-brand)" track="color-mix(in oklab, var(--color-on-brand) 18%, transparent)">
            <div><div className="tabular text-lg font-extrabold leading-none">{d.sufficient}<span className="opacity-60">/{graded.length}</span></div><div className="mt-1 text-[10px] font-medium opacity-75">sufficienti</div></div>
          </Ring>
        </div>
        <Link to="/assistente" search={{ analyze: true, rules: false }} className="press relative mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-on-brand px-5 text-sm font-extrabold uppercase tracking-wide text-brand shadow-lg sm:w-auto dark:text-navy">
          <ScanSearch className="h-5 w-5 shrink-0" /><span>Analizza la mia situazione</span><ArrowRight className="h-4 w-4 shrink-0" />
        </Link>
      </section>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Media generale" value={fmt(d.general)} icon={Gauge} tone={d.general == null ? undefined : d.general < 6 ? "bad" : "ok"} hint={delta == null ? "media delle materie" : `${delta >= 0 ? "+" : ""}${fmt(delta)} dall'ultimo voto`} />
        <Stat label="Materie" value={d.subjects.length} icon={BookOpen} hint={`${graded.length} con voti`} />
        <Stat label="Voti totali" value={d.grades.length} icon={ListChecks} hint="nel registro" />
        <Stat label="Insufficienze" value={d.insufficient} icon={XCircle} tone={d.grave ? "bad" : d.insufficient ? "caution" : "ok"} hint={`${d.grave} gravi (<5)`} />
        <Stat label="Frequenza" value={a.attendancePct == null ? "—" : fmt(a.attendancePct, 1) + "%"} icon={UserCheck} hint={a.attendancePct == null ? (a.consumedPct == null ? "dati mancanti" : `${fmt(a.consumedPct, 0)}% del limite assenze usato`) : `${fmt(a.remaining)} h di assenza rimaste`} />
        <Stat label="Rischio scolastico" value={<span className="text-xl sm:text-2xl">{levelLabel[d.risk.level]}</span>} icon={ShieldAlert} tone={RISK_TONE[d.risk.level]} hint="stima orientativa" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2" title="Andamento delle medie" desc="Media generale dopo ogni voto registrato." right={<More to="/statistiche">Statistiche</More>}>
          {evo.length > 1 ? (
            <div className="h-56 sm:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={evo} margin={{ top: 8, right: 8, bottom: 0, left: -22 }}>
                  <defs><linearGradient id="evo-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--color-primary)" stopOpacity={0.28} /><stop offset="1" stopColor="var(--color-primary)" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="var(--color-border)" />
                  <XAxis dataKey="date" tick={axisTick} tickLine={false} axisLine={false} minTickGap={40} tickFormatter={(v: string) => fmtDate(v)} />
                  <YAxis domain={[(m: number) => Math.max(1, Math.floor(m - 0.5)), (m: number) => Math.min(10, Math.ceil(m + 0.5))]} allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={(l: string) => fmtDate(l, true)} formatter={(v: number) => [fmt(v), "Media generale"]} />
                  <ReferenceLine y={6} stroke="var(--color-destructive)" strokeDasharray="4 4" strokeOpacity={0.7} />
                  <Area type="monotone" dataKey="media" stroke="var(--color-primary)" strokeWidth={2.5} fill="url(#evo-fill)" dot={false} activeDot={{ r: 5 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : <Empty>Il grafico compare dopo voti in almeno due date diverse.</Empty>}
          {evo.length > 1 && <p className="mt-2 text-[11px] text-muted-foreground">Linea rossa tratteggiata = sufficienza (6).</p>}
        </Panel>

        <Panel title="Rendimento per materia" right={<More to="/medie">Medie</More>}>
          {graded.length ? <ul className="no-scrollbar max-h-64 space-y-3 overflow-y-auto pr-1">{graded.map((x) => (
            <li key={x.subject.id}>
              <div className="mb-1 flex items-center justify-between gap-2 text-xs"><span className="truncate font-semibold">{x.subject.name}</span><span className="tabular shrink-0 font-bold">{fmt(x.weighted)}</span></div>
              <Meter className="h-2" value={x.weighted! * 10} color={gradeColor(x.weighted)} label={`Media ${x.subject.name}`} />
            </li>
          ))}</ul> : <Empty>Nessuna media ancora.</Empty>}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Prossime verifiche" right={<More to="/calendario">Calendario</More>}>
          {d.upcoming.length ? <ul className="space-y-2">{d.upcoming.slice(0, 5).map((e) => (
            <Row key={e.id}>
              <DateTile iso={e.date} />
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{e.title}</span><span className="block truncate text-xs text-muted-foreground">{KIND_LABEL[e.kind]} · {subjectName(data.subjects, e.subject_id)}</span></span>
              {e.date === today && <Pill className="bg-primary text-primary-foreground">Oggi</Pill>}
            </Row>
          ))}</ul> : <Empty icon={CalendarDays}>Nessun evento in programma. <Link to="/calendario" className="font-semibold text-primary underline">Aggiungi</Link></Empty>}
        </Panel>

        <Panel title="Materie da recuperare" right={<More to="/recupero">Recupero</More>}>
          {toRecover.length ? <ul className="space-y-2">{toRecover.slice(0, 5).map((x) => {
            const n = neededVote(d.grades.filter((g) => g.subject_id === x.subject.id), 6);
            return <Row key={x.subject.id}>
              <GradeBadge v={x.weighted} />
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{x.subject.name}</span>
                <span className="block text-xs text-muted-foreground">{n.kind === "single" ? <>Per il 6 serve <b className="tabular text-foreground">{fmt(n.vote)}</b> alla prossima</> : n.kind === "multi" ? "Per il 6 servono più voti" : "Già al 6"}</span></span>
            </Row>;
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

        <Panel title="Attività recenti" desc="Ultimi voti e assenze registrati." right={<More to="/voti">Voti</More>}>
          {activity.length ? <ul className="space-y-2">{activity.map((x) => (
            <Row key={x.id}>
              {x.grade != null ? <GradeBadge v={x.grade} /> : <IconTile icon={UserX} className="h-9 w-12 bg-muted text-muted-foreground" />}
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{x.title}</span><span className="block truncate text-xs text-muted-foreground">{x.sub}</span></span>
              <span className="shrink-0 text-xs text-muted-foreground">{fmtDate(x.date)}</span>
            </Row>
          ))}</ul> : <Empty icon={ListChecks}>Nessuna attività. <Link to="/voti" className="font-semibold text-primary underline">Aggiungi il primo voto</Link></Empty>}
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground"><span className="inline-flex items-center gap-2">Assenze <Level l={a.level} /></span><More to="/assenze">Dettagli</More></div>
        </Panel>
      </div>
    </>
  );
}
