import { supabase } from "@/integrations/supabase/client";
export type Source = { url: string; title: string };
export type ChatMsg = { role: "user" | "assistant"; content: string; sources?: Source[] };

export async function streamAI(mode: "analyze" | "rules" | "chat", messages: ChatMsg[], on: { text: (t: string) => void; source: (s: Source) => void; status?: (s: string) => void }) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch("/api/ai", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${data.session?.access_token ?? ""}` },
    body: JSON.stringify({ mode, messages: messages.map(({ role, content }) => ({ role, content })) }),
  });
  if (!res.ok || !res.body) throw new Error((await res.text().catch(() => "")) || `Errore ${res.status}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line.startsWith("data:")) continue;
      const raw = line.slice(5).trim();
      if (!raw || raw === "[DONE]") continue;
      let ev: any;
      try { ev = JSON.parse(raw); } catch { continue; }
      if (ev.type === "response.output_text.delta") on.text(ev.delta ?? "");
      else if (ev.type === "response.output_text.annotation.added" && ev.annotation?.type === "url_citation") on.source({ url: ev.annotation.url, title: ev.annotation.title || ev.annotation.url });
      else if (ev.type?.startsWith("response.web_search_call")) on.status?.("Ricerca sul web in corso…");
      else if (ev.type === "error" || ev.type === "response.failed") throw new Error(ev.message ?? ev.error?.message ?? ev.response?.error?.message ?? "Errore AI");
    }
  }
}
