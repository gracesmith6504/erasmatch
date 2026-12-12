import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { uniqueChannelName } from "@/lib/realtimeChannel";
import { fetchAll } from "@/lib/fetchAll";
import { Message } from "@/types";
import { useEffect } from "react";


/**
 * Lazily fetches direct messages for the current user.
 * Only runs when the Messages page mounts.
 */
export function useDirectMessages(currentUserId: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery<Message[]>({
    queryKey: ["direct-messages", currentUserId],
    queryFn: async () => {
      if (!currentUserId) return [];

      // All of the user's DMs, paged. A flat .limit(200) dropped whole
      // conversations (and older history) for anyone with 200+ messages.
      // Heaviest inbox is ~250 messages (Dec 2026), so this is one page of data
      // (plus an empty page to confirm the end); move to a per-thread RPC if
      // inboxes get much bigger.
      const data = await fetchAll((from, to) =>
        supabase
          .from("messages")
          .select("id, sender_id, receiver_id, content, created_at, read_by")
          .or(`sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(from, to)
      );
      return data as Message[];
    },
    enabled: !!currentUserId,
    staleTime: 30_000, // 30s — realtime subscription handles new messages
  });

  // Subscribe to realtime changes and invalidate the cache
  useEffect(() => {
    if (!currentUserId) return;

    const channelName = uniqueChannelName(`dm-list-${currentUserId}`);

    const invalidate = () => {
      queryClient.invalidateQueries({ queryKey: ["direct-messages", currentUserId] });
    };

    let channel: ReturnType<typeof supabase.channel> | null = null;

    try {
      channel = supabase
        .channel(channelName)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "messages", filter: `receiver_id=eq.${currentUserId}` },
          invalidate
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "messages", filter: `sender_id=eq.${currentUserId}` },
          invalidate
        )
        .subscribe();
    } catch (err) {
      console.warn("DM realtime subscription failed:", err);
    }

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [currentUserId, queryClient]);

  return query;
}
