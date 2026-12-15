import type { ComponentProps, ReactNode } from "react";
import { Minus, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";
import { fmt } from "@/lib/calc";
import { gradeLevel } from "@/lib/tone";

export function PageHeader({ title, desc, actions }: { title: string; desc?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 animate-rise sm:flex-row sm:items-end sm:justify-between lg:mb-7">
      <div className="min-w-0"><h1 className="text-2xl font-bold tracking-tight sm:text-[1.75rem]">{title}</h1>{desc && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{desc}</p>}</div>
      {actions && <div className="flex flex-wrap items-center gap-2 print:hidden">{actions}</div>}
    </div>
  );
}
export function Panel({ title, desc, children, className, right }: { title?: string; desc?: string; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <section className={cn("min-w-0 rounded-2xl border border-border bg-card p-4 shadow-soft animate-rise sm:p-5", className)}>
      {title && <div className="mb-4 flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="text-base font-bold tracking-tight">{title}</h2>{desc && <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>}</div>{right && <div className="shrink-0">{right}</div>}</div>}
      {children}
    </section>
  );
}
type Tone = "ok" | "warn" | "bad" | "caution";
const TONE_TEXT: Record<Tone, string> = { ok: "text-success-ink", bad: "text-destructive-ink", caution: "text-caution-ink", warn: "text-caution-ink" };
const TONE_ICON: Record<Tone, string> = { ok: "bg-success/12 text-success-ink", bad: "bg-destructive/12 text-destructive-ink", caution: "bg-caution/15 text-caution-ink", warn: "bg-caution/15 text-caution-ink" };
export function Stat({ label, value, hint, tone, icon: Icon, className }: { label: string; value: ReactNode; hint?: ReactNode; tone?: Tone | undefined; icon?: LucideIcon | undefined; className?: string }) {
  return (
    <div className={cn("lift min-w-0 rounded-2xl border border-border bg-card p-4 shadow-soft animate-rise", className)}>
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-semibold text-muted-foreground">{label}</div>
        {Icon && <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", tone ? TONE_ICON[tone] : "bg-secondary text-secondary-foreground")}><Icon className="h-[18px] w-[18px]" /></span>}
      </div>
      <div className={cn("tabular mt-1 break-words text-2xl font-extrabold tracking-tight sm:text-[1.75rem]", tone && TONE_TEXT[tone])}>{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}
const GRADE_TONE = { good: "bg-success/12 text-success-ink", near: "bg-caution/15 text-caution-ink", bad: "bg-destructive/12 text-destructive-ink" } as const;
export function gradeTone(v: number | null) { return v == null ? "" : GRADE_TONE[gradeLevel(v)]; }
export function gradeColor(v: number | null) { return v == null ? "var(--color-muted-foreground)" : { good: "var(--color-success)", near: "var(--color-caution)", bad: "var(--color-destructive)" }[gradeLevel(v)]; }
export function GradeBadge({ v, className, size = "md" }: { v: number | null; className?: string; size?: "md" | "lg" }) {
  return <span className={cn("tabular inline-flex shrink-0 items-center justify-center font-extrabold", size === "lg" ? "h-14 w-14 rounded-2xl text-xl" : "min-w-12 rounded-xl px-2 py-1 text-base", gradeTone(v) || "bg-muted text-muted-foreground", className)}>{fmt(v)}</span>;
}
export const levelStyle: Record<string, string> = {
  green: "bg-success/12 text-success-ink", yellow: "bg-warning/25 text-foreground", orange: "bg-caution/15 text-caution-ink", red: "bg-destructive/12 text-destructive-ink", nd: "bg-muted text-muted-foreground",
  basso: "bg-success/12 text-success-ink", moderato: "bg-caution/15 text-caution-ink", alto: "bg-destructive/12 text-destructive-ink",
  ok: "bg-success/12 text-success-ink", insuff: "bg-caution/15 text-caution-ink", grave: "bg-destructive/12 text-destructive-ink",
};
export const levelLabel: Record<string, string> = { green: "Verde", yellow: "Giallo", orange: "Arancione", red: "Rosso", nd: "Dati insufficienti", basso: "Basso", moderato: "Moderato", alto: "Alto", ok: "Sufficiente", insuff: "Insufficiente", grave: "Grave" };
export const levelColor: Record<string, string> = { green: "var(--color-success)", yellow: "var(--color-warning)", orange: "var(--color-caution)", red: "var(--color-destructive)", nd: "var(--color-muted-foreground)" };
export function Level({ l, label }: { l: string; label?: string }) { return <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold", levelStyle[l])}><span className="h-1.5 w-1.5 rounded-full bg-current" />{label ?? levelLabel[l]}</span>; }
export function Pill({ children, className }: { children: ReactNode; className?: string }) { return <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground", className)}>{children}</span>; }
export function Trend({ v, className }: { v: number | null; className?: string }) {
  if (v == null) return <span className={cn("inline-flex items-center gap-1 text-xs text-muted-foreground", className)}><Minus className="h-3.5 w-3.5" />n.d.</span>;
  const up = v >= 0; const I = Math.abs(v) < 0.005 ? Minus : up ? TrendingUp : TrendingDown;
  return <span className={cn("tabular inline-flex items-center gap-1 text-xs font-semibold", up ? "text-success-ink" : "text-destructive-ink", className)}><I className="h-3.5 w-3.5" />{up ? "+" : ""}{fmt(v)}</span>;
}
export function Ring({ value, size = 120, stroke = 10, color = "var(--color-primary)", track = "var(--color-muted)", children, className }: { value: number | null; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode; className?: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, value ?? 0));
  return (
    <div className={cn("relative grid shrink-0 place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} className="transition-[stroke-dashoffset] duration-700 ease-out" />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}
export function Meter({ value, color = "var(--color-primary)", className, label }: { value: number | null; color?: string; className?: string; label?: string }) {
  const v = Math.max(0, Math.min(100, value ?? 0));
  return <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)} className={cn("h-2.5 w-full overflow-hidden rounded-full bg-muted", className)}><div className="animate-grow h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${v}%`, background: color }} /></div>;
}
export function Chips<T extends string>({ options, value, onChange, className }: { options: readonly { v: T; l: string }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={cn("no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1", className)}>
      {options.map((o) => (
        <button key={o.v} type="button" aria-pressed={o.v === value} onClick={() => onChange(o.v)}
          className={cn("h-10 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-medium transition-colors", o.v === value ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-card text-muted-foreground hover:text-foreground")}>{o.l}</button>
      ))}
    </div>
  );
}
export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return <div className={cn("grid min-w-0 gap-1.5", className)}><span className="text-xs font-medium text-muted-foreground">{label}</span>{children}</div>;
}
export function NativeSelect({ className, ...p }: ComponentProps<"select">) {
  return <select {...p} className={cn("h-11 w-full min-w-0 rounded-xl border border-input bg-card px-3 text-base shadow-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring md:h-10 md:text-sm", className)} />;
}
export function Empty({ children, icon: Icon }: { children: ReactNode; icon?: LucideIcon }) {
  return <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">{Icon && <span className="grid h-10 w-10 place-items-center rounded-2xl bg-secondary text-secondary-foreground"><Icon className="h-5 w-5" /></span>}<div>{children}</div></div>;
}
const MONTH = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("it-IT", { month: "short" }).replace(".", "");
export function DateTile({ iso, className }: { iso: string; className?: string }) {
  return <span className={cn("grid h-12 w-12 shrink-0 place-content-center rounded-xl bg-secondary text-center leading-none text-secondary-foreground", className)}><span className="tabular text-base font-extrabold">{iso.slice(8)}</span><span className="mt-0.5 text-[10px] font-semibold uppercase">{MONTH(iso)}</span></span>;
}
export function IconTile({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground", className)}><Icon className="h-[18px] w-[18px]" /></span>;
}
const NOTICE = { info: "border-primary/20 bg-primary/8 text-foreground", warn: "border-caution/40 bg-caution/12 text-foreground", bad: "border-destructive/30 bg-destructive/10 text-foreground", ok: "border-success/30 bg-success/10 text-foreground" } as const;
export function Notice({ tone = "info", icon: Icon, children, className }: { tone?: keyof typeof NOTICE; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return <div className={cn("flex items-start gap-3 rounded-2xl border p-3 text-sm leading-relaxed", NOTICE[tone], className)}>{Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0" />}<div className="min-w-0">{children}</div></div>;
}
export function Row({ children, className }: { children: ReactNode; className?: string }) {
  return <li className={cn("flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:bg-secondary/40", className)}>{children}</li>;
}
export function Markdown({ children }: { children: string }) { return <div className="text-sm leading-relaxed"><ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown></div>; }
export function fmtDate(iso: string, year = false) {
  return new Date(iso + "T00:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}) });
}
export const tooltipStyle = { background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 12, color: "var(--color-popover-foreground)", fontSize: 12, boxShadow: "var(--shadow-soft)" } as const;
export const axisTick = { fontSize: 11, fill: "var(--color-muted-foreground)" } as const;
export const KIND_LABEL: Record<string, string> = { scritto: "Scritto", orale: "Orale", pratico: "Pratico", assenza: "Assenza intera", parziale: "Assenza parziale", ritardo: "Ritardo", uscita: "Uscita anticipata", verifica: "Verifica", interrogazione: "Interrogazione", compito: "Compito", progetto: "Progetto", scadenza: "Scadenza" };
