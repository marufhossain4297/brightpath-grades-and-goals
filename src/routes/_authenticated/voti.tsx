import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSchool, todayISO, subjectName, type GradeRow } from "@/lib/data";
import { isValidGrade, termOf } from "@/lib/calc";
import { run } from "@/lib/mut";
import { PageHeader, Panel, GradeBadge, Empty, KIND_LABEL } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/voti")({ head: () => ({ meta: [{ title: "Voti — MySchool Premium" }] }), component: Voti });

type Form = { subject_id: string; value: string; date: string; kind: string; weight: string; notes: string };
const parseNum = (s: string) => Number(s.replace(",", "."));

function GradeForm({ init, onSubmit, label }: { init: Form; onSubmit: (f: Form) => Promise<boolean>; label: string }) {
  const { data } = useSchool();
  const [f, setF] = useState(init);
  const set = (k: keyof Form) => (v: string) => setF({ ...f, [k]: v });
  return (
    <form className="grid gap-3 sm:grid-cols-6" onSubmit={async (e) => {
      e.preventDefault();
      if (!f.subject_id) return toast.error("Scegli una materia");
      if (!isValidGrade(parseNum(f.value))) return toast.error("Il voto deve essere tra 1 e 10");
      if (!(parseNum(f.weight) > 0)) return toast.error("Il peso deve essere maggiore di 0");
      if (await onSubmit(f)) setF({ ...init, value: "", notes: "" });
      return;
    }}>
      <div className="sm:col-span-2"><Label>Materia</Label>
        <Select value={f.subject_id} onValueChange={set("subject_id")}><SelectTrigger><SelectValue placeholder="Materia" /></SelectTrigger>
          <SelectContent>{data?.subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select></div>
      <div><Label>Voto (1–10)</Label><Input inputMode="decimal" placeholder="es. 6,25" value={f.value} onChange={(e) => set("value")(e.target.value)} /></div>
      <div><Label>Data</Label><Input type="date" value={f.date} onChange={(e) => set("date")(e.target.value)} /></div>
      <div><Label>Tipologia</Label>
        <Select value={f.kind} onValueChange={set("kind")}><SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{["scritto", "orale", "pratico"].map((k) => <SelectItem key={k} value={k}>{KIND_LABEL[k]}</SelectItem>)}</SelectContent></Select></div>
      <div><Label>Peso</Label><Input inputMode="decimal" value={f.weight} onChange={(e) => set("weight")(e.target.value)} /></div>
      <div className="sm:col-span-5"><Label>Note</Label><Textarea rows={1} value={f.notes} onChange={(e) => set("notes")(e.target.value)} /></div>
      <div className="flex items-end"><Button className="w-full">{label}</Button></div>
    </form>
  );
}

function Voti() {
  const { data, refresh } = useSchool();
  const [edit, setEdit] = useState<GradeRow | null>(null);
  const [filter, setFilter] = useState("all");
  if (!data) return null;
  const toRow = (f: Form) => ({ subject_id: f.subject_id, value: parseNum(f.value), date: f.date, kind: f.kind, weight: parseNum(f.weight), notes: f.notes || null });
  const list = [...data.grades].filter((g) => filter === "all" || g.subject_id === filter).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <PageHeader title="Voti" desc="Scala da 1 a 10, decimali ammessi (es. 4,5 · 6,25 · 7,5). Media e piano si aggiornano subito." />
      <Panel title="Nuovo voto">
        {data.subjects.length ? <GradeForm label="Aggiungi" init={{ subject_id: "", value: "", date: todayISO(), kind: "scritto", weight: "1", notes: "" }}
          onSubmit={(f) => run(() => supabase.from("grades").insert({ ...toRow(f), user_id: data.user_id }), "Voto salvato", refresh)} /> : <Empty>Aggiungi prima le materie.</Empty>}
      </Panel>
      <Panel title={`Registro (${list.length})`} className="mt-6" right={
        <Select value={filter} onValueChange={setFilter}><SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">Tutte le materie</SelectItem>{data.subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select>}>
        {list.length ? <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground"><tr><th className="py-2">Data</th><th>Materia</th><th>Voto</th><th>Tipo</th><th>Peso</th><th>Q</th><th>Note</th><th /></tr></thead>
          <tbody>{list.map((g) => (
            <tr key={g.id} className="border-t">
              <td className="py-2">{g.date}</td><td>{subjectName(data.subjects, g.subject_id)}</td><td><GradeBadge v={Number(g.value)} /></td>
              <td>{KIND_LABEL[g.kind]}</td><td>{Number(g.weight)}</td><td>{termOf(g.date, data.settings.q1_end)}°</td><td className="max-w-48 truncate text-muted-foreground">{g.notes}</td>
              <td className="whitespace-nowrap text-right">
                <Button size="icon" variant="ghost" aria-label="Modifica" onClick={() => setEdit(g)}><Pencil className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" aria-label="Elimina" onClick={() => confirm("Eliminare questo voto?") && run(() => supabase.from("grades").delete().eq("id", g.id), "Voto eliminato", refresh)}><Trash2 className="h-4 w-4" /></Button>
              </td>
            </tr>))}</tbody></table></div> : <Empty>Nessun voto registrato.</Empty>}
      </Panel>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-w-3xl"><DialogHeader><DialogTitle>Modifica voto</DialogTitle></DialogHeader>
          {edit && <GradeForm label="Salva" init={{ subject_id: edit.subject_id, value: String(edit.value).replace(".", ","), date: edit.date, kind: edit.kind, weight: String(edit.weight), notes: edit.notes ?? "" }}
            onSubmit={async (f) => { const ok = await run(() => supabase.from("grades").update(toRow(f)).eq("id", edit.id), "Voto aggiornato", refresh); if (ok) setEdit(null); return ok; }} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
