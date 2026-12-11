import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";
import type { Database } from "@/integrations/supabase/types";
import { buildContext } from "@/lib/context";

const OFFICIAL = ["mim.gov.it", "istruzione.it", "normattiva.it", "gazzettaufficiale.it", "calvino.edu.it", "scuolainchiaro.istruzione.it"];
const RULES = `Sei l'assistente di MySchool Premium per uno studente italiano di prima superiore.
Regole:
- Usa SOLO i dati forniti nel blocco DATI per voti, medie, assenze ed eventi. Non inventare voti, materie o date.
- Distingui sempre: "Calcolo" (matematica esatta sui dati) da "Previsione/stima" (orientativa).
- Non dare MAI percentuali di promozione o bocciatura. La decisione spetta al consiglio di classe.
- Il limite del 25% di assenze (DPR 122/2009 art. 14 c. 7, monte ore personalizzato) non garantisce l'ammissione; esistono deroghe deliberate dal collegio dei docenti.
- Quando citi norme o regolamenti usa la ricerca web, privilegia MIM, Normattiva, Gazzetta Ufficiale e calvino.edu.it, cita i link e le date. Separa "Norme nazionali" da "Regolamento d'Istituto".
- Se i dati sono insufficienti, dillo chiaramente. Rispondi in italiano, in markdown, in modo chiaro e incoraggiante.`;

const TASKS: Record<string, string> = {
  analyze: `Genera un RAPPORTO COMPLETO con queste sezioni: 1) Come sto andando; 2) Materie insufficienti (quante e quali); 3) Priorità di recupero; 4) Quanto devo prendere nelle prossime verifiche (usa i voti necessari calcolati); 5) Ore di assenza rimanenti; 6) Rischi; 7) Come migliorare (azioni concrete); 8) Fonti ufficiali consultate (cerca sul web criteri di ammissione alla classe successiva, sospensione del giudizio e validità dell'anno, e regolamento/PTOF dell'Istituto Italo Calvino di Genova).`,
  rules: `Esegui una ricerca web reale e rispondi alla domanda dell'utente su normativa e regole scolastiche. Struttura: "Norme nazionali", "Regolamento / PTOF dell'Istituto Italo Calvino", "Cosa significa per me". Per ogni fonte indica titolo, link e data se disponibile. Se non trovi un documento dell'Istituto dichiaralo.`,
  chat: `Rispondi alla domanda dell'utente usando i dati. Usa la ricerca web solo per domande su norme o regolamenti.`,
};

export const Route = createFileRoute("/api/ai")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
        if (!token) return new Response("Non autenticato", { status: 401 });
        const url = process.env["SUPABASE_URL"]!, key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
        const sb = createClient<Database>(url, key, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: {
            headers: { Authorization: `Bearer ${token}` },
            fetch: (input, init) => { const h = new Headers(init?.headers); h.set("apikey", key); return fetch(input, { ...init, headers: h }); },
          },
        });
        const { data: u } = await sb.auth.getUser(token);
        if (!u.user) return new Response("Sessione non valida", { status: 401 });
        const body = (await request.json().catch(() => ({}))) as { mode?: string; messages?: { role: "user" | "assistant"; content: string }[] };
        const mode = body.mode && TASKS[body.mode] ? body.mode : "chat";
        const messages = (body.messages ?? []).slice(-12).map((m) => ({ role: m.role === "assistant" ? ("assistant" as const) : ("user" as const), content: String(m.content).slice(0, 4000) }));
        const [settings, subjects, grades, absences, events] = await Promise.all([
          sb.from("settings").select("*").eq("user_id", u.user.id).maybeSingle(),
          sb.from("subjects").select("*").limit(200), sb.from("grades").select("*").order("date").limit(2000),
          sb.from("absences").select("*").limit(2000), sb.from("events").select("*").order("date").limit(2000),
        ]);
        if (!settings.data) return new Response("Impostazioni mancanti", { status: 400 });
        const ctx = buildContext({ settings: settings.data, subjects: subjects.data ?? [], grades: grades.data ?? [], absences: absences.data ?? [], events: events.data ?? [] }, new Date().toISOString().slice(0, 10));
        try {
          const stream = await streamResponse({
            model: "openai/gpt-6-astra",
            instructions: `${RULES}\n\nCOMPITO: ${TASKS[mode]}\n\nDATI:\n${ctx}`,
            input: messages.length ? messages : [{ role: "user", content: "Analizza la mia situazione adesso." }],
            tools: [{ type: "web_search", ...(mode === "chat" ? {} : { filters: { allowed_domains: OFFICIAL } }) }],
          });
          return stream.toResponse();
        } catch (e) {
          const msg = e instanceof GatewayError ? `${e.code}: ${e.message}` : "Errore del servizio AI";
          console.error(e);
          return new Response(msg, { status: e instanceof GatewayError && e.httpStatus ? e.httpStatus : 500 });
        }
      },
    },
  },
});
