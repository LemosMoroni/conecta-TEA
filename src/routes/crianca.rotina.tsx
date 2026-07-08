import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/crianca/rotina")({
  component: RotinaCrianca,
});

function RotinaCrianca() {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ["events", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date();
      end.setDate(end.getDate() + 7);
      const { data } = await supabase
        .from("events")
        .select("*")
        .eq("user_id", user!.id)
        .gte("starts_at", start.toISOString())
        .lte("starts_at", end.toISOString())
        .order("starts_at", { ascending: true });
      return data ?? [];
    },
  });

  const groups: Record<string, typeof data> = {};
  (data ?? []).forEach((ev) => {
    const key = new Date(ev.starts_at).toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "2-digit",
      month: "long",
    });
    groups[key] = groups[key] ?? [];
    groups[key]!.push(ev);
  });

  return (
    <div className="px-6 pt-8 pb-8">
      <h1 className="text-2xl font-extrabold text-foreground">Minha rotina 📅</h1>
      <p className="mt-1 text-sm text-muted-foreground">Próximos 7 dias.</p>

      <div className="mt-6 space-y-6">
        {Object.entries(groups).length === 0 && (
          <div className="rounded-3xl bg-secondary p-6 text-center">
            <div className="text-4xl">🌤️</div>
            <p className="mt-2 text-foreground">Nenhum compromisso agora. Seu tempo é seu.</p>
          </div>
        )}
        {Object.entries(groups).map(([day, evs]) => (
          <section key={day}>
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
              {day}
            </h2>
            <ul className="mt-2 space-y-2">
              {evs!.map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-center gap-3 rounded-2xl bg-card p-4 border border-border/60"
                >
                  <div className="text-3xl" aria-hidden>
                    {ev.emoji ?? "🕒"}
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-foreground">{ev.title}</div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(ev.starts_at).toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
