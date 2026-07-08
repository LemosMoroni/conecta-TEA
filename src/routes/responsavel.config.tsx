import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { synthesizeSpeech } from "@/lib/tts.functions";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { Volume2 } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export const Route = createFileRoute("/responsavel/config")({
  component: ConfigPage,
});

function ConfigPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () =>
      (await supabase.from("profiles").select("*").eq("id", user!.id).maybeSingle()).data,
  });
  const [form, setForm] = useState<Partial<ProfileRow>>({});
  useEffect(() => {
    if (profile) setForm(profile);
  }, [profile]);

  const tts = useServerFn(synthesizeSpeech);
  const [previewing, setPreviewing] = useState(false);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("profiles")
        .update({
          crianca_nome: form.crianca_nome ?? null,
          crianca_idade: form.crianca_idade ? Number(form.crianca_idade) : null,
          ai_style: form.ai_style ?? "amigavel",
          tts_voice: form.tts_voice ?? "feminina",
          tts_speed: form.tts_speed ?? 1,
          tts_volume: form.tts_volume ?? 1,
          font_scale: form.font_scale ?? 1,
          reduce_motion: !!form.reduce_motion,
          low_stimulus: !!form.low_stimulus,
          child_pin: form.child_pin ?? null,
        })
        .eq("id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Salvo");
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro"),
  });

  async function previewVoice() {
    if (previewing) return;
    setPreviewing(true);
    try {
      const { audio, mime } = await tts({
        data: {
          text: `Olá, ${form.crianca_nome?.trim() || "amiguinho"}. Estou aqui com você, com calma e carinho.`,
          voice: (form.tts_voice ?? "feminina") as "feminina" | "masculina" | "neutra",
          speed: Number(form.tts_speed ?? 1),
          style: (form.ai_style ?? "amigavel") as "amigavel" | "educativo" | "objetivo",
        },
      });
      const el = new Audio(`data:${mime};base64,${audio}`);
      el.volume = Math.max(0, Math.min(1, Number(form.tts_volume ?? 1)));
      el.onended = () => setPreviewing(false);
      await el.play();
    } catch (e) {
      setPreviewing(false);
      toast.error(e instanceof Error ? e.message : "Não consegui reproduzir a voz.");
    }
  }

  return (
    <div className="px-6 pt-8 space-y-6">
      <h1 className="text-2xl font-extrabold">Configurações</h1>

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
          Sobre a criança
        </h2>
        <F label="Nome">
          <input
            className="input"
            value={form.crianca_nome ?? ""}
            onChange={(e) => setForm({ ...form, crianca_nome: e.target.value })}
          />
        </F>
        <F label="Idade">
          <input
            type="number"
            className="input"
            value={form.crianca_idade ?? ""}
            onChange={(e) =>
              setForm({ ...form, crianca_idade: e.target.value ? Number(e.target.value) : null })
            }
          />
        </F>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
          Assistente de IA
        </h2>
        <F label="Estilo de conversa (também molda a entonação da voz)">
          <select
            className="input"
            value={form.ai_style ?? "amigavel"}
            onChange={(e) => setForm({ ...form, ai_style: e.target.value })}
          >
            <option value="amigavel">Amigável — mais acolhedor</option>
            <option value="educativo">Educativo — mais calmo e didático</option>
            <option value="objetivo">Objetivo — mais direto e neutro</option>
          </select>
        </F>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
          Voz da assistente
        </h2>
        <F label="Tipo de voz">
          <select
            className="input"
            value={form.tts_voice ?? "feminina"}
            onChange={(e) => setForm({ ...form, tts_voice: e.target.value })}
          >
            <option value="feminina">Feminina</option>
            <option value="masculina">Masculina</option>
            <option value="neutra">Neutra</option>
          </select>
        </F>
        <F label={`Velocidade da fala (${Number(form.tts_speed ?? 1).toFixed(2)}x)`}>
          <input
            type="range"
            min={0.7}
            max={1.3}
            step={0.05}
            value={form.tts_speed ?? 1}
            onChange={(e) => setForm({ ...form, tts_speed: parseFloat(e.target.value) })}
            className="w-full"
          />
        </F>
        <F label={`Volume (${Math.round(Number(form.tts_volume ?? 1) * 100)}%)`}>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={form.tts_volume ?? 1}
            onChange={(e) => setForm({ ...form, tts_volume: parseFloat(e.target.value) })}
            className="w-full"
          />
        </F>
        <button
          type="button"
          onClick={previewVoice}
          disabled={previewing}
          className="flex w-full items-center justify-center gap-2 h-12 rounded-2xl bg-secondary text-secondary-foreground font-semibold disabled:opacity-60"
        >
          <Volume2 className="size-5" />
          {previewing ? "Reproduzindo..." : "Ouvir prévia da voz"}
        </button>
        <p className="text-xs text-muted-foreground">
          A voz é humanizada, calma e clara, pensada para conforto sensorial.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
          Acessibilidade
        </h2>
        <F label={`Tamanho da fonte (${(form.font_scale ?? 1).toString()})`}>
          <input
            type="range"
            min={0.85}
            max={1.4}
            step={0.05}
            value={form.font_scale ?? 1}
            onChange={(e) => setForm({ ...form, font_scale: parseFloat(e.target.value) })}
            className="w-full"
          />
        </F>
        <Toggle
          label="Reduzir animações"
          value={!!form.reduce_motion}
          onChange={(v) => setForm({ ...form, reduce_motion: v })}
        />
        <Toggle
          label="Baixo estímulo visual"
          value={!!form.low_stimulus}
          onChange={(v) => setForm({ ...form, low_stimulus: v })}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
          Segurança
        </h2>
        <F label="PIN de saída do modo criança (4 dígitos)">
          <input
            inputMode="numeric"
            maxLength={4}
            className="input"
            value={form.child_pin ?? ""}
            onChange={(e) => setForm({ ...form, child_pin: e.target.value })}
          />
        </F>
        <p className="text-xs text-muted-foreground">
          Autenticação em dois fatores e biometria estão em preparação.
        </p>
      </section>

      <button
        onClick={() => save.mutate()}
        disabled={save.isPending}
        className="w-full h-14 rounded-2xl bg-primary text-primary-foreground font-bold disabled:opacity-60"
      >
        {save.isPending ? "Salvando..." : "Salvar mudanças"}
      </button>

      <style>{`.input{width:100%;height:3rem;border-radius:1rem;background:var(--color-input);padding:0 1rem;font-size:1rem;color:var(--color-foreground);border:1px solid var(--color-border);outline:none}.input:focus{border-color:var(--color-primary)}`}</style>
    </div>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold">{label}</span>
      {children}
    </label>
  );
}

function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-card border border-border/60 p-4">
      <span className="font-semibold">{label}</span>
      <button
        onClick={() => onChange(!value)}
        className={`h-8 w-14 rounded-full ${value ? "bg-primary" : "bg-muted"}`}
        aria-label={label}
      >
        <span
          className={`block size-6 rounded-full bg-white transition ${value ? "translate-x-7" : "translate-x-1"}`}
        />
      </button>
    </div>
  );
}
