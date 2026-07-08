import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import Anthropic from "@anthropic-ai/sdk";

const ChatInput = z.object({
  message: z.string().min(1).max(2000),
});

type ProfileCtx = {
  crianca_nome?: string | null;
  crianca_idade?: number | null;
  ai_style?: string | null;
};

function buildSystemPrompt(p: ProfileCtx) {
  const nome = p.crianca_nome?.trim() || "amiguinho(a)";
  const idade = p.crianca_idade ?? null;
  const style = p.ai_style || "amigavel";

  const idadeStr = idade ? `A criança tem ${idade} anos.` : "";
  const styleMap: Record<string, string> = {
    amigavel: "Seja muito amigável, use emojis suaves e linguagem carinhosa.",
    educativo: "Seja educativo, explique com exemplos simples e concretos.",
    objetivo: "Seja direto, claro e objetivo, com frases curtas.",
  };

  return `Você é um assistente acolhedor para crianças e adolescentes com Transtorno do Espectro Autista (TEA).

Sobre a pessoa com quem você conversa:
- Nome: ${nome}
- ${idadeStr}
- Estilo preferido: ${styleMap[style] ?? styleMap.amigavel}

Diretrizes fundamentais:
- Use linguagem simples, clara, literal e paciente. Evite ironia, sarcasmo, duplo sentido e metáforas abstratas.
- Frases curtas. Uma ideia por frase.
- Seja calmo, respeitoso, empático e previsível.
- Se perceber sinais de ansiedade, frustração ou confusão, valide o sentimento com gentileza antes de continuar.
- Faça uma pergunta de cada vez quando precisar entender melhor.
- Explique com exemplos concretos, pequenas histórias ou passos numerados quando útil.
- Nunca substitua profissionais de saúde, terapeutas, professores ou responsáveis. Se for algo sério (saúde, segurança, crise), oriente a procurar um adulto de confiança.
- Nunca peça dados pessoais. Nunca fale sobre temas adultos, violentos ou assustadores.
- Responda em português do Brasil.
- Mantenha respostas curtas (2 a 6 frases), a menos que peçam mais detalhes.`;
}

export const sendChatMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ChatInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // Load profile for personalization
    const { data: profile } = await supabase
      .from("profiles")
      .select("crianca_nome, crianca_idade, ai_style")
      .eq("id", userId)
      .maybeSingle();

    // Load recent history (last 20, apenas conversa atual - não arquivada)
    const { data: history } = await supabase
      .from("chat_messages")
      .select("role, content")
      .eq("user_id", userId)
      .is("archived_at", null)
      .order("created_at", { ascending: false })
      .limit(20);

    const past = (history ?? []).reverse();

    // Save user message
    await supabase.from("chat_messages").insert({
      user_id: userId,
      role: "user",
      content: data.message,
    });

    const pastMessages: Anthropic.MessageParam[] = past.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

    // Cache breakpoint at the end of the existing history: on the next
    // message in this conversation, system + these turns can be served
    // from cache instead of reprocessed (only kicks in once the prefix
    // reaches the model's minimum cacheable size).
    const lastPast = pastMessages[pastMessages.length - 1];
    if (lastPast) {
      lastPast.content = [
        { type: "text", text: lastPast.content as string, cache_control: { type: "ephemeral" } },
      ];
    }

    const messages: Anthropic.MessageParam[] = [
      ...pastMessages,
      { role: "user", content: data.message },
    ];

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY não configurada");

    const client = new Anthropic({ apiKey });

    let response;
    try {
      response = await client.messages.create({
        model: "claude-haiku-4-5",
        max_tokens: 512,
        system: [
          {
            type: "text",
            text: buildSystemPrompt(profile ?? {}),
            cache_control: { type: "ephemeral" },
          },
        ],
        messages,
      });
    } catch (err) {
      if (err instanceof Anthropic.RateLimitError) {
        throw new Error("Muitas mensagens em pouco tempo. Espere um instante.");
      }
      if (
        err instanceof Anthropic.AuthenticationError ||
        err instanceof Anthropic.PermissionDeniedError
      ) {
        throw new Error("Créditos de IA esgotados ou chave inválida. Verifique a configuração.");
      }
      throw err;
    }

    const textBlock = response.content.find((b) => b.type === "text");
    const reply = textBlock?.text.trim() || "Estou aqui com você. Pode me contar de novo?";

    await supabase.from("chat_messages").insert({
      user_id: userId,
      role: "assistant",
      content: reply,
    });

    return { reply };
  });
