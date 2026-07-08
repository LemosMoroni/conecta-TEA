# Espaço Calmo 🌿

Aplicativo web de apoio para crianças e adolescentes com **TEA (Transtorno do Espectro Autista)** e seus responsáveis. Oferece um "modo criança" acolhedor (chat com IA, registro de emoções, rotina visual e exercício de respiração guiada) e um "modo responsável" para acompanhamento (rotina, emoções registradas, localização e configurações de acessibilidade).

## Funcionalidades

**Modo criança** (`/crianca`)
- **Conversar** — chat com IA adaptado para TEA: linguagem simples, literal e paciente, sem ironia/sarcasmo, valida sentimentos, nunca substitui um adulto de confiança.
- **Como me sinto** — registro de emoções com emoji, intensidade e nota opcional.
- **Minha rotina** — próximos compromissos da semana, em formato visual.
- **Respirar** — exercício guiado de respiração (inspire/segure/solte).
- Leitura em voz alta (text-to-speech) com fallback para a síntese de voz do navegador.

**Modo responsável** (`/responsavel`)
- Painel com estatísticas (compromissos, emoções, mensagens).
- Gerenciar rotina/compromissos e ver emoções registradas pela criança.
- Compartilhamento de localização em tempo real e cadastro de locais seguros.
- Configurações: estilo da IA, voz/velocidade/volume do TTS, acessibilidade (fonte, animações, baixo estímulo) e PIN de saída do modo criança.

A troca entre os dois modos é protegida por um PIN de 4 dígitos definido pelo responsável.

## Stack

- [TanStack Start](https://tanstack.com/start) (React 19 + Vite + SSR) com roteamento por arquivos
- [Supabase](https://supabase.com) (Postgres + Auth + Row Level Security)
- [Anthropic Claude API](https://platform.claude.com) (`@anthropic-ai/sdk`) para o chat com IA
- Tailwind CSS v4
- Hospedado/sincronizado via [Lovable](https://lovable.dev)

## Pré-requisitos

- Node.js 20+
- Uma conta [Supabase](https://supabase.com) com o projeto já configurado (ver `supabase/migrations`)
- Uma chave de API da [Anthropic](https://console.anthropic.com)

## Configuração

1. Instale as dependências:
   ```sh
   npm install
   ```
2. Copie `.env.example` para `.env` e preencha as variáveis:
   ```sh
   cp .env.example .env
   ```
   | Variável | Descrição |
   | --- | --- |
   | `ANTHROPIC_API_KEY` | Chave da API da Anthropic, usada pelo chat (`claude-haiku-4-5`) |
   | `SUPABASE_URL` / `VITE_SUPABASE_URL` | URL do projeto Supabase |
   | `SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave pública (anon) do Supabase |
   | `SUPABASE_PROJECT_ID` / `VITE_SUPABASE_PROJECT_ID` | ID do projeto Supabase |

   > A separação `VITE_*` existe porque o Vite só expõe ao navegador variáveis com esse prefixo; as demais ficam restritas ao servidor. **Nunca** coloque a `ANTHROPIC_API_KEY` atrás de `VITE_`.

3. Rode as migrations em `supabase/migrations/` no seu projeto Supabase (via Supabase CLI ou painel SQL).
4. Inicie o servidor de desenvolvimento:
   ```sh
   npm run dev
   ```

## Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run preview` | Pré-visualiza o build de produção |
| `npm run lint` | ESLint |
| `npm run format` | Formata o código com Prettier |

## Estrutura do projeto

```
src/
  routes/            Rotas (file-based routing do TanStack Router)
    crianca.*         Telas do modo criança
    responsavel.*      Telas do modo responsável
  components/         Componentes compartilhados (navegação, troca de perfil)
  lib/                Server functions (chat, text-to-speech), contexto de auth, utilitários
  integrations/
    supabase/          Clients Supabase (browser, server, admin) e middleware de autenticação
    lovable/            Integração de login social via Lovable
supabase/
  migrations/          Schema do banco (tabelas, RLS)
```

## Segurança

- Todas as tabelas do Supabase têm **Row Level Security** habilitada, restringindo cada usuário aos seus próprios dados (`auth.uid()`).
- Server functions exigem um token Bearer válido do Supabase (`requireSupabaseAuth`), validado via `supabase.auth.getClaims`.
- O cliente com `service_role` (`client.server.ts`) nunca é exportado para o bundle do navegador — uso restrito a módulos `*.server.ts`.
- O PIN de saída do modo criança é um controle de UX (evita que a criança saia do modo sozinha), não um mecanismo de autenticação forte — a sessão real é sempre a do responsável autenticado no Supabase.
- Segredos (chaves de API) vivem em `.env`, que é ignorado pelo Git — nunca commite esse arquivo.

## Licença

Projeto privado.
