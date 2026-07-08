import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { sendChatMessage } from "@/lib/chat.functions";
import { synthesizeSpeech } from "@/lib/tts.functions";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Send, Volume2, Archive, History } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/crianca/chat")({
  component: ChatPage,
});

type Msg = { id?: string; role: "user" | "assistant"; content: string };

function ChatPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const send = useServerFn(sendChatMessage);
  const tts = useServerFn(synthesizeSpeech);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("chat_messages")
      .select("id, role, content")
      .eq("user_id", user.id)
      .is("archived_at", null)
      .order("created_at", { ascending: true })
      .limit(50)
      .then(({ data }) => {
        setMessages((data ?? []).filter((m) => m.role !== "system") as Msg[]);
      });
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: text }]);
    setSending(true);
    try {
      const { reply } = await send({ data: { message: text } });
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não consegui responder agora.");
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  async function speak(text: string, idx: number) {
    try {
      audioRef.current?.pause();
      if (speakingIdx === idx) {
        setSpeakingIdx(null);
        return;
      }
      setSpeakingIdx(idx);
      const { audio, mime } = await tts({ data: { text } });
      const el = new Audio(`data:${mime};base64,${audio}`);
      audioRef.current = el;
      if (user) {
        const { data: p } = await supabase
          .from("profiles")
          .select("tts_volume")
          .eq("id", user.id)
          .maybeSingle();
        el.volume = Math.max(0, Math.min(1, Number(p?.tts_volume ?? 1)));
      }
      el.onended = () => setSpeakingIdx((v) => (v === idx ? null : v));
      await el.play();
    } catch (e) {
      setSpeakingIdx(null);
      // Fallback para síntese do navegador se a IA falhar
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "pt-BR";
        u.rate = 0.95;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
      } else {
        toast.error(e instanceof Error ? e.message : "Não consegui reproduzir a voz.");
      }
    }
  }

  async function archiveConversation() {
    if (!user || messages.length === 0) return;
    if (!confirm("Apagar a conversa atual? Ela ficará salva no histórico.")) return;
    const { error } = await supabase
      .from("chat_messages")
      .update({ archived_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .is("archived_at", null);
    if (error) {
      toast.error("Não consegui apagar agora.");
      return;
    }
    setMessages([]);
    toast.success("Conversa guardada no histórico.");
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-start justify-between gap-3 px-6 pt-8 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-foreground">Conversar 🌿</h1>
          <p className="text-sm text-muted-foreground">
            Sou seu amigo virtual. Estou aqui com calma.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/crianca/historico"
            aria-label="Histórico de conversas"
            className="flex size-11 items-center justify-center rounded-2xl border border-border bg-card text-foreground"
          >
            <History className="size-5" />
          </Link>
          <button
            onClick={archiveConversation}
            disabled={messages.length === 0}
            aria-label="Apagar conversa"
            className="flex size-11 items-center justify-center rounded-2xl border border-border bg-card text-foreground disabled:opacity-40"
          >
            <Archive className="size-5" />
          </button>
        </div>
      </header>

      <div className="flex-1 space-y-3 px-4 pb-40">
        {messages.length === 0 && !sending && (
          <div className="mt-6 rounded-3xl bg-primary/10 p-5 text-center">
            <div className="text-4xl">👋</div>
            <p className="mt-2 text-foreground">
              Oi! Podemos conversar sobre qualquer coisa. O que você quer me contar?
            </p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] ${
                m.role === "user"
                  ? "rounded-3xl rounded-br-md bg-primary text-primary-foreground px-4 py-3"
                  : "rounded-3xl rounded-bl-md bg-secondary text-secondary-foreground px-4 py-3"
              }`}
            >
              <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
              {m.role === "assistant" && (
                <button
                  onClick={() => speak(m.content, i)}
                  aria-label={speakingIdx === i ? "Parar" : "Ouvir mensagem"}
                  className="mt-2 inline-flex items-center gap-1 text-xs opacity-70"
                >
                  <Volume2 className="size-3.5" /> Ouvir
                </button>
              )}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="rounded-3xl rounded-bl-md bg-secondary px-4 py-3">
              <span className="inline-flex gap-1" aria-label="Digitando">
                <span className="size-2 animate-pulse rounded-full bg-muted-foreground" />
                <span className="size-2 animate-pulse rounded-full bg-muted-foreground [animation-delay:150ms]" />
                <span className="size-2 animate-pulse rounded-full bg-muted-foreground [animation-delay:300ms]" />
              </span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="fixed inset-x-0 bottom-20 z-30 mx-auto max-w-md px-4">
        <div className="flex items-end gap-2 rounded-3xl border border-border bg-card p-2 shadow-sm">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend(e as unknown as React.FormEvent);
              }
            }}
            rows={1}
            placeholder="Escreva aqui..."
            className="max-h-32 flex-1 resize-none bg-transparent px-3 py-2 text-base outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Enviar"
            className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground disabled:opacity-40"
          >
            <Send className="size-5" />
          </button>
        </div>
      </form>
    </div>
  );
}
