import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const Input = z.object({
  text: z.string().min(1).max(2000),
  voice: z.enum(["feminina", "masculina", "neutra"]).optional(),
  speed: z.number().min(0.5).max(1.5).optional(),
  style: z.enum(["amigavel", "educativo", "objetivo"]).optional(),
});

const VOICE_MAP: Record<string, string> = {
  feminina: "shimmer",
  masculina: "onyx",
  neutra: "sage",
};

const STYLE_INSTRUCTIONS: Record<string, string> = {
  amigavel:
    "Fale com tom caloroso, acolhedor e amigável, com entonação suave e expressiva, como quem conversa com carinho com uma criança.",
  educativo:
    "Fale com tom calmo, claro e didático, com pausas confortáveis, como um professor gentil explicando com paciência.",
  objetivo:
    "Fale de forma calma, clara e direta, com frases curtas e entonação neutra, sem pressa, adequada para crianças que preferem menos estímulo.",
};

export const synthesizeSpeech = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    let voice: string = data.voice ?? "feminina";
    let speed = data.speed ?? 1;
    let style: string = data.style ?? "amigavel";

    if (!data.voice || !data.speed || !data.style) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("tts_voice, tts_speed, ai_style")
        .eq("id", userId)
        .maybeSingle();
      if (!data.voice && profile?.tts_voice) voice = profile.tts_voice;
      if (!data.speed && profile?.tts_speed) speed = Number(profile.tts_speed) || 1;
      if (!data.style && profile?.ai_style) style = profile.ai_style;
    }

    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("LOVABLE_API_KEY não configurada");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-4o-mini-tts",
        input: data.text,
        voice: VOICE_MAP[voice] ?? "shimmer",
        instructions: STYLE_INSTRUCTIONS[style] ?? STYLE_INSTRUCTIONS.amigavel,
        speed: Math.max(0.5, Math.min(1.5, speed)),
        response_format: "mp3",
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      if (res.status === 429) throw new Error("Muitas requisições de voz. Aguarde um pouco.");
      if (res.status === 402) throw new Error("Créditos de IA esgotados.");
      throw new Error(`Falha na síntese de voz: ${text.slice(0, 200)}`);
    }

    const buffer = await res.arrayBuffer();
    const base64 = Buffer.from(buffer).toString("base64");
    return { audio: base64, mime: "audio/mpeg" };
  });
