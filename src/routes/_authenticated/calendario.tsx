import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSchool, todayISO, subjectName } from "@/lib/data";
import { run } from "@/lib/mut";
import { PageHeader, Panel, Empty, KIND_LABEL } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/calendario")({
  head: () => ({ meta: [{ title: "Calendario — MySchool Premium" }, { name: "description", content: "Verifiche, interrogazioni, compiti e scadenze." }] }),
  component: Calendario,
});
const KINDS = ["verifica", "interrogazione", "compito", "progetto", "scadenza"] as const;
function Calendario() {
  const { data, refresh } = useSchool();
  const [f, setF] = useState({ date: todayISO(), kind: "verifica", title: "", subject_id: "", notes: "" });
  if (!data) return null;
  const today = todayISO();
  return (
    <>
      <PageHeader title="Calendario" desc="I promemoria compaiono nella campanella in alto per gli eventi dei prossimi 3 giorni." />
      <Panel title="Nuovo evento" className="mb-6">
        <form className="grid gap-3 sm:grid-cols-5" onSubmit={async (e) => {
          e.preventDefault();
          if (!f.title.trim()) { toast.error("Inserisci un titolo"); return; }
          if (await run(() => supabase.from("events").insert({ user_id: data.user_id, date: f.date, kind: f.kind, title: f.title.trim(), subject_id: f.subject_id || null, notes: f.notes || null }), "Evento aggiunto", refresh)) setF({ ...f, title: "", notes: "" });
        }}>
          <div><Label>Data</Label><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
          <div><Label>Tipo</Label><select className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select></div>
          <div><Label>Materia</Label><select className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={f.subject_id} onChange={(e) => setF({ ...f, subject_id: e.target.value })}><option value="">Generale</option>{data.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          <div className="sm:col-span-2"><Label>Titolo</Label><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="es. Verifica equazioni" /></div>
          <Button type="submit" className="sm:col-span-5">Aggiungi</Button>
        </form>
      </Panel>
      <Panel title="Eventi">
        {data.events.length ? <ul className="divide-y text-sm">{data.events.map((e) => (
          <li key={e.id} className={cn("flex items-center justify-between gap-2 py-2", (e.done || e.date < today) && "opacity-55")}>
            <span><b>{e.date}</b> · {KIND_LABEL[e.kind]} · {e.title} · {subjectName(data.subjects, e.subject_id)}{e.done && " · fatto"}</span>
            <span className="flex">
              <Button size="icon" variant="ghost" aria-label="Segna come fatto" onClick={() => run(() => supabase.from("events").update({ done: !e.done }).eq("id", e.id), e.done ? "Riaperto" : "Fatto", refresh)}><Check className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" aria-label="Elimina" onClick={() => run(() => supabase.from("events").delete().eq("id", e.id), "Eliminato", refresh)}><Trash2 className="h-4 w-4" /></Button>
            </span>
          </li>
        ))}</ul> : <Empty>Nessun evento.</Empty>}
      </Panel>
    </>
  );
}
