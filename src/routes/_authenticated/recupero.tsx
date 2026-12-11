import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useSchool } from "@/lib/data";
import { fmt, meanWith, neededVote, type Needed } from "@/lib/calc";
import { PageHeader, Panel, GradeBadge, Empty, gradeTone } from "@/components/app/ui";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/recupero")({ head: () => ({ meta: [{ title: "Recupero insufficienze — MySchool Premium" }] }), component: Recupero });

function NeedText({ n }: { n: Needed }) {
  if (n.kind === "already") return <span className="text-success">già raggiunto</span>;
  if (n.kind === "single") return <b>{fmt(n.vote)}</b>;
  return <span className="text-destructive">non basta un voto</span>;
}

function Recupero() {
  const { derived: d } = useSchool();
  const [all, setAll] = useState(false);
  const [w, setW] = useState("1");
  if (!d) return null;
  const weight = Math.max(0.1, Number(w.replace(",", ".")) || 1);
  const list = d.stats.filter((s) => s.weighted != null && (all || s.weighted < 6));
  return (
    <>
      <PageHeader title="Calcolatore delle insufficienze" desc="Calcolo esatto sui tuoi voti reali, con pesi e decimali." actions={
        <div className="flex items-end gap-4">
          <div><Label>Peso prossima verifica</Label><Input className="w-24" inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} /></div>
          <label className="flex items-center gap-2 text-sm"><Switch checked={all} onCheckedChange={setAll} />Tutte le materie</label>
        </div>} />
      {!list.length && <Empty>{d.grades.length ? "Nessuna materia sotto il 6. Attiva “Tutte le materie” per calcolare obiettivi più alti." : "Registra dei voti per usare il calcolatore."}</Empty>}
      <div className="grid gap-6">
        {list.map((s) => {
          const gs = d.grades.filter((g) => g.subject_id === s.subject.id);
          const targets = [6, 6.5, 7, 8].map((t) => ({ t, n: neededVote(gs, t, weight) }));
          const n6 = targets[0]!.n;
          return (
            <Panel key={s.subject.id} title={s.subject.name} right={<GradeBadge v={s.weighted} />}>
              <div className="grid gap-3 sm:grid-cols-4">
                {targets.map(({ t, n }) => (
                  <div key={t} className="rounded-xl border p-3"><div className="text-xs uppercase text-muted-foreground">Obiettivo {fmt(t)}</div><div className="mt-1 font-display text-2xl"><NeedText n={n} /></div></div>
                ))}
              </div>
              {n6.kind === "multi" && <div className="mt-4 rounded-xl bg-destructive/10 p-3 text-sm">
                <b>Matematicamente non è possibile arrivare al 6 con un solo voto</b> (servirebbe più di 10). Combinazioni di voti futuri uguali (peso {fmt(weight)}):
                <ul className="mt-1 list-disc pl-5">{n6.combos.map((c) => <li key={c.vote}>{c.count} voti da {fmt(c.vote)}</li>)}</ul>
              </div>}
              {n6.kind === "single" && <p className="mt-3 text-sm">Voti necessari per recuperare: <b>1</b> verifica con almeno <b>{fmt(n6.vote)}</b>.</p>}
              <div className="mt-4"><div className="mb-2 text-xs uppercase text-muted-foreground">Nuova media con ogni voto possibile</div>
                <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
                  {Array.from({ length: 10 }, (_, i) => i + 1).map((v) => { const m = meanWith(gs, [{ value: v, weight }]); return (
                    <div key={v} className={cn("rounded-lg p-2 text-center text-sm", gradeTone(m))}><div className="text-xs opacity-70">se {v}</div><div className="font-semibold">{fmt(m)}</div></div>); })}
                </div>
              </div>
            </Panel>
          );
        })}
      </div>
    </>
  );
}
