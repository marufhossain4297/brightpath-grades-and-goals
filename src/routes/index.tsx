import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ArrowRight, Calculator, CalendarCheck, ScanSearch } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { LogoMark } from "@/components/app/brand";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "MySchool Premium — la tua situazione scolastica, chiara" },
    { name: "description", content: "Voti 1–10, medie ponderate, recupero insufficienze, assenze e analisi AI con fonti ufficiali." },
    { property: "og:title", content: "MySchool Premium" },
    { property: "og:description", content: "Voti, medie, recupero, assenze e analisi AI con fonti ufficiali." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

function Index() {
  const nav = useNavigate();
  useEffect(() => { supabase.auth.getSession().then(({ data }) => { if (data.session) nav({ to: "/dashboard" }); }); }, [nav]);
  const f = [
    { i: Calculator, t: "Quanto devo prendere", d: "Il voto esatto per tornare al 6, al 7 o all'8, anche con pesi e decimali." },
    { i: CalendarCheck, t: "Assenze sotto controllo", d: "Monte ore, limite del 25%, ore e giorni rimanenti con avvisi a colori." },
    { i: ScanSearch, t: "Analisi con fonti ufficiali", d: "Rapporto AI sui tuoi dati e ricerca reale su MIM, Normattiva e sito della scuola." },
  ];
  return (
    <div className="relative min-h-dvh overflow-hidden bg-hero text-on-brand">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-sky/25 blur-3xl" />
      <div className="relative mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5 text-base font-extrabold tracking-tight"><LogoMark className="h-9 w-9" /><span className="truncate">MySchool Premium</span></div>
          <Link to="/auth" className="press inline-flex min-h-10 shrink-0 items-center rounded-xl bg-on-brand/12 px-4 text-sm font-semibold">Accedi</Link>
        </div>
        <div className="mt-14 max-w-2xl animate-rise sm:mt-20">
          <p className="inline-flex rounded-full bg-on-brand/12 px-3 py-1.5 text-xs font-semibold">Istituto Italo Calvino · 1GII · 2026/2027</p>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-6xl">Sai sempre dove sei. E quanto ti manca.</h1>
          <p className="mt-4 text-base opacity-80 sm:text-lg">Registra voti e assenze: medie, recuperi e rischi si calcolano da soli.</p>
          <Link to="/auth" className="press mt-7 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-on-brand px-6 text-sm font-extrabold text-brand shadow-lg sm:w-auto">Inizia ora<ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="mt-12 grid gap-3 sm:mt-16 md:grid-cols-3">
          {f.map(({ i: I, t, d }) => (
            <div key={t} className="rounded-2xl border border-on-brand/12 bg-on-brand/8 p-5 backdrop-blur-sm">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-on-brand/15"><I className="h-5 w-5" /></span>
              <h2 className="mt-3 text-base font-bold">{t}</h2><p className="mt-1 text-sm opacity-75">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
