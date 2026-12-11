import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { GraduationCap, Calculator, CalendarCheck, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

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
    { i: Sparkles, t: "Analisi con fonti ufficiali", d: "Rapporto AI sui tuoi dati e ricerca reale su MIM, Normattiva e sito della scuola." },
  ];
  return (
    <div className="min-h-screen bg-hero text-primary-foreground">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="flex items-center gap-2 font-display text-xl"><GraduationCap className="h-6 w-6 text-accent" /> MySchool Premium</div>
        <div className="mt-20 max-w-2xl animate-rise">
          <p className="text-sm uppercase tracking-widest text-accent">Istituto Italo Calvino · 1GII · 2026/2027</p>
          <h1 className="mt-4 text-5xl font-semibold leading-tight md:text-6xl">Sai sempre dove sei. E quanto ti manca.</h1>
          <p className="mt-5 text-lg opacity-85">Registra voti e assenze: medie, recuperi e rischi si calcolano da soli.</p>
          <div className="mt-8 flex gap-3">
            <Button asChild size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90"><Link to="/auth">Inizia ora</Link></Button>
            <Button asChild size="lg" variant="outline" className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"><Link to="/auth">Accedi</Link></Button>
          </div>
        </div>
        <div className="mt-20 grid gap-4 md:grid-cols-3">
          {f.map(({ i: I, t, d }) => (
            <div key={t} className="rounded-2xl border border-primary-foreground/15 bg-primary-foreground/5 p-5">
              <I className="h-5 w-5 text-accent" /><h3 className="mt-3 text-lg">{t}</h3><p className="mt-1 text-sm opacity-80">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
