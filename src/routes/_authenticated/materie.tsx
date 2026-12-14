import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { BookOpen, Download, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/data";
import { fetchOfficialTimetable } from "@/lib/timetable.functions";
import { run } from "@/lib/mut";
import { fmt, type SubjectStat } from "@/lib/calc";
import { PageHeader, Panel, GradeBadge, Empty, Level, Trend, Meter, Chips, Field, gradeColor } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/materie")({ head: () => ({ meta: [{ title: "Materie — MySchool Premium" }, { name: "description", content: "Le materie della classe con media, andamento e obiettivo." }] }), component: Materie });

type Slot = { day: string; hour: number; duration: number; subject: string; room: string };
type F = { name: string; hours: string; target: string };
const num = (s: string) => Number(s.replace(",", "."));

function SubjectForm({ init, label, onSubmit }: { init: F; label: string; onSubmit: (f: F) => Promise<unknown> }) {
  const [f, setF] = useState(init);
  return (
    <form className="grid gap-4" onSubmit={async (e) => {
      e.preventDefault();
      if (!f.name.trim()) { toast.error("Inserisci il nome della materia"); return; }
      if (!(num(f.hours || "0") >= 0)) { toast.error("Ore settimanali non valide"); return; }
      if (!(num(f.target) >= 1 && num(f.target) <= 10)) { toast.error("L'obiettivo deve essere tra 1 e 10"); return; }
      await onSubmit(f);
    }}>
      <Field label="Nome"><Input aria-label="Nome materia" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Ore a settimana"><Input aria-label="Ore a settimana" inputMode="decimal" value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} /></Field>
        <Field label="Obiettivo (1–10)"><Input aria-label="Obiettivo" inputMode="decimal" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} /></Field>
      </div>
      <Button size="lg">{label}</Button>
    </form>
  );
}

function Materie() {
  const { data, derived, refresh } = useSchool();
  const fetchTT = useServerFn(fetchOfficialTimetable);
  const [busy, setBusy] = useState(false);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [day, setDay] = useState("");
  const [add, setAdd] = useState(false);
  const [edit, setEdit] = useState<SubjectStat | null>(null);
  if (!data || !derived) return null;

  const importOfficial = async () => {
    setBusy(true);
    try {
      const r = await fetchTT({ data: { className: data.settings.class_name } });
      if (!r.found) { toast.error(`Classe ${data.settings.class_name} non trovata nell'orario ufficiale. Inserisci le materie a mano.`); return; }
      setSlots(r.slots); setDay(r.slots[0]?.day ?? "");
      const existing = new Set(data.subjects.map((s) => s.name.toLowerCase()));
      const rows = r.subjects.filter((s) => !existing.has(s.name.toLowerCase())).map((s) => ({ user_id: data.user_id, name: s.name, weekly_hours: s.weekly_hours }));
      // Update hours of subjects already present, insert the new ones.
      for (const s of r.subjects) { const ex = data.subjects.find((x) => x.name.toLowerCase() === s.name.toLowerCase()); if (ex && Number(ex.weekly_hours) !== s.weekly_hours) await supabase.from("subjects").update({ weekly_hours: s.weekly_hours }).eq("id", ex.id); }
      if (rows.length) await run(() => supabase.from("subjects").insert(rows), `${rows.length} materie importate dall'orario ufficiale`, refresh);
      else { toast.success("Materie già aggiornate con l'orario ufficiale"); await refresh(); }
    } catch (e) { toast.error("Orario non raggiungibile: " + (e instanceof Error ? e.message : "") + ". Puoi inserire le materie manualmente."); }
    finally { setBusy(false); }
  };
  const days = slots ? [...new Set(slots.map((s) => s.day))] : [];
  const hoursList = slots ? [...new Set(slots.map((s) => s.hour))].sort((a, b) => a - b) : [];
  return (
    <>
      <PageHeader title="Materie" desc={`${derived.subjects.length} materie · ${fmt(derived.weeklyHours)} ore settimanali.`}
        actions={<>
          <Button variant="outline" onClick={importOfficial} disabled={busy}><Download className="h-4 w-4" />{busy ? "Lettura in corso…" : `Orario ufficiale ${data.settings.class_name}`}</Button>
          <Button onClick={() => setAdd(true)}><Plus className="h-4 w-4" />Aggiungi materia</Button>
        </>} />

      {derived.stats.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
          {derived.stats.map((st) => {
            const { subject: s, count, weighted, trend, status } = st;
            return (
              <li key={s.id} className="flex min-w-0 flex-col gap-3 rounded-3xl border border-border/70 bg-card p-4 shadow-soft animate-rise">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1"><h2 className="break-words text-sm font-semibold leading-snug">{s.name}</h2><p className="mt-0.5 text-xs text-muted-foreground">{count} {count === 1 ? "voto" : "voti"} · {fmt(s.weekly_hours)} h/sett.</p></div>
                  <GradeBadge v={weighted} size="lg" />
                </div>
                <div className="flex flex-wrap items-center gap-2">{status === "nd" ? <Level l="nd" label="Nessun voto" /> : <Level l={status} />}<span className="inline-flex items-center gap-1 text-xs text-muted-foreground">Andamento <Trend v={trend} /></span></div>
                <div>
                  <div className="mb-1.5 flex justify-between text-xs text-muted-foreground"><span>Obiettivo</span><span className="tabular"><b className="text-foreground">{fmt(weighted)}</b> / {fmt(s.target)}</span></div>
                  <Meter value={weighted == null ? 0 : (weighted / s.target) * 100} color={weighted != null && weighted >= s.target ? "var(--color-success)" : gradeColor(weighted)} label={`Obiettivo ${s.name}`} />
                  <p className="mt-1.5 text-xs text-muted-foreground">{weighted == null ? "In attesa del primo voto." : weighted >= s.target ? "Obiettivo raggiunto." : `Mancano ${fmt(s.target - weighted)} punti di media.`}</p>
                </div>
                <Button variant="ghost" size="sm" className="-mb-1 self-end" onClick={() => setEdit(st)}><Pencil className="h-3.5 w-3.5" />Modifica</Button>
              </li>
            );
          })}
        </ul>
      ) : <Empty icon={BookOpen}>Nessuna materia: importa l'orario ufficiale o aggiungile a mano.</Empty>}

      {slots && <Panel title={`Orario settimanale ${data.settings.class_name}`} desc="Letto in tempo reale da calvino.edu.it/orario." className="mt-4 lg:mt-6">
        <div className="lg:hidden">
          <Chips options={days.map((d) => ({ v: d, l: d.charAt(0).toUpperCase() + d.slice(1) }))} value={day} onChange={setDay} />
          <ul className="mt-3 space-y-2">{slots.filter((x) => x.day === day).sort((a, b) => a.hour - b.hour).map((x) => (
            <li key={x.hour} className="flex items-center gap-3 rounded-2xl bg-secondary/60 p-3 text-sm"><span className="tabular w-12 shrink-0 font-display font-semibold">{x.hour}:00</span><span className="min-w-0 flex-1 break-words font-medium">{x.subject}</span>{x.room && <span className="shrink-0 text-xs text-muted-foreground">{x.room}</span>}</li>
          ))}</ul>
        </div>
        <div className="hidden overflow-x-auto lg:block"><table className="w-full table-fixed text-xs">
          <thead><tr><th className="w-14 p-1.5 text-left text-muted-foreground">Ora</th>{days.map((d) => <th key={d} className="p-1.5 text-left capitalize text-muted-foreground">{d}</th>)}</tr></thead>
          <tbody>{hoursList.map((h) => <tr key={h} className="border-t"><td className="tabular p-1.5 font-semibold">{h}:00</td>
            {days.map((d) => { const s = slots.find((x) => x.day === d && x.hour <= h && h < x.hour + x.duration); return <td key={d} className="p-1.5 align-top">{s ? <span className="block break-words rounded-xl bg-secondary px-2 py-1.5 font-medium text-secondary-foreground">{s.subject}{s.room && <span className="block font-normal text-muted-foreground">{s.room}</span>}</span> : ""}</td>; })}</tr>)}</tbody>
        </table></div>
      </Panel>}
      <p className="mt-4 break-words px-1 text-xs text-muted-foreground">Fonte orario: {data.settings.timetable_url}</p>

      <Dialog open={add} onOpenChange={setAdd}>
        <DialogContent className="rounded-3xl sm:max-w-md"><DialogHeader><DialogTitle>Nuova materia</DialogTitle><DialogDescription>Aggiungi una materia a mano.</DialogDescription></DialogHeader>
          <SubjectForm label="Aggiungi" init={{ name: "", hours: "", target: "6" }} onSubmit={async (f) => { if (await run(() => supabase.from("subjects").insert({ user_id: data.user_id, name: f.name.trim(), weekly_hours: num(f.hours || "0"), target: num(f.target) }), "Materia aggiunta", refresh)) setAdd(false); }} />
        </DialogContent>
      </Dialog>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="rounded-3xl sm:max-w-md"><DialogHeader><DialogTitle>Modifica materia</DialogTitle><DialogDescription>Nome, ore settimanali e obiettivo.</DialogDescription></DialogHeader>
          {edit && <>
            <SubjectForm label="Salva" init={{ name: edit.subject.name, hours: String(edit.subject.weekly_hours).replace(".", ","), target: String(edit.subject.target).replace(".", ",") }}
              onSubmit={async (f) => { if (await run(() => supabase.from("subjects").update({ name: f.name.trim(), weekly_hours: num(f.hours || "0"), target: num(f.target) }).eq("id", edit.subject.id), "Materia aggiornata", refresh)) setEdit(null); }} />
            <Button variant="ghost" className="text-destructive-ink" onClick={async () => { if (confirm(`Eliminare ${edit.subject.name} e tutti i suoi voti?`) && await run(() => supabase.from("subjects").delete().eq("id", edit.subject.id), "Materia eliminata", refresh)) setEdit(null); }}><Trash2 className="h-4 w-4" />Elimina materia e voti</Button>
          </>}
        </DialogContent>
      </Dialog>
    </>
  );
}
