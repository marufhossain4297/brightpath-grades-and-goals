import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Bell, BookOpen, CalendarDays, ChartLine, ChevronRight, ClipboardList, FileText, FlaskConical, House, LayoutGrid, ListChecks, LogOut, MessagesSquare, Moon, Settings, ShieldAlert, Sigma, Sun, Target, UserX } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool, todayISO, addDays, subjectName } from "@/lib/data";
import { useTheme } from "@/lib/theme";
import { useUser } from "@/lib/user";
import { fmt } from "@/lib/calc";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { LogoMark, Wordmark } from "./brand";
import { fmtDate } from "./ui";

const TABS = [
  { to: "/dashboard", l: "Home", i: House }, { to: "/voti", l: "Voti", i: ListChecks },
  { to: "/medie", l: "Medie", i: Sigma }, { to: "/calendario", l: "Calendario", i: CalendarDays },
] as const;
const MORE = [
  { to: "/materie", l: "Materie", d: "Medie e obiettivi per materia", i: BookOpen },
  { to: "/recupero", l: "Recupero", d: "Voti necessari per recuperare", i: Target },
  { to: "/simulatore", l: "Simulatore", d: "Prova voti senza salvarli", i: FlaskConical },
  { to: "/assenze", l: "Assenze", d: "Ore, limite e frequenza", i: UserX },
  { to: "/rischio", l: "Rischio promozione", d: "Analisi orientativa", i: ShieldAlert },
  { to: "/piano", l: "Piano di studio", d: "La tua settimana", i: ClipboardList },
  { to: "/statistiche", l: "Statistiche", d: "Grafici e progressi", i: ChartLine },
  { to: "/pagella", l: "Pagella", d: "Simulazione in PDF", i: FileText },
  { to: "/assistente", l: "Assistente AI", d: "Chiedi sui tuoi dati", i: MessagesSquare },
  { to: "/impostazioni", l: "Impostazioni", d: "Scuola, tema e backup", i: Settings },
] as const;
const SIDE = [{ t: "Principale", items: TABS }, { t: "Strumenti", items: MORE.slice(0, 8) }, { t: "Supporto", items: MORE.slice(8) }];

const tabCls = "group relative flex h-16 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-semibold text-muted-foreground transition-colors data-[status=active]:text-primary";
function TabInner({ icon: I, label }: { icon: typeof House; label: string }) {
  return (
    <>
      <span aria-hidden="true" className="absolute top-0 h-[3px] w-9 origin-center scale-x-0 rounded-b-full bg-primary opacity-0 transition-all duration-300 group-data-[status=active]:scale-x-100 group-data-[status=active]:opacity-100" />
      <span className="grid h-8 w-12 place-items-center rounded-full transition-all duration-300 group-active:scale-90 group-data-[status=active]:bg-primary/12"><I className="h-5 w-5" /></span>
      <span className="max-w-full truncate px-0.5">{label}</span>
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const nav = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { data, derived, isLoading, error } = useSchool();
  const { dark, toggle } = useTheme();
  const { name, initials } = useUser();
  const [open, setOpen] = useState(false);
  const moreActive = open || MORE.some((m) => path.startsWith(m.to)) || path.startsWith("/profilo");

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
      {/* Desktop: compact sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-4 bg-sidebar p-3 text-sidebar-foreground lg:flex print:hidden">
        <Link to="/dashboard" className="flex items-center gap-2.5 px-2 pt-2"><LogoMark className="h-8 w-8" /><Wordmark className="text-[15px]" /></Link>
        <nav className="no-scrollbar flex-1 space-y-4 overflow-y-auto pt-1" aria-label="Navigazione principale">
          {SIDE.map((g) => (
            <div key={g.t}>
              <div className="mb-1 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-sidebar-foreground/40">{g.t}</div>
              <div className="flex flex-col gap-0.5">
                {g.items.map(({ to, l, i: I }) => (
                  <Link key={to} to={to} className="flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-primary data-[status=active]:font-semibold data-[status=active]:text-sidebar-primary-foreground">
                    <I className="h-[17px] w-[17px] shrink-0" />{to === "/dashboard" ? "Dashboard" : l}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="flex items-center gap-1 rounded-2xl bg-sidebar-accent p-1.5">
          <Link to="/profilo" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-1">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sidebar-primary text-[11px] font-bold text-sidebar-primary-foreground">{initials || "?"}</span>
            <span className="min-w-0"><span className="block truncate text-[13px] font-semibold">{name || "Profilo"}</span>{data && <span className="block truncate text-[11px] text-sidebar-foreground/55">{data.settings.class_name} · {data.settings.school_year}</span>}</span>
          </Link>
          <button onClick={logout} aria-label="Esci" className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-xl text-sidebar-foreground/70 transition-colors hover:bg-sidebar hover:text-sidebar-foreground"><LogOut className="h-4 w-4" /></button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-border bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl print:hidden">
          <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-1 px-4 sm:px-6 lg:px-8">
            <Link to="/dashboard" className="flex min-w-0 items-center gap-2 lg:hidden"><LogoMark className="h-8 w-8" /><Wordmark className="text-[15px]" /></Link>
            {data && <div className="hidden min-w-0 truncate text-sm text-muted-foreground lg:block"><span className="font-semibold text-foreground">{data.settings.school}</span> · Classe {data.settings.class_name} · a.s. {data.settings.school_year}</div>}
            <div className="flex-1" />
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Notifiche" className="relative rounded-full"><Bell className="h-5 w-5" />
                  {reminders.length > 0 && <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">{reminders.length}</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-[min(21rem,calc(100vw-2rem))] rounded-2xl">
                <div className="mb-2 text-sm font-bold">Promemoria</div>
                {reminders.length ? <ul className="max-h-[50dvh] space-y-1.5 overflow-y-auto text-sm">{reminders.map((r) => <li key={r.id} className="rounded-xl bg-muted px-3 py-2">{r.text}</li>)}</ul> : <p className="text-sm text-muted-foreground">Nessun promemoria.</p>}
                {typeof Notification !== "undefined" && Notification.permission !== "granted" && (
                  <Button size="sm" variant="outline" className="mt-3 w-full" onClick={() => Notification.requestPermission()}>Attiva notifiche del browser</Button>
                )}
              </PopoverContent>
            </Popover>
            <Button variant="ghost" size="icon" className="rounded-full" onClick={toggle} aria-label={dark ? "Passa al tema chiaro" : "Passa al tema scuro"}>{dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</Button>
            <Link to="/profilo" aria-label="Profilo" className="press ml-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground ring-2 ring-background data-[status=active]:ring-primary/40">{initials || "?"}</Link>
          </div>
        </header>

        <main key={path} className="mx-auto w-full max-w-7xl flex-1 px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-4 animate-rise sm:px-6 lg:px-8 lg:pb-10 lg:pt-7 print:p-0">
          {isLoading ? <div className="space-y-4" aria-label="Caricamento dei tuoi dati"><Skeleton className="h-8 w-44 rounded-xl" /><Skeleton className="h-44 w-full rounded-2xl" /><div className="grid grid-cols-2 gap-3 md:grid-cols-3"><Skeleton className="h-24 rounded-2xl" /><Skeleton className="h-24 rounded-2xl" /><Skeleton className="hidden h-24 rounded-2xl md:block" /></div><Skeleton className="h-56 w-full rounded-2xl" /></div>
            : error ? <div className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive-ink">Errore nel caricamento: {error.message}</div> : children}
        </main>
      </div>

      {/* Mobile: bottom navigation */}
      <nav aria-label="Navigazione principale" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden print:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {TABS.map((t) => <Link key={t.to} to={t.to} className={tabCls}><TabInner icon={t.i} label={t.l} /></Link>)}
          <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} data-status={moreActive ? "active" : "idle"} className={tabCls}><TabInner icon={LayoutGrid} label="Altro" /></button>
        </div>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[88dvh] overflow-y-auto rounded-t-3xl border-none px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />
          <SheetTitle className="text-lg font-bold tracking-tight">Altro</SheetTitle>
          <SheetDescription className="text-xs">Tutti gli strumenti di MySchool Premium</SheetDescription>
          <div className="mt-4 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
            {MORE.map(({ to, l, d, i: I }) => (
              <Link key={to} to={to} onClick={() => setOpen(false)} className="press group flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-card p-3 transition-colors data-[status=active]:border-primary/50 data-[status=active]:bg-primary/8">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary group-data-[status=active]:bg-primary group-data-[status=active]:text-primary-foreground"><I className="h-[18px] w-[18px]" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{l}</span><span className="block truncate text-xs text-muted-foreground">{d}</span></span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
