-- Send the unread-message reminder after 24 hours instead of 48. Half of all
-- replies arrive within ~4 hours and a quarter take over a day, so a 24 h
-- reminder catches people while the conversation is still fresh. Each message
-- is still reminded about at most once (message_nudge_log).
UPDATE public.nudge_config SET delay_hours = 24 WHERE id = 1;
