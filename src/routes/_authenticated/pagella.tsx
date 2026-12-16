import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { FileDown, Info, RotateCcw } from "lucide-react";
import { useSchool } from "@/lib/data";
import { useUser } from "@/lib/user";
import { fmt } from "@/lib/calc";
import { PageHeader, GradeBadge, Empty, Notice } from "@/components/app/ui";
import { LogoMark } from "@/components/app/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/pagella")({
  head: () => ({ meta: [{ title: "Pagella simulata — MySchool Premium" }, { name: "description", content: "Pagella digitale simulata esportabile in PDF." }] }),
  component: Pagella,
});
function Pagella() {
  const { data, derived: d } = useSchool();
  const { name } = useUser();
  const [hyp, setHyp] = useState<Record<string, string>>({});
  if (!data || !d) return null;
  const finals = d.stats.map((s) => { const h = Number((hyp[s.subject.id] ?? "").replace(",", ".")); return h >= 1 && h <= 10 ? h : s.weighted == null ? null : Math.round(s.weighted); });
  const valid = finals.filter((x): x is number => x != null);
  const avg = valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
  const ins = valid.filter((v) => v < 6).length, st = data.settings, edited = Object.values(hyp).some((v) => v.trim());
  return (
    <>
      <PageHeader title="Pagella simulata" desc="Ipotizza i voti finali e scarica la tua simulazione in PDF."
        actions={<>{edited && <Button variant="outline" onClick={() => setHyp({})}><RotateCcw className="h-4 w-4" />Azzera</Button>}<Button onClick={() => window.print()}><FileDown className="h-4 w-4" />Esporta PDF</Button></>} />
      <article className="print-card mx-auto max-w-3xl overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        <header className="bg-hero p-5 text-on-brand sm:p-7 print:bg-none print:text-foreground">
          <div className="flex items-center gap-3"><LogoMark className="h-10 w-10" /><div className="min-w-0"><div className="truncate text-lg font-extrabold tracking-tight">{st.school}</div><div className="truncate text-xs opacity-75">{st.location}</div></div></div>
          <dl className="mt-5 grid grid-cols-3 gap-3 text-sm">
            {[["Studente", name || "—"], ["Classe", st.class_name], ["Anno scolastico", st.school_year]].map(([l, v]) => <div key={l} className="min-w-0"><dt className="text-[11px] font-semibold uppercase tracking-wide opacity-65">{l}</dt><dd className="mt-0.5 truncate font-bold">{v}</dd></div>)}
          </dl>
        </header>
        <div className="border-y border-caution/40 bg-caution/15 px-4 py-2.5 text-center text-xs font-extrabold tracking-wide sm:text-sm">SIMULAZIONE PERSONALE – NON DOCUMENTO UFFICIALE</div>
        <div className="p-4 sm:p-6">
          {d.stats.length ? <>
            <div className="hidden grid-cols-[minmax(0,1fr)_4.5rem_6rem_4rem] gap-3 border-b border-border pb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground sm:grid print:grid"><span>Materia</span><span className="text-right">Media</span><span className="text-center">Ipotizzato</span><span className="text-right">Voto</span></div>
            <ul className="divide-y divide-border">{d.stats.map((s, i) => { const f = finals[i] ?? null; return (
              <li key={s.subject.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-2 py-3 sm:grid-cols-[minmax(0,1fr)_4.5rem_6rem_4rem] print:grid-cols-[minmax(0,1fr)_4.5rem_6rem_4rem] print:py-2">
                <div className="col-span-3 min-w-0 sm:col-span-1 print:col-span-1"><div className="break-words text-sm font-semibold">{s.subject.name}</div>{f != null && f < 6 && <div className="text-xs font-semibold text-destructive-ink">Insufficiente</div>}</div>
                <div className="tabular text-sm text-muted-foreground sm:text-right print:text-right"><span className="sm:hidden print:hidden">Media </span><b className="text-foreground">{fmt(s.weighted)}</b></div>
                <div className="print:text-center"><span className="tabular hidden text-sm print:inline">{hyp[s.subject.id]?.trim() ? fmt(f) : "—"}</span>
                  <Input aria-label={`Voto ipotizzato per ${s.subject.name}`} className="tabular h-10 w-20 text-center sm:mx-auto print:hidden" inputMode="decimal" placeholder={fmt(f, 0)} value={hyp[s.subject.id] ?? ""} onChange={(e) => setHyp({ ...hyp, [s.subject.id]: e.target.value })} /></div>
                <div className="flex justify-end"><GradeBadge v={f} /></div>
              </li>); })}</ul>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-secondary p-4"><div className="text-xs font-semibold text-muted-foreground">Media generale simulata</div><div className="tabular mt-1 text-3xl font-extrabold tracking-tight">{fmt(avg)}</div></div>
              <div className="rounded-xl bg-secondary p-4"><div className="text-xs font-semibold text-muted-foreground">Insufficienze</div><div className={"tabular mt-1 text-3xl font-extrabold tracking-tight " + (ins ? "text-destructive-ink" : "text-success-ink")}>{ins}</div></div>
            </div>
          </> : <Empty>Aggiungi materie e voti per comporre la pagella.</Empty>}
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Documento generato da MySchool Premium il {new Date().toLocaleDateString("it-IT")}. I voti finali sono un'ipotesi dello studente: la valutazione ufficiale spetta al consiglio di classe.</p>
        </div>
      </article>
      <Notice icon={Info} className="mx-auto mt-4 max-w-3xl print:hidden">Se non scrivi un voto ipotizzato viene usata la media arrotondata. Con “Esporta PDF” scegli “Salva come PDF” nella finestra di stampa.</Notice>
    </>
  );
}
