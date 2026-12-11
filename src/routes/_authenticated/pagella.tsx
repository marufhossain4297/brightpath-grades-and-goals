import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Printer } from "lucide-react";
import { useSchool } from "@/lib/data";
import { fmt } from "@/lib/calc";
import { PageHeader, Panel, GradeBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/pagella")({
  head: () => ({ meta: [{ title: "Pagella simulata — MySchool Premium" }, { name: "description", content: "Pagella digitale simulata esportabile in PDF." }] }),
  component: Pagella,
});
function Pagella() {
  const { data, derived: d } = useSchool();
  const [hyp, setHyp] = useState<Record<string, string>>({});
  if (!data || !d) return null;
  const finals = d.stats.map((s) => { const h = Number((hyp[s.subject.id] ?? "").replace(",", ".")); return h >= 1 && h <= 10 ? h : s.weighted == null ? null : Math.round(s.weighted); });
  const valid = finals.filter((x): x is number => x != null);
  const avg = valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
  return (
    <>
      <PageHeader title="Pagella simulata" actions={<Button onClick={() => window.print()} className="print:hidden"><Printer className="mr-1 h-4 w-4" />Esporta PDF</Button>} />
      <Panel>
        <div className="mb-4 rounded-lg border border-caution/40 bg-caution/10 p-3 text-sm font-semibold">SIMULAZIONE PERSONALE — NON È UNA PAGELLA UFFICIALE. La valutazione spetta al consiglio di classe.</div>
        <div className="mb-4 text-sm">{data.settings.school} · {data.settings.location} · Classe {data.settings.class_name} · a.s. {data.settings.school_year}</div>
        <table className="w-full text-sm"><thead><tr className="border-b text-left text-muted-foreground"><th className="py-2">Materia</th><th>Media</th><th>Voto ipotizzato</th><th>Esito</th></tr></thead>
          <tbody>{d.stats.map((s, i) => { const f = finals[i] ?? null; return (
            <tr key={s.subject.id} className="border-b"><td className="py-2">{s.subject.name}</td><td>{fmt(s.weighted)}</td>
              <td><span className="hidden print:inline">{fmt(f)}</span><Input className="h-8 w-20 print:hidden" inputMode="decimal" placeholder={fmt(f)} value={hyp[s.subject.id] ?? ""} onChange={(e) => setHyp({ ...hyp, [s.subject.id]: e.target.value })} /></td>
              <td><GradeBadge v={f} /> {f != null && f < 6 && <span className="ml-1 text-destructive">insufficiente</span>}</td></tr>); })}</tbody></table>
        <div className="mt-4 text-sm">Media generale simulata: <b>{fmt(avg)}</b> · Insufficienze: <b>{valid.filter((v) => v < 6).length}</b></div>
        <p className="mt-2 text-xs text-muted-foreground">Voto ipotizzato = media arrotondata, se non ne inserisci uno tu. Usa “Esporta PDF” e scegli “Salva come PDF”.</p>
      </Panel>
    </>
  );
}
