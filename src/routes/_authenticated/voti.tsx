import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ListChecks, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSchool, todayISO, addDays, subjectName, type GradeRow } from "@/lib/data";
import { fmt, isValidGrade, termOf, weightedMean } from "@/lib/calc";
import { run } from "@/lib/mut";
import { PageHeader, Panel, GradeBadge, Empty, Chips, Field, Pill, KIND_LABEL, fmtDate } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/voti")({ head: () => ({ meta: [{ title: "Voti — MySchool Premium" }, { name: "description", content: "Registro dei voti da 1 a 10 con ricerca, filtri e ordinamento." }] }), component: Voti });

type Form = { subject_id: string; value: string; date: string; kind: string; weight: string; notes: string };
const parseNum = (s: string) => Number(s.replace(",", "."));
const KINDS = [{ v: "scritto", l: "Scritto" }, { v: "orale", l: "Orale" }, { v: "pratico", l: "Pratico" }] as const;
const KIND_FILTER = [{ v: "all", l: "Tutte" }, ...KINDS] as const;
const PERIODS = [{ v: "all", l: "Tutto l'anno" }, { v: "q1", l: "1° quadrimestre" }, { v: "q2", l: "2° quadrimestre" }, { v: "30", l: "Ultimi 30 giorni" }, { v: "7", l: "Ultimi 7 giorni" }] as const;
const SORTS = [{ v: "new", l: "Più recenti" }, { v: "old", l: "Meno recenti" }, { v: "high", l: "Voto più alto" }, { v: "low", l: "Voto più basso" }, { v: "sub", l: "Materia (A–Z)" }] as const;

function GradeForm({ init, onSubmit, label }: { init: Form; onSubmit: (f: Form) => Promise<boolean>; label: string }) {
  const { data } = useSchool();
  const [f, setF] = useState(init);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Form) => (v: string) => setF({ ...f, [k]: v });
  const val = parseNum(f.value);
  return (
    <form className="grid gap-4" onSubmit={async (e) => {
      e.preventDefault();
      if (!f.subject_id) return toast.error("Scegli una materia");
      if (!isValidGrade(parseNum(f.value))) return toast.error("Il voto deve essere tra 1 e 10");
      if (!(parseNum(f.weight) > 0)) return toast.error("Il peso deve essere maggiore di 0");
      setBusy(true);
      try { await onSubmit(f); } finally { setBusy(false); }
      return;
    }}>
      <Field label="Materia">
        <Select value={f.subject_id} onValueChange={set("subject_id")}><SelectTrigger aria-label="Materia"><SelectValue placeholder="Scegli la materia" /></SelectTrigger>
          <SelectContent>{data?.subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select>
      </Field>
      <div className="flex items-end gap-3">
        <Field label="Voto (da 1 a 10, decimali ammessi)" className="flex-1">
          <Input aria-label="Voto" inputMode="decimal" placeholder="es. 6,25" className="h-14 font-display text-2xl font-semibold md:h-14 md:text-2xl" value={f.value} onChange={(e) => set("value")(e.target.value)} />
        </Field>
        <GradeBadge size="lg" v={isValidGrade(val) ? val : null} />
      </div>
      <Field label="Tipologia"><Chips options={KINDS} value={f.kind as (typeof KINDS)[number]["v"]} onChange={set("kind")} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Data"><Input aria-label="Data" type="date" value={f.date} onChange={(e) => set("date")(e.target.value)} /></Field>
        <Field label="Peso"><Input aria-label="Peso" inputMode="decimal" value={f.weight} onChange={(e) => set("weight")(e.target.value)} /></Field>
      </div>
      <Field label="Note (facoltative)"><Textarea aria-label="Note" rows={2} value={f.notes} onChange={(e) => set("notes")(e.target.value)} /></Field>
      <Button size="lg" disabled={busy}>{busy ? "Salvataggio…" : label}</Button>
    </form>
  );
}

function Voti() {
  const { data, refresh } = useSchool();
  const [add, setAdd] = useState(false);
  const [edit, setEdit] = useState<GradeRow | null>(null);
  const [del, setDel] = useState<GradeRow | null>(null);
  const [q, setQ] = useState("");
  const [sub, setSub] = useState("all");
  const [kind, setKind] = useState<(typeof KIND_FILTER)[number]["v"]>("all");
  const [period, setPeriod] = useState("all");
  const [sort, setSort] = useState("new");
  const list = useMemo(() => {
    if (!data) return [];
    const today = todayISO(), q1 = data.settings.q1_end, needle = q.trim().toLowerCase();
    const from = period === "30" ? addDays(today, -30) : period === "7" ? addDays(today, -7) : null;
    const rows = data.grades.filter((g) =>
      (sub === "all" || g.subject_id === sub) && (kind === "all" || g.kind === kind) &&
      (period === "all" || (period === "q1" && termOf(g.date, q1) === 1) || (period === "q2" && termOf(g.date, q1) === 2) || (from != null && g.date >= from)) &&
      (!needle || `${subjectName(data.subjects, g.subject_id)} ${g.notes ?? ""} ${KIND_LABEL[g.kind]} ${String(g.value).replace(".", ",")}`.toLowerCase().includes(needle)));
    const name = (g: GradeRow) => subjectName(data.subjects, g.subject_id);
    return rows.sort((a, b) => sort === "old" ? a.date.localeCompare(b.date) : sort === "high" ? Number(b.value) - Number(a.value) : sort === "low" ? Number(a.value) - Number(b.value) : sort === "sub" ? name(a).localeCompare(name(b)) || b.date.localeCompare(a.date) : b.date.localeCompare(a.date));
  }, [data, q, sub, kind, period, sort]);
  if (!data) return null;
  const toRow = (f: Form) => ({ subject_id: f.subject_id, value: parseNum(f.value), date: f.date, kind: f.kind, weight: parseNum(f.weight), notes: f.notes || null });
  const filtered = sub !== "all" || kind !== "all" || period !== "all" || q.trim() !== "";
  const mean = weightedMean(list.map((g) => ({ value: Number(g.value), weight: Number(g.weight) })));
  const canAdd = data.subjects.length > 0;
  return (
    <>
      <PageHeader title="Voti" desc="Scala da 1 a 10 con decimali (es. 4,5 · 6,25 · 7,5). Medie e piano si aggiornano subito."
        actions={<Button className="hidden lg:inline-flex" disabled={!canAdd} onClick={() => setAdd(true)}><Plus className="h-4 w-4" />Aggiungi voto</Button>} />

      <Panel className="p-3 sm:p-4">
        <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Cerca nei voti" placeholder="Cerca per materia, nota o voto…" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Chips className="mt-2" options={KIND_FILTER} value={kind} onChange={setKind} />
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          <Select value={sub} onValueChange={setSub}><SelectTrigger aria-label="Filtra per materia"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">Tutte le materie</SelectItem>{data.subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select>
          <Select value={period} onValueChange={setPeriod}><SelectTrigger aria-label="Filtra per periodo"><SelectValue /></SelectTrigger>
            <SelectContent>{PERIODS.map((p) => <SelectItem key={p.v} value={p.v}>{p.l}</SelectItem>)}</SelectContent></Select>
          <Select value={sort} onValueChange={setSort}><SelectTrigger aria-label="Ordina"><SelectValue /></SelectTrigger>
            <SelectContent>{SORTS.map((p) => <SelectItem key={p.v} value={p.v}>{p.l}</SelectItem>)}</SelectContent></Select>
        </div>
      </Panel>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-muted-foreground">
        <span><b className="tabular text-foreground">{list.length}</b> {list.length === 1 ? "voto" : "voti"}{filtered && " trovati"}{mean != null && <> · media ponderata di questi voti <b className="tabular text-foreground">{fmt(mean)}</b></>}</span>
        {filtered && <button type="button" className="min-h-9 cursor-pointer font-semibold text-primary" onClick={() => { setQ(""); setSub("all"); setKind("all"); setPeriod("all"); }}>Azzera filtri</button>}
      </div>

      {list.length ? (
        <ul className="mt-2 grid gap-3 md:grid-cols-2">
          {list.map((g) => (
            <li key={g.id} className="flex min-w-0 items-start gap-3 rounded-3xl border border-border/70 bg-card p-3 shadow-soft animate-rise sm:p-4">
              <GradeBadge size="lg" v={Number(g.value)} />
              <div className="min-w-0 flex-1">
                <div className="break-words text-sm font-semibold leading-snug">{subjectName(data.subjects, g.subject_id)}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">{fmtDate(g.date, true)}</div>
                <div className="mt-2 flex flex-wrap gap-1.5"><Pill>{KIND_LABEL[g.kind]}</Pill><Pill>Peso {fmt(Number(g.weight))}</Pill><Pill className="bg-muted text-muted-foreground">{termOf(g.date, data.settings.q1_end)}° quadr.</Pill></div>
                {g.notes && <p className="mt-2 break-words text-xs text-muted-foreground">{g.notes}</p>}
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                <Button size="icon" variant="ghost" aria-label="Modifica voto" onClick={() => setEdit(g)}><Pencil className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" aria-label="Elimina voto" className="text-destructive-ink" onClick={() => setDel(g)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </li>
          ))}
        </ul>
      ) : <div className="mt-2"><Empty icon={ListChecks}>{!canAdd ? "Aggiungi prima le materie dalla pagina Materie." : filtered ? "Nessun voto corrisponde ai filtri." : "Nessun voto registrato. Tocca “Aggiungi voto” per iniziare."}</Empty></div>}

      {canAdd && <Button onClick={() => setAdd(true)} aria-label="Aggiungi voto" className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-4 z-20 h-14 rounded-full px-5 shadow-lift lg:hidden print:hidden"><Plus className="h-5 w-5" />Aggiungi voto</Button>}

      <Dialog open={add} onOpenChange={setAdd}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl sm:max-w-md"><DialogHeader><DialogTitle>Nuovo voto</DialogTitle><DialogDescription>Il voto viene salvato nel tuo registro personale.</DialogDescription></DialogHeader>
          <GradeForm label="Salva voto" init={{ subject_id: sub !== "all" ? sub : "", value: "", date: todayISO(), kind: "scritto", weight: "1", notes: "" }}
            onSubmit={async (f) => { const ok = await run(() => supabase.from("grades").insert({ ...toRow(f), user_id: data.user_id }), "Voto salvato", refresh); if (ok) setAdd(false); return ok; }} />
        </DialogContent>
      </Dialog>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl sm:max-w-md"><DialogHeader><DialogTitle>Modifica voto</DialogTitle><DialogDescription>Aggiorna i dati del voto.</DialogDescription></DialogHeader>
          {edit && <GradeForm label="Salva modifiche" init={{ subject_id: edit.subject_id, value: String(edit.value).replace(".", ","), date: edit.date, kind: edit.kind, weight: String(edit.weight).replace(".", ","), notes: edit.notes ?? "" }}
            onSubmit={async (f) => { const ok = await run(() => supabase.from("grades").update(toRow(f)).eq("id", edit.id), "Voto aggiornato", refresh); if (ok) setEdit(null); return ok; }} />}
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!del} onOpenChange={(o) => !o && setDel(null)}>
        <AlertDialogContent className="rounded-3xl"><AlertDialogHeader><AlertDialogTitle>Eliminare questo voto?</AlertDialogTitle>
          <AlertDialogDescription>{del && <>{fmt(Number(del.value))} in {subjectName(data.subjects, del.subject_id)} del {fmtDate(del.date, true)}. L'operazione non si può annullare.</>}</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Annulla</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (del) void run(() => supabase.from("grades").delete().eq("id", del.id), "Voto eliminato", refresh); setDel(null); }}>Elimina</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
