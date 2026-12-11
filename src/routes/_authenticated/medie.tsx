import { createFileRoute } from "@tanstack/react-router";
import { useSchool } from "@/lib/data";
import { fmt } from "@/lib/calc";
import { PageHeader, Panel, Stat, GradeBadge, Empty } from "@/components/app/ui";

export const Route = createFileRoute("/_authenticated/medie")({ head: () => ({ meta: [{ title: "Medie — MySchool Premium" }] }), component: Medie });

function Medie() {
  const { data, derived: d } = useSchool();
  if (!data || !d) return null;
  return (
    <>
      <PageHeader title="Medie" desc={`1° quadrimestre fino al ${data.settings.q1_end} (modificabile in Impostazioni).`} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <Stat label="Media generale" value={fmt(d.general)} hint="Media delle medie per materia" />
        <Stat label="Aritmetica (tutti i voti)" value={fmt(d.allArithmetic)} />
        <Stat label="Ponderata (tutti i voti)" value={fmt(d.allWeighted)} />
        <Stat label="1° quadrimestre" value={fmt(d.t1)} />
        <Stat label="2° quadrimestre" value={fmt(d.t2)} />
      </div>
      <Panel title="Per materia" className="mt-6">
        {d.stats.length ? <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground"><tr><th className="py-2">Materia</th><th>Voti</th><th>Aritmetica</th><th>Ponderata</th><th>1° Q</th><th>2° Q</th><th>Andamento</th></tr></thead>
          <tbody>{d.stats.map((s) => (
            <tr key={s.subject.id} className="border-t"><td className="py-2">{s.subject.name}</td><td>{s.count}</td><td>{fmt(s.arithmetic)}</td><td><GradeBadge v={s.weighted} /></td><td>{fmt(s.t1)}</td><td>{fmt(s.t2)}</td>
              <td className={s.trend == null ? "text-muted-foreground" : s.trend >= 0 ? "text-success" : "text-destructive"}>{s.trend == null ? "—" : (s.trend >= 0 ? "▲ +" : "▼ ") + fmt(s.trend)}</td></tr>))}</tbody>
        </table></div> : <Empty>Nessuna materia.</Empty>}
        <p className="mt-3 text-xs text-muted-foreground">Ponderata = Σ(voto × peso) / Σ pesi. Andamento = media della metà più recente dei voti meno quella della metà più vecchia.</p>
      </Panel>
    </>
  );
}
