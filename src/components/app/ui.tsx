import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";
import { fmt } from "@/lib/calc";

export function PageHeader({ title, desc, actions }: { title: string; desc?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 animate-rise">
      <div><h1 className="text-3xl font-semibold">{title}</h1>{desc && <p className="mt-1 text-sm text-muted-foreground">{desc}</p>}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
export function Panel({ title, children, className, right }: { title?: string; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 shadow-soft animate-rise", className)}>
      {title && <div className="mb-3 flex items-center justify-between gap-2"><h2 className="text-lg font-semibold">{title}</h2>{right}</div>}
      {children}
    </section>
  );
}
export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "ok" | "warn" | "bad" | "caution" | undefined }) {
  const t = tone === "ok" ? "text-success" : tone === "bad" ? "text-destructive" : tone === "caution" ? "text-caution" : tone === "warn" ? "text-warning" : "";
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-soft animate-rise">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={cn("mt-1 font-display text-3xl font-semibold", t)}>{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}
export function gradeTone(v: number | null) { return v == null ? "" : v >= 6 ? "bg-success/15 text-success" : v >= 5 ? "bg-caution/15 text-caution" : "bg-destructive/15 text-destructive"; }
export function GradeBadge({ v, className }: { v: number | null; className?: string }) {
  return <span className={cn("inline-flex min-w-12 justify-center rounded-lg px-2 py-0.5 font-display text-base font-semibold", gradeTone(v) || "bg-muted text-muted-foreground", className)}>{fmt(v)}</span>;
}
export const levelStyle: Record<string, string> = {
  green: "bg-success/15 text-success border-success/30", yellow: "bg-warning/20 text-foreground border-warning/40",
  orange: "bg-caution/15 text-caution border-caution/30", red: "bg-destructive/15 text-destructive border-destructive/30", nd: "bg-muted text-muted-foreground",
  basso: "bg-success/15 text-success border-success/30", moderato: "bg-caution/15 text-caution border-caution/30", alto: "bg-destructive/15 text-destructive border-destructive/30",
};
export const levelLabel: Record<string, string> = { green: "Verde", yellow: "Giallo", orange: "Arancione", red: "Rosso", nd: "Dati insufficienti", basso: "Basso", moderato: "Moderato", alto: "Alto" };
export function Level({ l }: { l: string }) { return <span className={cn("inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold", levelStyle[l])}>{levelLabel[l]}</span>; }
export function Markdown({ children }: { children: string }) { return <div className="prose-ai text-sm"><ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown></div>; }
export function Empty({ children }: { children: ReactNode }) { return <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{children}</div>; }
export const KIND_LABEL: Record<string, string> = { scritto: "Scritto", orale: "Orale", pratico: "Pratico", assenza: "Assenza intera", parziale: "Assenza parziale", ritardo: "Ritardo", uscita: "Uscita anticipata", verifica: "Verifica", interrogazione: "Interrogazione", compito: "Compito", progetto: "Progetto", scadenza: "Scadenza" };
