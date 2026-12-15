import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { LogoMark, Wordmark } from "@/components/app/brand";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Accedi — MySchool Premium" }, { name: "description", content: "Accedi al tuo account personale MySchool Premium." },
    { property: "og:title", content: "Accedi — MySchool Premium" }, { property: "og:description", content: "Il tuo account scolastico personale e privato." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      if (mode === "up") {
        const { error } = await supabase.auth.signUp({ email, password: pw, options: { emailRedirectTo: window.location.origin + "/dashboard" } });
        if (error) throw error;
        toast.success("Controlla la tua email per confermare l'account.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
        if (error) throw error;
        nav({ to: "/dashboard" });
      }
    } catch (err) { toast.error(err instanceof Error ? err.message : "Errore"); } finally { setBusy(false); }
  };
  return (
    <div className="grid min-h-dvh place-items-center bg-hero px-4 py-8">
      <form onSubmit={submit} className="w-full max-w-sm animate-rise space-y-4 rounded-3xl bg-card p-6 text-card-foreground shadow-lift sm:p-7">
        <div className="flex items-center gap-2.5"><LogoMark /><Wordmark /></div>
        <div><h1 className="text-2xl font-extrabold tracking-tight">{mode === "in" ? "Bentornato" : "Crea il tuo account"}</h1><p className="mt-1 text-sm text-muted-foreground">{mode === "in" ? "Accedi per vedere voti, medie e assenze." : "Il tuo registro personale, privato e sempre con te."}</p></div>
        <div className="space-y-1"><Label htmlFor="em">Email</Label><Input id="em" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="pw">Password</Label><Input id="pw" type="password" required minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} /></div>
        <Button className="w-full" disabled={busy}>{busy ? "Attendi…" : mode === "in" ? "Accedi" : "Registrati"}</Button>
        <button type="button" className="min-h-10 w-full cursor-pointer text-sm font-medium text-muted-foreground underline-offset-4 hover:underline" onClick={() => setMode(mode === "in" ? "up" : "in")}>
          {mode === "in" ? "Non hai un account? Registrati" : "Hai già un account? Accedi"}
        </button>
      </form>
    </div>
  );
}
