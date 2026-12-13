import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Bell, ChartLine, ChevronRight, FileText, LogOut, MessagesSquare, Settings } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/data";
import { useTheme } from "@/lib/theme";
import { useUser, userKey } from "@/lib/user";
import { fmt } from "@/lib/calc";
import { PageHeader, Panel, Chips, Field } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/profilo")({
  head: () => ({ meta: [{ title: "Profilo — MySchool Premium" }, { name: "description", content: "Il tuo account, la tua scuola e le preferenze dell'app." }] }),
  component: Profilo,
});
const LINKS = [
  { to: "/impostazioni", l: "Impostazioni e backup", i: Settings }, { to: "/pagella", l: "Pagella simulata", i: FileText },
  { to: "/statistiche", l: "Statistiche", i: ChartLine }, { to: "/assistente", l: "Assistente AI", i: MessagesSquare },
] as const;

function Profilo() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const { data, derived: d } = useSchool();
  const { email, fullName, name, initials } = useUser();
  const { dark, set } = useTheme();
  const [n, setN] = useState("");
  const [perm, setPerm] = useState<string>("default");
  useEffect(() => setN(fullName), [fullName]);
  useEffect(() => { if (typeof Notification !== "undefined") setPerm(Notification.permission); else setPerm("unsupported"); }, []);
  if (!data || !d) return null;
  const s = data.settings;
  return (
    <>
      <PageHeader title="Profilo" />
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <section className="rounded-3xl bg-hero p-5 text-on-brand shadow-lift animate-rise sm:p-6 lg:col-span-2">
          <div className="flex items-center gap-4">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-on-brand/15 font-display text-xl font-semibold ring-2 ring-gold/70">{initials || "?"}</span>
            <div className="min-w-0"><div className="truncate font-display text-xl font-semibold">{name}</div><div className="truncate text-sm opacity-75">{email}</div></div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2 text-center">
            {[["Media", fmt(d.general)], ["Materie", String(d.subjects.length)], ["Voti", String(d.grades.length)]].map(([l, v]) => (
              <div key={l} className="rounded-2xl bg-on-brand/10 px-2 py-3"><div className="tabular font-display text-xl font-semibold">{v}</div><div className="text-xs opacity-75">{l}</div></div>
            ))}
          </div>
        </section>
        <Panel title="Il tuo nome" desc="Usato per il saluto nella Home.">
          <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={async (e) => {
            e.preventDefault();
            const { error } = await supabase.auth.updateUser({ data: { full_name: n.trim() } });
            if (error) { toast.error(error.message); return; }
            toast.success("Nome salvato"); await qc.invalidateQueries({ queryKey: userKey });
          }}>
            <Field label="Nome" className="flex-1"><Input value={n} onChange={(e) => setN(e.target.value)} placeholder="Come ti chiami?" maxLength={60} /></Field>
            <Button type="submit">Salva</Button>
          </form>
        </Panel>
        <Panel title="Aspetto">
          <Chips options={[{ v: "light", l: "Tema chiaro" }, { v: "dark", l: "Tema scuro" }] as const} value={dark ? "dark" : "light"} onChange={(v) => set(v === "dark")} />
          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-secondary/60 p-3">
            <div className="flex min-w-0 items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-card text-primary"><Bell className="h-4 w-4" /></span>
              <div className="min-w-0 text-sm"><div className="font-medium">Notifiche</div><div className="text-xs text-muted-foreground">{perm === "granted" ? "Attive su questo dispositivo" : perm === "denied" ? "Bloccate dal browser" : perm === "unsupported" ? "Non supportate su questo dispositivo" : "Promemoria per verifiche imminenti"}</div></div></div>
            {perm === "default" && <Button size="sm" variant="outline" onClick={async () => setPerm(await Notification.requestPermission())}>Attiva</Button>}
          </div>
        </Panel>
        <Panel title="La mia scuola" right={<Button asChild size="sm" variant="ghost"><Link to="/impostazioni">Modifica</Link></Button>}>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {[["Istituto", s.school], ["Sede", s.location], ["Classe", s.class_name], ["Anno scolastico", s.school_year]].map(([l, v]) => (
              <div key={l} className="min-w-0 rounded-2xl bg-secondary/60 p-3"><dt className="text-xs text-muted-foreground">{l}</dt><dd className="mt-0.5 break-words font-semibold">{v}</dd></div>
            ))}
          </dl>
        </Panel>
        <Panel title="Altro">
          <ul className="-my-1 divide-y">
            {LINKS.map(({ to, l, i: I }) => (
              <li key={to}><Link to={to} className="flex min-h-12 items-center gap-3 py-2 text-sm font-medium transition-colors hover:text-primary">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground"><I className="h-4 w-4" /></span><span className="flex-1">{l}</span><ChevronRight className="h-4 w-4 text-muted-foreground" />
              </Link></li>
            ))}
          </ul>
          <Button variant="outline" className="mt-4 w-full text-destructive-ink" onClick={async () => { await supabase.auth.signOut(); nav({ to: "/auth" }); }}><LogOut className="h-4 w-4" />Esci dall'account</Button>
        </Panel>
      </div>
    </>
  );
}
