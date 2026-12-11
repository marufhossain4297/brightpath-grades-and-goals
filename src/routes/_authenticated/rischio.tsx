import { createFileRoute, Link } from "@tanstack/react-router";
import { useSchool } from "@/lib/data";
import { fmt, neededVote } from "@/lib/calc";
import { PageHeader, Panel, Level, GradeBadge, Empty } from "@/components/app/ui";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/rischio")({
  head: () => ({ meta: [{ title: "Rischio promozione — MySchool Premium" }, { name: "description", content: "Analisi orientativa della situazione di fine anno." }] }),
  component: Rischio,
});
function Rischio() {
  const { data, derived: d } = useSchool();
  if (!data || !d) return null;
  const atRisk = d.stats.filter((s) => s.status === "insuff" || s.status === "grave").sort((a, b) => (a.weighted ?? 0) - (b.weighted ?? 0));
  return (
    <>
      <PageHeader title="Rischio promozione" desc="Stima orientativa, non una probabilità. La decisione ufficiale spetta al consiglio di classe." actions={<Button asChild variant="outline"><Link to="/assistente" search={{ analyze: false, rules: true }}>Cerca le regole ufficiali</Link></Button>} />
      <Panel title="Situazione attuale" right={<Level l={d.risk.level} />}>
        <ul className="list-disc space-y-1 pl-5 text-sm">{d.risk.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
        <p className="mt-3 text-sm text-muted-foreground">Media generale {fmt(d.general)} · {d.insufficient} insufficienze ({d.grave} gravi) · assenze <Level l={d.abs.level} /> · {d.upcoming.length} verifiche future.</p>
      </Panel>
      <Panel title="Materie a rischio e possibilità di recupero" className="mt-6">
        {atRisk.length ? <ul className="space-y-3 text-sm">{atRisk.map((s) => {
          const n = neededVote(d.grades.filter((g) => g.subject_id === s.subject.id), 6);
          const up = d.upcoming.filter((e) => e.subject_id === s.subject.id).length;
          return <li key={s.subject.id} className="rounded-xl border p-3"><div className="flex items-center justify-between"><b>{s.subject.name}</b><GradeBadge v={s.weighted} /></div>
            <div className="mt-1 text-muted-foreground">Andamento {s.trend == null ? "n.d." : (s.trend >= 0 ? "in crescita +" : "in calo ") + fmt(s.trend)} · {up} verifiche in programma · {n.kind === "single" ? `per il 6 serve ${fmt(n.vote)} alla prossima` : n.kind === "multi" ? `serve più di un voto: ${n.combos.slice(0, 3).map((c) => `${c.count}×${fmt(c.vote)}`).join(", ")}` : ""}</div></li>;
        })}</ul> : <Empty>{d.grades.length ? "Nessuna materia insufficiente." : "Dati insufficienti: nessun voto registrato."}</Empty>}
      </Panel>
      <Panel title="Criteri da tenere presenti" className="mt-6">
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Norma nazionale: ammissione con voto ≥ 6 in ogni disciplina; con insufficienze il consiglio può sospendere il giudizio (debito) con verifica prima dell'inizio del nuovo anno (OM 92/2007, DPR 122/2009).</li>
          <li>Validità dell'anno: frequenza di almeno tre quarti del monte ore personalizzato, salvo deroghe (DPR 122/2009 art. 14).</li>
          <li>Regolamento d'Istituto e PTOF del Calvino possono fissare criteri specifici: consulta l'Assistente per la ricerca con fonti.</li>
        </ul>
      </Panel>
    </>
  );
}
