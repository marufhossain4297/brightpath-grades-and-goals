import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, CalendarDays, Calculator, Gauge, Info, Scale, ShieldCheck, TrendingDown, TrendingUp, UserX, XCircle } from "lucide-react";
import { useSchool } from "@/lib/data";
import { fmt, neededVote } from "@/lib/calc";
import { PageHeader, Panel, Stat, Level, GradeBadge, Empty, Meter, Notice, Trend, Pill, gradeColor } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/rischio")({
  head: () => ({ meta: [{ title: "Rischio promozione — MySchool Premium" }, { name: "description", content: "Analisi orientativa della situazione di fine anno." }] }),
  component: Rischio,
});
const HERO = { basso: "bg-success/10 border-success/30", moderato: "bg-caution/12 border-caution/40", alto: "bg-destructive/10 border-destructive/30", nd: "bg-muted border-border" } as const;
const TITLE = { basso: "Situazione sotto controllo", moderato: "Situazione da seguire con attenzione", alto: "Situazione critica: serve un piano di recupero", nd: "Dati insufficienti per una stima" } as const;

function Rischio() {
  const { data, derived: d } = useSchool();
  if (!data || !d) return null;
  const atRisk = d.stats.filter((s) => s.status === "insuff" || s.status === "grave").sort((a, b) => (a.weighted ?? 0) - (b.weighted ?? 0));
  const up = d.stats.filter((s) => s.trend != null && s.trend > 0).length, down = d.stats.filter((s) => s.trend != null && s.trend < 0).length;
  return (
    <>
      <PageHeader title="Rischio promozione" desc="Un quadro chiaro della tua situazione. Nessuna percentuale di promozione: decide il consiglio di classe."
        actions={<Button asChild variant="outline"><Link to="/assistente" search={{ analyze: false, rules: true }}><Scale className="h-4 w-4" />Regole ufficiali</Link></Button>} />

      <section className={cn("rounded-2xl border p-4 shadow-soft sm:p-6", HERO[d.risk.level])}>
        <div className="flex flex-wrap items-center gap-2"><Pill className="bg-card text-foreground"><ShieldCheck className="h-3.5 w-3.5" />Valutazione orientativa</Pill><Level l={d.risk.level} label={`Rischio ${d.risk.level === "nd" ? "non stimabile" : d.risk.level}`} /></div>
        <h2 className="mt-3 text-xl font-extrabold tracking-tight sm:text-2xl">{TITLE[d.risk.level]}</h2>
        <ul className="mt-3 space-y-1.5 text-sm">{d.risk.reasons.map((r) => <li key={r} className="flex gap-2"><span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-60" />{r}</li>)}</ul>
      </section>

      <div className="mb-2 mt-6 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground"><Calculator className="h-4 w-4" />Calcoli matematici sui tuoi dati</div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Media generale" value={fmt(d.general)} icon={Gauge} tone={d.general == null ? undefined : d.general < 6 ? "bad" : "ok"} />
        <Stat label="Insufficienze" value={d.insufficient} icon={XCircle} tone={d.insufficient ? "caution" : "ok"} hint="materie sotto il 6" />
        <Stat label="Gravi" value={d.grave} icon={AlertTriangle} tone={d.grave ? "bad" : "ok"} hint="materie sotto il 5" />
        <Stat label="In crescita" value={up} icon={TrendingUp} hint="materie in miglioramento" />
        <Stat label="In calo" value={down} icon={TrendingDown} tone={down ? "caution" : undefined} hint="materie in peggioramento" />
        <Stat label="Verifiche future" value={d.upcoming.length} icon={CalendarDays} hint="occasioni di recupero" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2" title="Materie a rischio" desc="Media attuale, andamento e obiettivo di recupero al 6.">
          {atRisk.length ? <ul className="space-y-3">{atRisk.map((s) => {
            const n = neededVote(d.grades.filter((g) => g.subject_id === s.subject.id), 6);
            const ev = d.upcoming.filter((e) => e.subject_id === s.subject.id).length;
            return <li key={s.subject.id} className="rounded-xl border border-border p-3">
              <div className="flex items-center gap-3"><GradeBadge v={s.weighted} />
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-bold">{s.subject.name}</div><div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground"><Level l={s.status} /><Trend v={s.trend} /><span>{ev} verifiche in programma</span></div></div></div>
              <Meter className="mt-3 h-2" value={((s.weighted ?? 0) / 6) * 100} color={gradeColor(s.weighted)} label={`Distanza dal 6 in ${s.subject.name}`} />
              <p className="mt-2 text-xs text-muted-foreground">{n.kind === "single" ? <>Per arrivare al 6 serve <b className="tabular text-foreground">{fmt(n.vote)}</b> alla prossima verifica.</> : n.kind === "multi" ? <>Un solo voto non basta. Combinazioni possibili: <b className="tabular text-foreground">{n.combos.slice(0, 3).map((c) => `${c.count} × ${fmt(c.vote)}`).join(" · ")}</b></> : "Obiettivo già raggiunto."}</p>
            </li>;
          })}</ul> : <Empty icon={ShieldCheck}>{d.grades.length ? "Nessuna materia insufficiente." : "Dati insufficienti: nessun voto registrato."}</Empty>}
          {atRisk.length > 0 && <Button asChild variant="outline" className="mt-4 w-full sm:w-auto"><Link to="/recupero">Apri il piano di recupero</Link></Button>}
        </Panel>

        <div className="space-y-4">
          <Panel title="Assenze" right={<Level l={d.abs.level} />}>
            <div className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground"><UserX className="h-[18px] w-[18px]" /></span>
              <div className="min-w-0 text-sm"><div className="font-bold tabular">{d.abs.consumedPct == null ? "—" : fmt(d.abs.consumedPct, 0) + "%"} del limite usato</div><div className="text-xs text-muted-foreground">{fmt(d.abs.remaining)} h rimanenti</div></div></div>
            <Button asChild variant="ghost" size="sm" className="mt-3 -ml-2"><Link to="/assenze">Dettaglio assenze</Link></Button>
          </Panel>
          <Panel title="Criteri da tenere presenti">
            <ul className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
              <li><b className="text-foreground">Norma nazionale.</b> Ammissione con voto ≥ 6 in ogni disciplina; con insufficienze il consiglio può sospendere il giudizio (debito) con verifica prima del nuovo anno (OM 92/2007, DPR 122/2009).</li>
              <li><b className="text-foreground">Validità dell'anno.</b> Frequenza di almeno tre quarti del monte ore personalizzato, salvo deroghe (DPR 122/2009 art. 14).</li>
              <li><b className="text-foreground">Regolamento della scuola.</b> Regolamento d'Istituto e PTOF possono fissare criteri specifici: chiedili all'Assistente, che cerca le fonti.</li>
            </ul>
          </Panel>
        </div>
      </div>
      <Notice icon={Info} className="mt-4">I numeri sopra sono <b>calcoli</b> sui tuoi dati. Il livello di rischio è una <b>valutazione orientativa</b>, non una probabilità: la decisione ufficiale spetta al consiglio di classe.</Notice>
    </>
  );
}
