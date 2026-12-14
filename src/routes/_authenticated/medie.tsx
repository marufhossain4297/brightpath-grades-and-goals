import { createFileRoute } from "@tanstack/react-router";
import { Sigma } from "lucide-react";
import { useSchool } from "@/lib/data";
import { fmt } from "@/lib/calc";
import { PageHeader, Panel, GradeBadge, Empty, Trend, fmtDate } from "@/components/app/ui";

export const Route = createFileRoute("/_authenticated/medie")({ head: () => ({ meta: [{ title: "Medie — MySchool Premium" }, { name: "description", content: "Media generale, aritmetica, ponderata e per quadrimestre." }] }), component: Medie });

function Cell({ l, v }: { l: string; v: number | null }) {
  return <div className="min-w-0 rounded-xl bg-secondary/60 px-2 py-2 text-center"><div className="truncate text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{l}</div><div className="tabular mt-0.5 font-display text-sm font-semibold">{fmt(v)}</div></div>;
}
function Medie() {
  const { data, derived: d } = useSchool();
  if (!data || !d) return null;
  return (
    <>
      <PageHeader title="Medie" desc={`Il 1° quadrimestre termina il ${fmtDate(data.settings.q1_end, true)} (modificabile in Impostazioni).`} />
      <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
        <section className="rounded-3xl bg-hero p-5 text-on-brand shadow-lift animate-rise sm:p-6">
          <div className="text-sm font-medium opacity-75">Media generale</div>
          <div className="tabular mt-1 font-display text-6xl font-semibold leading-none">{fmt(d.general)}</div>
          <p className="mt-3 text-sm opacity-80">È la media delle medie ponderate di ogni materia: ogni materia conta allo stesso modo.</p>
        </section>
        <Panel title="Su tutti i voti" desc="Calcolate sull'intero registro, senza passare dalle materie.">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-secondary/60 p-3"><div className="text-xs text-muted-foreground">Aritmetica</div><div className="tabular font-display text-2xl font-semibold">{fmt(d.allArithmetic)}</div><div className="mt-1 text-[11px] text-muted-foreground">Σ voti / n° voti</div></div>
            <div className="rounded-2xl bg-secondary/60 p-3"><div className="text-xs text-muted-foreground">Ponderata</div><div className="tabular font-display text-2xl font-semibold">{fmt(d.allWeighted)}</div><div className="mt-1 text-[11px] text-muted-foreground">Σ(voto × peso) / Σ pesi</div></div>
          </div>
        </Panel>
        <Panel title="Per quadrimestre" desc="Media generale calcolata sui voti di ciascun periodo.">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-secondary/60 p-3"><div className="text-xs text-muted-foreground">1° quadrimestre</div><div className="tabular font-display text-2xl font-semibold">{fmt(d.t1)}</div></div>
            <div className="rounded-2xl bg-secondary/60 p-3"><div className="text-xs text-muted-foreground">2° quadrimestre</div><div className="tabular font-display text-2xl font-semibold">{fmt(d.t2)}</div>{d.t2 == null && <div className="mt-1 text-[11px] text-muted-foreground">Ancora nessun voto</div>}</div>
          </div>
        </Panel>
      </div>

      <h2 className="mb-3 mt-7 px-1 text-lg font-semibold">Medie per materia</h2>
      {d.stats.length ? (
        <ul className="grid gap-3 md:grid-cols-2 lg:gap-4">
          {d.stats.map((s) => (
            <li key={s.subject.id} className="min-w-0 rounded-3xl border border-border/70 bg-card p-4 shadow-soft animate-rise">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1"><h3 className="break-words text-sm font-semibold leading-snug">{s.subject.name}</h3><p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground"><span>{s.count} {s.count === 1 ? "voto" : "voti"}</span><span className="inline-flex items-center gap-1">Andamento <Trend v={s.trend} /></span></p></div>
                <div className="text-right"><GradeBadge v={s.weighted} /><div className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">Ponderata</div></div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2"><Cell l="Aritmetica" v={s.arithmetic} /><Cell l="1° quadr." v={s.t1} /><Cell l="2° quadr." v={s.t2} /></div>
            </li>
          ))}
        </ul>
      ) : <Empty icon={Sigma}>Nessuna materia.</Empty>}
      <p className="mt-4 px-1 text-xs text-muted-foreground">Andamento = media ponderata della metà più recente dei voti meno quella della metà più vecchia.</p>
    </>
  );
}
