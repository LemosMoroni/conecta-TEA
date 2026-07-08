import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

export const Route = createFileRoute("/crianca/emocoes")({
  component: EmocoesPage,
});

const emos = [
  { emoji: "😊", label: "Feliz" },
  { emoji: "😌", label: "Calmo" },
  { emoji: "😐", label: "Neutro" },
  { emoji: "😕", label: "Confuso" },
  { emoji: "😢", label: "Triste" },
  { emoji: "😠", label: "Bravo" },
  { emoji: "😰", label: "Ansioso" },
  { emoji: "🥱", label: "Cansado" },
];

function EmocoesPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<{ emoji: string; label: string } | null>(null);
  const [note, setNote] = useState("");

  const { data: recent } = useQuery({
    queryKey: ["emotions", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("emotions")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(10);
      return data ?? [];
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      if (!user || !selected) return;
      const { error } = await supabase.from("emotions").insert({
        user_id: user.id,
        emoji: selected.emoji,
        label: selected.label,
        note: note || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Obrigado por compartilhar 💚");
      setSelected(null);
      setNote("");
      qc.invalidateQueries({ queryKey: ["emotions"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Não deu certo."),
  });

  return (
    <div className="px-6 pt-8 pb-8">
      <h1 className="text-2xl font-extrabold text-foreground">Como me sinto 💚</h1>
      <p className="mt-1 text-sm text-muted-foreground">Escolha o que sente agora. Sem pressa.</p>

      <div className="mt-6 grid grid-cols-4 gap-3">
        {emos.map((e) => (
          <button
            key={e.emoji}
            onClick={() => setSelected(e)}
            aria-pressed={selected?.emoji === e.emoji}
            className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2 transition ${
              selected?.emoji === e.emoji
                ? "border-primary bg-primary/12"
                : "border-transparent bg-secondary"
            }`}
          >
            <span className="text-4xl" aria-hidden>
              {e.emoji}
            </span>
            <span className="text-xs font-semibold text-foreground">{e.label}</span>
          </button>
        ))}
      </div>

      {selected && (
        <div className="mt-6 space-y-3">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Quer escrever algo? (opcional)"
            rows={3}
            className="w-full rounded-2xl border border-border bg-input p-4 text-base outline-none focus:border-primary"
          />
          <button
            onClick={() => save.mutate()}
            disabled={save.isPending}
            className="flex h-14 w-full items-center justify-center rounded-2xl bg-primary font-bold text-primary-foreground disabled:opacity-60"
          >
            {save.isPending ? "Salvando..." : "Guardar como me sinto"}
          </button>
        </div>
      )}

      {recent && recent.length > 0 && (
        <section className="mt-10">
          <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
            Últimos registros
          </h2>
          <ul className="mt-2 space-y-2">
            {recent.map((r) => (
              <li
                key={r.id}
                className="flex items-center gap-3 rounded-2xl bg-card p-3 border border-border/60"
              >
                <span className="text-3xl">{r.emoji}</span>
                <div className="flex-1">
                  <div className="font-semibold text-foreground">{r.label}</div>
                  {r.note && <div className="text-sm text-muted-foreground">{r.note}</div>}
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(r.created_at).toLocaleDateString("pt-BR", {
                    day: "2-digit",
                    month: "short",
                  })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
