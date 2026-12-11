import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Send, Sparkles, Scale } from "lucide-react";
import { toast } from "sonner";
import { streamAI, type ChatMsg } from "@/lib/ai-client";
import { PageHeader, Panel, Markdown } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/assistente")({
  validateSearch: (s: Record<string, unknown>) => ({ analyze: s["analyze"] === true || s["analyze"] === "true", rules: s["rules"] === true || s["rules"] === "true" }),
  head: () => ({ meta: [{ title: "Assistente AI — MySchool Premium" }, { name: "description", content: "Assistente collegato ai tuoi voti e assenze, con ricerca delle regole ufficiali." }] }),
  component: Assistente,
});
const SUGG = ["Come sto andando a scuola?", "Quanto devo prendere in matematica?", "Come recupero una materia?", "Rischio la bocciatura?", "Quante ore di assenza mi rimangono?", "Quale materia devo migliorare?", "Quali verifiche ho questa settimana?"];
function Assistente() {
  const { analyze, rules } = Route.useSearch();
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const started = useRef(false);
  async function send(mode: "analyze" | "rules" | "chat", text: string) {
    if (busy) return;
    const next: ChatMsg[] = [...msgs, { role: "user", content: text }];
    setMsgs([...next, { role: "assistant", content: "", sources: [] }]); setBusy(true); setStatus("Sto leggendo i tuoi dati…");
    const upd = (fn: (m: ChatMsg) => ChatMsg) => setMsgs((p) => [...p.slice(0, -1), fn(p[p.length - 1]!)]);
    try {
      await streamAI(mode, next, {
        text: (t) => { setStatus(""); upd((m) => ({ ...m, content: m.content + t })); },
        source: (s) => upd((m) => ({ ...m, sources: m.sources?.some((x) => x.url === s.url) ? m.sources : [...(m.sources ?? []), s] })),
        status: setStatus,
      });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Errore"); upd((m) => ({ ...m, content: m.content || "Non sono riuscito a rispondere. Riprova." })); }
    finally { setBusy(false); setStatus(""); }
  }
  useEffect(() => {
    if (started.current) return;
    if (analyze) { started.current = true; void send("analyze", "Analizza la mia situazione adesso"); }
    else if (rules) { started.current = true; void send("rules", "Quali sono le regole su promozione, bocciatura, debiti e assenze per la mia scuola?"); }
  }, [analyze, rules]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <PageHeader title="Assistente AI" desc="Usa i tuoi dati reali. Calcoli e previsioni sono sempre distinti; non fornisce percentuali di promozione."
        actions={<>
          <Button disabled={busy} className="bg-accent text-accent-foreground hover:bg-accent/90" onClick={() => send("analyze", "Analizza la mia situazione adesso")}><Sparkles className="mr-1 h-4 w-4" />Analizza la mia situazione adesso</Button>
          <Button disabled={busy} variant="outline" onClick={() => send("rules", "Quali sono le regole su promozione, bocciatura, debiti e assenze per la mia scuola?")}><Scale className="mr-1 h-4 w-4" />Regole ufficiali</Button>
        </>} />
      <Panel>
        {!msgs.length && <div className="flex flex-wrap gap-2">{SUGG.map((s) => <Button key={s} size="sm" variant="secondary" onClick={() => send("chat", s)}>{s}</Button>)}</div>}
        <div className="space-y-4">{msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "ml-auto max-w-[85%] rounded-2xl bg-primary px-4 py-2 text-sm text-primary-foreground" : "rounded-2xl border bg-muted/40 p-4"}>
            {m.role === "user" ? m.content : <>{m.content ? <Markdown>{m.content}</Markdown> : <span className="text-sm text-muted-foreground animate-pulse">{status || "…"}</span>}
              {!!m.sources?.length && <div className="mt-3 border-t pt-2 text-xs"><b>Fonti:</b><ul className="mt-1 space-y-0.5">{m.sources.map((s) => <li key={s.url}><a className="text-primary underline" href={s.url} target="_blank" rel="noreferrer">{s.title}</a></li>)}</ul></div>}</>}
          </div>
        ))}</div>
        <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (input.trim()) { void send("chat", input.trim()); setInput(""); } }}>
          <Textarea rows={2} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Scrivi una domanda…" onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
          <Button type="submit" size="icon" disabled={busy} aria-label="Invia"><Send className="h-4 w-4" /></Button>
        </form>
      </Panel>
    </>
  );
}
