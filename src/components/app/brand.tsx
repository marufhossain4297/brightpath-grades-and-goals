import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("h-9 w-9 shrink-0", className)} aria-hidden="true">
      <defs><linearGradient id="ms-logo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--color-sky)" /><stop offset="1" stopColor="var(--color-brand)" /></linearGradient></defs>
      <rect width="40" height="40" rx="11" fill="url(#ms-logo)" />
      <path d="M20 10.5 7 17l13 6.5L33 17 20 10.5Z" fill="var(--color-on-brand)" />
      <path d="M12.5 21.6v4.2c0 1.9 3.4 3.7 7.5 3.7s7.5-1.8 7.5-3.7v-4.2L20 25.3l-7.5-3.7Z" fill="var(--color-on-brand)" opacity=".8" />
      <path d="M32 17.6v6" stroke="var(--color-on-brand)" strokeWidth="1.7" strokeLinecap="round" /><circle cx="32" cy="25.6" r="1.9" fill="var(--color-on-brand)" />
    </svg>
  );
}
export function Wordmark({ className }: { className?: string }) {
  return <span className={cn("inline-flex items-center gap-1.5 text-base font-extrabold tracking-tight", className)}>MySchool<span className="rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground">Premium</span></span>;
}
/** Identity of the AI tutor: an open book with a spark. */
export function TutorMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("h-9 w-9 shrink-0", className)} aria-hidden="true">
      <defs><linearGradient id="ms-tutor" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--color-brand)" /><stop offset="1" stopColor="var(--color-navy)" /></linearGradient></defs>
      <rect width="40" height="40" rx="12" fill="url(#ms-tutor)" />
      <path d="M20 16.5c-2.6-1.9-5.6-2.4-8.5-2.1v12c2.9-.3 5.9.2 8.5 2.1 2.6-1.9 5.6-2.4 8.5-2.1v-12c-2.9-.3-5.9.2-8.5 2.1Z" fill="var(--color-on-brand)" />
      <path d="M20 16.5v12" stroke="var(--color-brand)" strokeWidth="1.3" />
      <path d="m29.5 5.5 1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1 1-2.5Z" fill="var(--color-sky)" />
    </svg>
  );
}
