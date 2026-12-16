import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Scale, ScanSearch } from "lucide-react";
import { toast } from "sonner";
import { streamAI, type ChatMsg } from "@/lib/ai-client";
import { TutorMark } from "@/components/app/brand";
import { Button } from "@/components/ui/button";
import { Conversation, ConversationContent, ConversationEmptyState, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { PromptInput, PromptInputFooter, PromptInputSubmit, PromptInputTextarea } from "@/components/ai-elements/prompt-input";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import { Source, Sources, SourcesContent, SourcesTrigger } from "@/components/ai-elements/sources";
import { Shimmer } from "@/components/ai-elements/shimmer";

export const Route = createFileRoute("/_authenticated/assistente")({
  validateSearch: (s: Record<string, unknown>) => ({ analyze: s["analyze"] === true || s["analyze"] === "true", rules: s["rules"] === true || s["rules"] === "true" }),
  head: () => ({ meta: [{ title: "Assistente AI — MySchool Premium" }, { name: "description", content: "Assistente collegato ai tuoi voti e assenze, con ricerca delle regole ufficiali." }] }),
  component: Assistente,
});
const SUGG = ["Come sto andando?", "Quanto devo prendere in matematica?", "Come recupero un'insufficienza?", "Quante ore di assenza mi rimangono?", "Quale materia devo migliorare?", "Quali verifiche ho questa settimana?"];
const ANALYZE = "Analizza la mia situazione adesso", RULES = "Quali sono le regole su promozione, bocciatura, debiti e assenze per la mia scuola?";

function Assistente() {
  const { analyze, rules } = Route.useSearch();
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const started = useRef(false);
  const box = useRef<HTMLTextAreaElement>(null);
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
    finally { setBusy(false); setStatus(""); if (window.matchMedia("(hover: hover)").matches) box.current?.focus(); }
  }
  useEffect(() => {
    if (started.current) return;
    if (analyze) { started.current = true; void send("analyze", ANALYZE); }
    else if (rules) { started.current = true; void send("rules", RULES); }
  }, [analyze, rules]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="flex h-[calc(100dvh-11rem-env(safe-area-inset-bottom)-env(safe-area-inset-top))] min-h-[26rem] flex-col gap-3 lg:h-[calc(100dvh-8rem)]">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-3"><TutorMark className="h-10 w-10" />
          <div className="min-w-0"><h1 className="truncate text-lg font-extrabold tracking-tight sm:text-xl">Assistente AI</h1><p className="truncate text-xs text-muted-foreground">Risponde usando i tuoi voti e le tue assenze</p></div></div>
        <div className="flex shrink-0 gap-1.5">
          <Button size="icon" disabled={busy} aria-label={ANALYZE} title={ANALYZE} onClick={() => send("analyze", ANALYZE)}><ScanSearch className="h-[18px] w-[18px]" /></Button>
          <Button size="icon" variant="outline" disabled={busy} aria-label="Cerca le regole ufficiali" title="Regole ufficiali" onClick={() => send("rules", RULES)}><Scale className="h-[18px] w-[18px]" /></Button>
        </div>
      </div>

      <Conversation className="min-h-0 rounded-2xl border border-border bg-card shadow-soft">
        <ConversationContent className="gap-6 p-4 sm:p-6">
          {!msgs.length ? (
            <ConversationEmptyState className="px-2 py-6">
              <TutorMark className="h-14 w-14" />
              <div><h2 className="text-lg font-extrabold tracking-tight">Ciao, sono il tuo tutor</h2><p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">Leggo i tuoi dati reali: distinguo sempre i calcoli dalle previsioni e non do percentuali di promozione.</p></div>
              <div className="mt-2 grid w-full max-w-md gap-2 sm:grid-cols-2">
                <button type="button" onClick={() => send("analyze", ANALYZE)} className="press flex cursor-pointer items-center gap-3 rounded-xl bg-primary p-3 text-left text-sm font-bold text-primary-foreground shadow-lift"><ScanSearch className="h-5 w-5 shrink-0" />Analizza la mia situazione</button>
                <button type="button" onClick={() => send("rules", RULES)} className="press flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-card p-3 text-left text-sm font-bold"><Scale className="h-5 w-5 shrink-0 text-primary" />Regole ufficiali con fonti</button>
              </div>
            </ConversationEmptyState>
          ) : msgs.map((m, i) => (
            <Message key={i} from={m.role}>
              <MessageContent className="group-[.is-user]:rounded-2xl group-[.is-user]:rounded-br-md group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground">
                {m.role === "user" ? m.content : m.content ? <MessageResponse>{m.content}</MessageResponse> : <Shimmer>{status || "Sto pensando…"}</Shimmer>}
              </MessageContent>
              {m.role === "assistant" && !!m.sources?.length && (
                <Sources className="mb-0">
                  <SourcesTrigger count={m.sources.length} className="min-h-9 cursor-pointer"><span className="font-semibold">{m.sources.length} {m.sources.length === 1 ? "fonte consultata" : "fonti consultate"}</span><ChevronDown className="h-4 w-4" /></SourcesTrigger>
                  <SourcesContent className="w-full">{m.sources.map((s) => <Source key={s.url} href={s.url} title={s.title} className="flex min-h-9 items-center gap-2 break-words" />)}</SourcesContent>
                </Sources>
              )}
            </Message>
          ))}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      {!msgs.length && <Suggestions>{SUGG.map((s) => <Suggestion key={s} suggestion={s} onClick={(t) => send("chat", t)} className="h-10 bg-card" />)}</Suggestions>}
      <PromptInput onSubmit={(m) => { const t = m.text.trim(); if (!t || busy) return; setInput(""); void send("chat", t); }} className="rounded-2xl bg-card shadow-soft">
        <PromptInputTextarea ref={box} value={input} onChange={(e) => setInput(e.currentTarget.value)} placeholder="Scrivi una domanda…" className="min-h-12 text-base md:text-sm" />
        <PromptInputFooter className="justify-end"><PromptInputSubmit aria-label="Invia" status={busy ? "submitted" : "ready"} disabled={busy || !input.trim()} /></PromptInputFooter>
      </PromptInput>
    </div>
  );
}
