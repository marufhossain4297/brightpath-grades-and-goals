import { toast } from "sonner";
export async function run(fn: () => PromiseLike<{ error: { message: string } | null }>, ok: string, refresh: () => unknown) {
  const { error } = await fn();
  if (error) { toast.error(error.message); return false; }
  toast.success(ok); await refresh(); return true;
}
