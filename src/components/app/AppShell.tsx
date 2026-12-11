import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Bell, BookOpen, Calculator, CalendarDays, ChartLine, FileText, FlaskConical, GraduationCap, LayoutDashboard, ListChecks, LogOut, Menu, Moon, MessageCircle, Settings, ShieldAlert, Sigma, Sun, UserX, Target } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool, todayISO, addDays, subjectName } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { fmt } from "@/lib/calc";

const NAV = [
  { to: "/dashboard", l: "Dashboard", i: LayoutDashboard }, { to: "/voti", l: "Voti", i: ListChecks }, { to: "/materie", l: "Materie", i: BookOpen },
  { to: "/medie", l: "Medie", i: Sigma }, { to: "/recupero", l: "Recupero", i: Target }, { to: "/simulatore", l: "Simulatore", i: FlaskConical },
  { to: "/assenze", l: "Assenze", i: UserX }, { to: "/rischio", l: "Rischio promozione", i: ShieldAlert }, { to: "/piano", l: "Piano di studio", i: Calculator },
  { to: "/calendario", l: "Calendario", i: CalendarDays }, { to: "/statistiche", l: "Statistiche", i: ChartLine }, { to: "/pagella", l: "Pagella", i: FileText },
  { to: "/assistente", l: "Assistente AI", i: MessageCircle }, { to: "/impostazioni", l: "Impostazioni", i: Settings },
] as const;

function Nav({ onNav }: { onNav?: () => void }) {
  return (
    <nav className="flex flex-col gap-0.5">
      {NAV.map(({ to, l, i: I }) => (
        <Link key={to} to={to} onClick={onNav} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          activeProps={{ className: "bg-sidebar-accent text-sidebar-primary font-semibold" }}>
          <I className="h-4 w-4" />{l}
        </Link>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const nav = useNavigate();
  const { data, derived, isLoading, error } = useSchool();
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const toggle = () => { const d = !dark; setDark(d); document.documentElement.classList.toggle("dark", d); localStorage.setItem("theme", d ? "dark" : "light"); };

  const reminders = useMemo(() => {
    if (!data || !derived) return [];
    const lim = addDays(todayISO(), 3);
    const r: { id: string; text: string }[] = derived.upcoming.filter((e) => e.date <= lim)
      .map((e) => ({ id: "e" + e.id, text: `${e.date === todayISO() ? "Oggi" : e.date}: ${e.title} (${subjectName(data.subjects, e.subject_id)})` }));
    for (const s of derived.stats) if (s.status === "insuff" || s.status === "grave") r.push({ id: "s" + s.subject.id, text: `${s.subject.name} è insufficiente (${fmt(s.weighted)})` });
    if (derived.abs.level === "orange" || derived.abs.level === "red") r.push({ id: "abs", text: `Assenze: consumato ${fmt(derived.abs.consumedPct, 0)}% del limite` });
    return r;
  }, [data, derived]);

  useEffect(() => {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    for (const r of reminders.filter((x) => x.id.startsWith("e"))) {
      const k = "notified:" + r.id + todayISO();
      if (sessionStorage.getItem(k)) continue;
      sessionStorage.setItem(k, "1");
      new Notification("MySchool Premium", { body: r.text });
    }
  }, [reminders]);

  const side = (
    <div className="flex h-full flex-col gap-6 bg-sidebar p-4">
      <div className="flex items-center gap-2 px-2 font-display text-lg text-sidebar-foreground"><GraduationCap className="h-5 w-5 text-sidebar-primary" />MySchool <span className="text-sidebar-primary">Premium</span></div>
      <div className="flex-1 overflow-y-auto"><Nav onNav={() => setOpen(false)} /></div>
      {data && <div className="px-2 text-xs text-sidebar-foreground/60">{data.settings.school}<br />{data.settings.class_name} · {data.settings.school_year}</div>}
    </div>
  );
  return (
    <div className="flex min-h-screen">
      <aside className="print:hidden sticky top-0 hidden h-screen w-64 shrink-0 lg:block">{side}</aside>
      <Sheet open={open} onOpenChange={setOpen}><SheetContent side="left" className="w-64 border-none p-0"><SheetTitle className="sr-only">Menu</SheetTitle>{side}</SheetContent></Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="print:hidden sticky top-0 z-20 flex items-center gap-2 border-b bg-background/85 px-4 py-2 backdrop-blur">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Apri menu"><Menu className="h-5 w-5" /></Button>
          <div className="flex-1" />
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Notifiche" className="relative"><Bell className="h-5 w-5" />
                {reminders.length > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] text-destructive-foreground">{reminders.length}</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80">
              <div className="mb-2 text-sm font-semibold">Promemoria</div>
              {reminders.length ? <ul className="space-y-1.5 text-sm">{reminders.map((r) => <li key={r.id} className="rounded-md bg-muted px-2 py-1.5">{r.text}</li>)}</ul> : <p className="text-sm text-muted-foreground">Nessun promemoria.</p>}
              {typeof Notification !== "undefined" && Notification.permission !== "granted" && (
                <Button size="sm" variant="outline" className="mt-3 w-full" onClick={() => Notification.requestPermission()}>Attiva notifiche del browser</Button>
              )}
            </PopoverContent>
          </Popover>
          <Button variant="ghost" size="icon" onClick={toggle} aria-label="Cambia tema">{dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</Button>
          <Button variant="ghost" size="icon" aria-label="Esci" onClick={async () => { await supabase.auth.signOut(); nav({ to: "/auth" }); }}><LogOut className="h-5 w-5" /></Button>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-8">
          {isLoading ? <div className="text-muted-foreground">Caricamento dei tuoi dati…</div>
            : error ? <div className="text-destructive">Errore nel caricamento: {error.message}</div> : children}
        </main>
      </div>
    </div>
  );
}
