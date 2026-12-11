import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/data";
import { fetchOfficialTimetable } from "@/lib/timetable.functions";
import { run } from "@/lib/mut";
import { fmt } from "@/lib/calc";
import { PageHeader, Panel, GradeBadge, Empty } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/materie")({ head: () => ({ meta: [{ title: "Materie — MySchool Premium" }] }), component: Materie });

type Slot = { day: string; hour: number; duration: number; subject: string; room: string };

function Materie() {
  const { data, derived, refresh } = useSchool();
  const fetchTT = useServerFn(fetchOfficialTimetable);
  const [busy, setBusy] = useState(false);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [name, setName] = useState(""); const [hours, setHours] = useState("");
  if (!data || !derived) return null;

  const importOfficial = async () => {
    setBusy(true);
    try {
      const r = await fetchTT({ data: { className: data.settings.class_name } });
      if (!r.found) { toast.error(`Classe ${data.settings.class_name} non trovata nell'orario ufficiale. Inserisci le materie a mano.`); return; }
      setSlots(r.slots);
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
      <PageHeader title="Materie" desc={`Totale ${fmt(derived.weeklyHours)} ore settimanali. Fonte orario: ${data.settings.timetable_url}`}
        actions={<Button onClick={importOfficial} disabled={busy}><Download className="mr-1 h-4 w-4" />{busy ? "Lettura in corso…" : `Importa orario ufficiale ${data.settings.class_name}`}</Button>} />
      <Panel title="Aggiungi materia manualmente">
        <form className="flex flex-wrap items-end gap-3" onSubmit={async (e) => { e.preventDefault(); if (!name.trim()) return;
          if (await run(() => supabase.from("subjects").insert({ user_id: data.user_id, name: name.trim(), weekly_hours: Number(hours.replace(",", ".")) || 0 }), "Materia aggiunta", refresh)) { setName(""); setHours(""); } }}>
          <div className="min-w-56 flex-1"><Label>Nome</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="w-32"><Label>Ore/settimana</Label><Input inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} /></div>
          <Button>Aggiungi</Button>
        </form>
      </Panel>
      <Panel title="Le tue materie" className="mt-6">
        {derived.stats.length ? <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground"><tr><th className="py-2">Materia</th><th>Ore/sett.</th><th>Obiettivo</th><th>Voti</th><th>Media</th><th /></tr></thead>
          <tbody>{derived.stats.map(({ subject: s, count, weighted }) => (
            <tr key={s.id} className="border-t">
              <td className="py-2"><Input defaultValue={s.name} className="h-8" onBlur={(e) => e.target.value.trim() && e.target.value !== s.name && run(() => supabase.from("subjects").update({ name: e.target.value.trim() }).eq("id", s.id), "Salvato", refresh)} /></td>
              <td><Input defaultValue={String(s.weekly_hours)} className="h-8 w-20" inputMode="decimal" onBlur={(e) => { const v = Number(e.target.value.replace(",", ".")); if (v >= 0 && v !== s.weekly_hours) run(() => supabase.from("subjects").update({ weekly_hours: v }).eq("id", s.id), "Salvato", refresh); }} /></td>
              <td><Input defaultValue={String(s.target)} className="h-8 w-20" inputMode="decimal" onBlur={(e) => { const v = Number(e.target.value.replace(",", ".")); if (v >= 1 && v <= 10 && v !== s.target) run(() => supabase.from("subjects").update({ target: v }).eq("id", s.id), "Obiettivo salvato", refresh); }} /></td>
              <td>{count}</td><td><GradeBadge v={weighted} /></td>
              <td className="text-right"><Button size="icon" variant="ghost" aria-label="Elimina" onClick={() => confirm(`Eliminare ${s.name} e tutti i suoi voti?`) && run(() => supabase.from("subjects").delete().eq("id", s.id), "Materia eliminata", refresh)}><Trash2 className="h-4 w-4" /></Button></td>
            </tr>))}</tbody></table></div> : <Empty>Nessuna materia: importa l'orario ufficiale o aggiungile a mano.</Empty>}
      </Panel>
      {slots && <Panel title={`Orario settimanale ufficiale ${data.settings.class_name}`} className="mt-6">
        <div className="overflow-x-auto"><table className="w-full text-xs">
          <thead><tr><th className="p-1 text-left">Ora</th>{days.map((d) => <th key={d} className="p-1 text-left capitalize">{d}</th>)}</tr></thead>
          <tbody>{hoursList.map((h) => <tr key={h} className="border-t"><td className="p-1 font-semibold">{h}:00</td>
            {days.map((d) => { const s = slots.find((x) => x.day === d && x.hour <= h && h < x.hour + x.duration); return <td key={d} className="p-1">{s ? <span className="block rounded bg-secondary px-1.5 py-1">{s.subject}{s.room && <span className="block text-muted-foreground">{s.room}</span>}</span> : ""}</td>; })}</tr>)}</tbody>
        </table></div>
        <p className="mt-2 text-xs text-muted-foreground">Dati letti in tempo reale da calvino.edu.it/orario.</p>
      </Panel>}
    </>
  );
}
