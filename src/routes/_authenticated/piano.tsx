import { createFileRoute } from "@tanstack/react-router";
import { useSchool } from "@/lib/data";
import { fmt, studyPlan } from "@/lib/calc";
import { PageHeader, Panel, GradeBadge, Empty } from "@/components/app/ui";

export const Route = createFileRoute("/_authenticated/piano")({
  head: () => ({ meta: [{ title: "Piano di studio — MySchool Premium" }, { name: "description", content: "Piano settimanale automatico basato sui tuoi voti." }] }),
  component: Piano,
});
function Piano() {
  const { derived: d } = useSchool();
  if (!d) return null;
  const plan = studyPlan(d.stats, d.grades, d.upcoming);
  const total = plan.reduce((s, p) => s + p.hours, 0);
  return (
    <>
      <PageHeader title="Piano di studio" desc={`Si aggiorna a ogni nuovo voto o verifica. Totale consigliato: ${total} h/settimana.`} />
      {plan.length ? <div className="grid gap-4 md:grid-cols-2">{plan.map((p, i) => (
        <Panel key={p.subject.id} title={`${i + 1}. ${p.subject.name}`} right={<GradeBadge v={p.avg} />}>
          <ul className="space-y-1 text-sm">
            <li>Priorità: <b>{fmt(p.priority)}</b> · Studio consigliato: <b>{p.hours} h/settimana</b></li>
            <li>Obiettivo settimanale: {p.avg == null ? "prepararti per il primo voto" : p.needed.kind === "already" ? `mantenere la media ≥ ${p.goal}` : `avvicinarti a ${p.goal}`}</li>
            <li>Voto da raggiungere: {p.needed.kind === "single" ? <b>{fmt(p.needed.vote)}</b> : p.needed.kind === "multi" ? p.needed.combos.slice(0, 2).map((c) => `${c.count}×${fmt(c.vote)}`).join(" o ") : "obiettivo raggiunto"}</li>
            <li>Verifiche imminenti: {p.upcoming}</li>
          </ul>
        </Panel>
      ))}</div> : <Empty>Aggiungi le materie per generare il piano.</Empty>}
    </>
  );
}
