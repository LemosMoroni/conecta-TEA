import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { synthesizeSpeech } from "@/lib/tts.functions";
import { useAuth } from "@/lib/auth-context";
import { MessageCircle, CalendarDays, Smile, Volume2 } from "lucide-react";

export const Route = createFileRoute("/crianca/")({
  component: ChildHome,
});

function greet() {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

function ChildHome() {
  const { user } = useAuth();
  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("crianca_nome")
        .eq("id", user!.id)
        .maybeSingle();
      return data;
    },
  });

  const { data: next } = useQuery({
    queryKey: ["next-event", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("events")
        .select("*")
        .eq("user_id", user!.id)
        .gte("starts_at", new Date().toISOString())
        .order("starts_at", { ascending: true })
        .limit(1);
      return data?.[0] ?? null;
    },
  });

  const nome = profile?.crianca_nome?.trim() || "amiguinho(a)";

  const tts = useServerFn(synthesizeSpeech);
  async function speak() {
    const text = `${greet()}, ${nome}. Este é o seu espaço calmo.`;
    try {
      const { audio, mime } = await tts({ data: { text } });
      const el = new Audio(`data:${mime};base64,${audio}`);
      if (user) {
        const { data: p } = await supabase
          .from("profiles")
          .select("tts_volume")
          .eq("id", user.id)
          .maybeSingle();
        el.volume = Math.max(0, Math.min(1, Number(p?.tts_volume ?? 1)));
      }
      await el.play();
    } catch {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "pt-BR";
        u.rate = 0.95;
        window.speechSynthesis.speak(u);
      }
    }
  }

  return (
    <div className="px-6 pt-10">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-muted-foreground">{greet()},</p>
          <h1 className="text-3xl font-extrabold text-foreground">{nome} 🌿</h1>
        </div>
        <button
          onClick={speak}
          aria-label="Ouvir saudação"
          className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground"
        >
          <Volume2 className="size-5" />
        </button>
      </div>

      <div className="mt-8 rounded-3xl bg-primary/12 p-5">
        <p className="text-sm font-semibold text-primary">Próximo momento</p>
        {next ? (
          <div className="mt-2">
            <div className="text-lg font-bold text-foreground">
              {next.emoji ?? "🕒"} {next.title}
            </div>
            <div className="text-sm text-muted-foreground">
              {new Date(next.starts_at).toLocaleString("pt-BR", {
                weekday: "long",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>
          </div>
        ) : (
          <p className="mt-1 text-muted-foreground">
            Nenhum compromisso agora. Aproveite com calma.
          </p>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <BigCard
          to="/crianca/chat"
          icon={<MessageCircle className="size-7" />}
          title="Conversar"
          tint="bg-[color:var(--color-sky)]/40"
        />
        <BigCard
          to="/crianca/emocoes"
          icon={<Smile className="size-7" />}
          title="Como me sinto"
          tint="bg-[color:var(--color-joy)]/40"
        />
        <BigCard
          to="/crianca/rotina"
          icon={<CalendarDays className="size-7" />}
          title="Minha rotina"
          tint="bg-[color:var(--color-calm)]/40"
        />
        <BigCard
          to="/crianca/respirar"
          icon={<span className="text-2xl">🌱</span>}
          title="Respirar"
          tint="bg-[color:var(--color-warm)]/40"
        />
      </div>
    </div>
  );
}

function BigCard({
  to,
  icon,
  title,
  tint,
}: {
  to: string;
  icon: React.ReactNode;
  title: string;
  tint: string;
}) {
  return (
    <Link
      to={to}
      className={`flex aspect-square flex-col items-center justify-center gap-3 rounded-3xl ${tint} p-4 text-center`}
    >
      <div className="text-foreground">{icon}</div>
      <div className="font-bold text-foreground">{title}</div>
    </Link>
  );
}
