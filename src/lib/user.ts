import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const userKey = ["user"] as const;
export function useUser() {
  const q = useQuery({ queryKey: userKey, queryFn: async () => (await supabase.auth.getUser()).data.user });
  const email = q.data?.email ?? "";
  const meta = (q.data?.user_metadata ?? {}) as Record<string, unknown>;
  const fullName = typeof meta["full_name"] === "string" ? (meta["full_name"] as string).trim() : "";
  const name = fullName || email.split("@")[0] || "";
  const initials = (fullName ? fullName.split(/\s+/).map((p) => p[0]).join("") : name.slice(0, 2)).slice(0, 2).toUpperCase();
  return { user: q.data ?? null, email, fullName, name, initials };
}
