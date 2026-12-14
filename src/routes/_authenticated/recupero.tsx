import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Target } from "lucide-react";
import { useSchool } from "@/lib/data";
import { fmt, meanWith, neededVote, type Needed, type SubjectStat } from "@/lib/calc";
import { PageHeader, GradeBadge, Empty, Field, gradeTone, gradeColor, Meter } from "@/components/app/ui";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/recupero")({ head: () => ({ meta: [{ title: "Recupero insufficienze — MySchool Premium" }, { name: "description", content: "Quanto devi prendere per arrivare al 6, 6,5, 7 e 8." }] }), component: Recupero });

type G = { value: number; weight: number };
function TargetTile({ t, n }: { t: number; n: Needed }) {
  const best = n.kind === "multi" ? n.combos.filter((c) => Number.isFinite(c.count))[0] : undefined;
  return (
    <div className={cn("min-w-0 rounded-2xl border p-3", n.kind === "already" ? "border-success/30 bg-success/8" : n.kind === "multi" ? "border-destructive/25 bg-destructive/6" : "border-border bg-secondary/50")}>
      <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Obiettivo {fmt(t)}</div>
      {n.kind === "already" ? <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-success-ink"><CheckCircle2 className="h-4 w-4" />Raggiunto</div>
        : n.kind === "single" ? <><div className="tabular mt-0.5 font-display text-2xl font-semibold">{fmt(n.vote)}</div><div className="text-[11px] text-muted-foreground">voto necessario · 1 verifica</div></>
        : <><div className="mt-0.5 font-display text-base font-semibold text-destructive-ink">{best ? `${best.count} × ${fmt(best.vote)}` : "Non raggiungibile"}</div><div className="text-[11px] text-muted-foreground">{best ? "un solo voto non basta" : "con i voti previsti"}</div></>}
    </div>
  );
}
function Card({ s, gs, weight }: { s: SubjectStat; gs: G[]; weight: number }) {
  const [sim, setSim] = useState(7);
  const targets = [6, 6.5, 7, 8].map((t) => ({ t, n: neededVote(gs, t, weight) }));
  const n6 = targets[0]!.n;
  const simMean = meanWith(gs, [{ value: sim, weight }]);
  return (
    <section className="min-w-0 rounded-3xl border border-border/70 bg-card p-4 shadow-soft animate-rise sm:p-6">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1"><h2 className="break-words text-base font-semibold leading-snug sm:text-lg">{s.subject.name}</h2><p className="text-xs text-muted-foreground">Media attuale (ponderata) · {s.count} {s.count === 1 ? "voto" : "voti"}</p></div>
        <GradeBadge v={s.weighted} size="lg" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">{targets.map(({ t, n }) => <TargetTile key={t} t={t} n={n} />)}</div>

      <div className="mt-4 rounded-2xl bg-secondary/50 p-3 text-sm">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Verifiche necessarie per il 6</div>
        {n6.kind === "already" ? <p className="mt-1">Sei già al 6: nessuna verifica di recupero necessaria.</p>
          : n6.kind === "single" ? <p className="mt-1"><b>1 verifica</b> (peso {fmt(weight)}) con almeno <b className="tabular">{fmt(n6.vote)}</b>.</p>
          : <><p className="mt-1"><b>Con un solo voto non è matematicamente possibile</b> (servirebbe più di 10). Combinazioni di voti uguali, peso {fmt(weight)}:</p>
            <div className="mt-2 flex flex-wrap gap-1.5">{n6.combos.filter((c) => Number.isFinite(c.count)).map((c) => <span key={c.vote} className="tabular rounded-full bg-card px-2.5 py-1 text-xs font-semibold shadow-soft">{c.count} × {fmt(c.vote)}</span>)}</div></>}
      </div>

      <div className="mt-4">
        <div className="flex items-end justify-between gap-3">
          <div><div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Simulazione di recupero</div><div className="mt-0.5 text-sm">Se alla prossima prendo <b className="tabular">{fmt(sim)}</b></div></div>
          <div className="text-right"><div className="text-[11px] text-muted-foreground">nuova media</div><span className={cn("tabular inline-flex rounded-xl px-2.5 py-1 font-display text-lg font-semibold", gradeTone(simMean))}>{fmt(simMean)}</span></div>
        </div>
        <Slider aria-label={`Voto simulato per ${s.subject.name}`} className="mt-4 py-2" min={1} max={10} step={0.25} value={[sim]} onValueChange={(v) => setSim(v[0] ?? 7)} />
        <Meter className="mt-3" value={((simMean ?? 0) / 10) * 100} color={gradeColor(simMean)} label="Nuova media simulata" />
        <div className="mt-3 grid grid-cols-5 gap-1.5 sm:grid-cols-10">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((v) => { const m = meanWith(gs, [{ value: v, weight }]); return (
            <button type="button" key={v} onClick={() => setSim(v)} aria-label={`Simula voto ${v}`} className={cn("min-h-12 cursor-pointer rounded-xl p-1.5 text-center transition-transform active:scale-95", gradeTone(m), sim === v && "ring-2 ring-primary")}><div className="text-[10px] opacity-75">con {v}</div><div className="tabular text-sm font-semibold">{fmt(m)}</div></button>); })}
        </div>
      </div>
    </section>
  );
}

function Recupero() {
  const { derived: d } = useSchool();
  const [all, setAll] = useState(false);
  const [w, setW] = useState("1");
  if (!d) return null;
  const weight = Math.max(0.1, Number(w.replace(",", ".")) || 1);
  const list = d.stats.filter((s) => s.weighted != null && (all || s.weighted < 6)).sort((a, b) => (a.weighted ?? 0) - (b.weighted ?? 0));
  return (
    <>
      <PageHeader title="Recupero" desc="Calcolo esatto sui tuoi voti reali, con pesi e decimali." />
      <div className="mb-4 flex flex-wrap items-end gap-4 rounded-3xl border border-border/70 bg-card p-4 shadow-soft">
        <Field label="Peso della prossima verifica" className="w-44"><Input aria-label="Peso della prossima verifica" inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} /></Field>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium"><Switch checked={all} onCheckedChange={setAll} />Mostra tutte le materie</label>
      </div>
      {!list.length && <Empty icon={Target}>{d.grades.length ? "Nessuna materia sotto il 6. Attiva “Mostra tutte le materie” per calcolare obiettivi più alti." : "Registra dei voti per usare il calcolatore."}</Empty>}
      <div className="grid gap-4 lg:gap-6">
        {list.map((s) => <Card key={s.subject.id} s={s} weight={weight} gs={d.grades.filter((g) => g.subject_id === s.subject.id)} />)}
      </div>
    </>
  );
}
