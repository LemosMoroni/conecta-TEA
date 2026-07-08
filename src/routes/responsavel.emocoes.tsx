import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/responsavel/emocoes")({
  component: EmocoesResp,
});

function EmocoesResp() {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ["emotions-all", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("emotions")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(50);
      return data ?? [];
    },
  });

  const counts: Record<string, number> = {};
  (data ?? []).forEach((e) => {
    counts[e.label ?? e.emoji] = (counts[e.label ?? e.emoji] ?? 0) + 1;
  });
  const top = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  return (
    <div className="px-6 pt-8">
      <h1 className="text-2xl font-extrabold">Emoções</h1>
      <p className="mt-1 text-sm text-muted-foreground">Últimos registros da criança.</p>

      {top.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          {top.map(([label, count]) => (
            <div key={label} className="rounded-2xl bg-card p-3 border border-border/60">
              <div className="text-xs text-muted-foreground">{label}</div>
              <div className="text-2xl font-extrabold">{count}</div>
            </div>
          ))}
        </div>
      )}

      <ul className="mt-6 space-y-2">
        {(data ?? []).length === 0 && (
          <li className="rounded-2xl bg-secondary p-6 text-center text-muted-foreground">
            Sem registros ainda.
          </li>
        )}
        {(data ?? []).map((r) => (
          <li
            key={r.id}
            className="flex items-start gap-3 rounded-2xl bg-card p-4 border border-border/60"
          >
            <span className="text-3xl">{r.emoji}</span>
            <div className="flex-1">
              <div className="font-semibold">{r.label}</div>
              {r.note && <div className="text-sm text-muted-foreground">{r.note}</div>}
              <div className="mt-1 text-xs text-muted-foreground">
                {new Date(r.created_at).toLocaleString("pt-BR", {
                  day: "2-digit",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
