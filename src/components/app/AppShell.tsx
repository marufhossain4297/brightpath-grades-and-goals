import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Bell, BookOpen, CalendarDays, ChartLine, ClipboardList, FileText, FlaskConical, House, LayoutDashboard, LayoutGrid, ListChecks, LogOut, MessagesSquare, Moon, Settings, ShieldAlert, Sigma, Sun, Target, UserRound, UserX } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool, todayISO, addDays, subjectName } from "@/lib/data";
import { useTheme } from "@/lib/theme";
import { useUser } from "@/lib/user";
import { fmt } from "@/lib/calc";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { LogoMark, Wordmark } from "./brand";
import { fmtDate } from "./ui";

const GROUPS = [
  { t: "Registro", items: [{ to: "/dashboard", l: "Dashboard", i: LayoutDashboard }, { to: "/voti", l: "Voti", i: ListChecks }, { to: "/materie", l: "Materie", i: BookOpen }, { to: "/medie", l: "Medie", i: Sigma }] },
  { t: "Recupero e frequenza", items: [{ to: "/recupero", l: "Recupero", i: Target }, { to: "/simulatore", l: "Simulatore", i: FlaskConical }, { to: "/assenze", l: "Assenze", i: UserX }, { to: "/rischio", l: "Rischio promozione", i: ShieldAlert }] },
  { t: "Organizzazione", items: [{ to: "/piano", l: "Piano di studio", i: ClipboardList }, { to: "/calendario", l: "Calendario", i: CalendarDays }, { to: "/statistiche", l: "Statistiche", i: ChartLine }, { to: "/pagella", l: "Pagella", i: FileText }] },
  { t: "Assistenza", items: [{ to: "/assistente", l: "Assistente AI", i: MessagesSquare }, { to: "/impostazioni", l: "Impostazioni", i: Settings }] },
] as const;
const TABS = [
  { to: "/dashboard", l: "Home", i: House }, { to: "/voti", l: "Voti", i: ListChecks },
  { to: "/calendario", l: "Agenda", i: CalendarDays }, { to: "/profilo", l: "Profilo", i: UserRound },
] as const;

function Tab({ t }: { t: (typeof TABS)[number] }) {
  const I = t.i;
  return (
    <Link to={t.to} className="group flex h-16 min-w-0 flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors data-[status=active]:text-primary">
      <span className="grid h-8 w-14 place-items-center rounded-full transition-all duration-300 group-data-[status=active]:bg-primary/12 group-active:scale-90"><I className="h-5 w-5 transition-transform duration-300 group-data-[status=active]:scale-110" /></span>
      {t.l}
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const nav = useNavigate();
  const { data, derived, isLoading, error } = useSchool();
  const { dark, toggle } = useTheme();
  const { name, initials } = useUser();
  const [open, setOpen] = useState(false);

  const reminders = useMemo(() => {
    if (!data || !derived) return [];
    const lim = addDays(todayISO(), 3);
    const r: { id: string; text: string }[] = derived.upcoming.filter((e) => e.date <= lim)
      .map((e) => ({ id: "e" + e.id, text: `${e.date === todayISO() ? "Oggi" : fmtDate(e.date)}: ${e.title} (${subjectName(data.subjects, e.subject_id)})` }));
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

  const logout = async () => { await supabase.auth.signOut(); nav({ to: "/auth" }); };

  return (
    <div className="flex min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-[17rem] shrink-0 flex-col gap-5 bg-sidebar p-4 text-sidebar-foreground lg:flex print:hidden">
        <Link to="/dashboard" className="flex items-center gap-3 px-2 pt-1"><LogoMark /><Wordmark /></Link>
        <nav className="no-scrollbar flex-1 space-y-5 overflow-y-auto" aria-label="Navigazione principale">
          {GROUPS.map((g) => (
            <div key={g.t}>
              <div className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/45">{g.t}</div>
              <div className="flex flex-col gap-0.5">
                {g.items.map(({ to, l, i: I }) => (
                  <Link key={to} to={to} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-primary data-[status=active]:font-semibold data-[status=active]:text-sidebar-primary-foreground data-[status=active]:shadow-lift">
                    <I className="h-[18px] w-[18px] shrink-0" />{l}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="flex items-center gap-2 rounded-2xl bg-sidebar-accent p-2">
          <Link to="/profilo" className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground">{initials || "?"}</span>
            <span className="min-w-0"><span className="block truncate text-sm font-semibold">{name || "Profilo"}</span>{data && <span className="block truncate text-xs text-sidebar-foreground/60">{data.settings.class_name} · {data.settings.school_year}</span>}</span>
          </Link>
          <button onClick={logout} aria-label="Esci" className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-xl text-sidebar-foreground/70 transition-colors hover:bg-sidebar hover:text-sidebar-foreground"><LogOut className="h-4 w-4" /></button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl print:hidden">
          <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4 sm:px-6 lg:px-8">
            <Link to="/dashboard" className="flex min-w-0 items-center gap-2.5 lg:hidden"><LogoMark className="h-8 w-8" /><Wordmark className="truncate" /></Link>
            {data && <div className="hidden min-w-0 truncate text-sm text-muted-foreground lg:block"><span className="font-semibold text-foreground">{data.settings.school}</span> · Classe {data.settings.class_name} · {data.settings.school_year}</div>}
            <div className="flex-1" />
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Notifiche" className="relative rounded-full"><Bell className="h-5 w-5" />
                  {reminders.length > 0 && <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">{reminders.length}</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-[min(21rem,calc(100vw-2rem))] rounded-2xl">
                <div className="mb-2 text-sm font-semibold">Promemoria</div>
                {reminders.length ? <ul className="max-h-[50dvh] space-y-1.5 overflow-y-auto text-sm">{reminders.map((r) => <li key={r.id} className="rounded-xl bg-muted px-3 py-2">{r.text}</li>)}</ul> : <p className="text-sm text-muted-foreground">Nessun promemoria.</p>}
                {typeof Notification !== "undefined" && Notification.permission !== "granted" && (
                  <Button size="sm" variant="outline" className="mt-3 w-full" onClick={() => Notification.requestPermission()}>Attiva notifiche del browser</Button>
                )}
              </PopoverContent>
            </Popover>
            <Button variant="ghost" size="icon" className="rounded-full" onClick={toggle} aria-label={dark ? "Passa al tema chiaro" : "Passa al tema scuro"}>{dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8 print:p-0">
          {isLoading ? <div className="space-y-4" aria-label="Caricamento dei tuoi dati"><Skeleton className="h-9 w-48 rounded-xl" /><Skeleton className="h-44 w-full rounded-3xl" /><div className="grid grid-cols-2 gap-4"><Skeleton className="h-24 rounded-3xl" /><Skeleton className="h-24 rounded-3xl" /></div></div>
            : error ? <div className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive-ink">Errore nel caricamento: {error.message}</div> : children}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav aria-label="Navigazione principale" className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-card/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_oklch(0.26_0.045_260/0.25)] backdrop-blur-xl lg:hidden print:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-1">
          <Tab t={TABS[0]} /><Tab t={TABS[1]} />
          <button type="button" onClick={() => setOpen(true)} aria-label="Apri il menu completo" aria-expanded={open} className="group flex h-16 cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground">
            <span className="grid h-10 w-10 -translate-y-1 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lift transition-transform duration-200 group-active:scale-90"><LayoutGrid className="h-5 w-5" /></span>
            <span className="-mt-1.5">Menu</span>
          </button>
          <Tab t={TABS[2]} /><Tab t={TABS[3]} />
        </div>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[88dvh] overflow-y-auto rounded-t-3xl border-none px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-5">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-muted" />
          <SheetTitle className="font-display text-lg">Tutte le sezioni</SheetTitle>
          <SheetDescription className="sr-only">Menu completo di MySchool Premium</SheetDescription>
          <div className="mt-4 space-y-5">
            {GROUPS.map((g) => (
              <div key={g.t}>
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{g.t}</div>
                <div className="grid grid-cols-2 gap-2 min-[400px]:grid-cols-4">
                  {g.items.map(({ to, l, i: I }) => (
                    <Link key={to} to={to} onClick={() => setOpen(false)} className={cn("flex min-h-[4.5rem] items-center gap-3 rounded-2xl border border-transparent bg-secondary/70 p-3 text-sm font-medium transition-colors active:scale-[0.98] min-[400px]:flex-col min-[400px]:justify-center min-[400px]:gap-2 min-[400px]:px-1 min-[400px]:text-center min-[400px]:text-xs", "data-[status=active]:border-primary/40 data-[status=active]:bg-primary/10 data-[status=active]:text-primary")}>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-card text-primary shadow-soft"><I className="h-[18px] w-[18px]" /></span>
                      <span className="leading-tight">{l}</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
