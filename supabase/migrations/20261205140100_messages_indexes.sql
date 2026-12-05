-- Direct messages are always looked up by sender or receiver (inbox, unread
-- count every 30 s, conversation view), but messages only had its primary key
-- index. Production stats: 168k sequential scans vs 17k index scans on this
-- table. Small today (~1.9k rows), but every new message makes these reads
-- slower; these indexes keep them constant-time as the table grows.
CREATE INDEX IF NOT EXISTS messages_receiver_created_idx
  ON public.messages (receiver_id, created_at DESC);
CREATE INDEX IF NOT EXISTS messages_sender_created_idx
  ON public.messages (sender_id, created_at DESC);
