ALTER TABLE public.chat_messages ADD COLUMN archived_at timestamptz;
CREATE INDEX IF NOT EXISTS chat_messages_user_archived_idx ON public.chat_messages(user_id, archived_at, created_at);