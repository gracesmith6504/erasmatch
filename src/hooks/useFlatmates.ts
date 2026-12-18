import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { draftToRow, type FlatmateDraft, type FlatmateListing, type FlatmateMatch, type FlatmateStatus } from "@/lib/flatmates";

const KEYS = {
  mine: (uid: string | null) => ["flatmates", "mine", uid] as const,
  matches: (uid: string | null) => ["flatmates", "matches", uid] as const,
  count: (uid: string | null, city: string | null | undefined) => ["flatmates", "count", uid, city ?? ""] as const,
  key: (city: string) => ["flatmates", "citykey", city] as const,
  flags: (uid: string | null, ids: string) => ["flatmates", "flags", uid, ids] as const,
  listing: (uid: string | null, other: string | undefined) => ["flatmates", "listing", uid, other] as const,
};

/** Turn a database error into something a student can act on. */
export function flatmateErrorMessage(err: unknown): string {
  const msg = (err as { message?: string } | null)?.message ?? "";
  if (/once a day/i.test(msg)) return msg;
  if (/erasmus city/i.test(msg)) return "Add your Erasmus city to your profile first.";
  if (/no longer exists|don't have a flatmate search/i.test(msg)) return "Your flatmate search no longer exists. Start a new one below.";
  if (/flatmate_dates_chk/.test(msg)) return "Check your dates: leaving must be after moving in.";
  if (/flatmate_budget_chk/.test(msg)) return "Pick a rent between €100 and €3,000.";
  if (/flatmate_adult_chk/.test(msg)) return "You need to be 18 or older to use flatmate search.";
  if (/failed to fetch|network/i.test(msg)) return "You seem to be offline. Try again in a moment.";
  return "Something went wrong saving your search. Please try again.";
}

export function useMyFlatmateListing() {
  const { currentUserId } = useAuth();
  return useQuery({
    queryKey: KEYS.mine(currentUserId),
    enabled: !!currentUserId,
    staleTime: 30_000,
    queryFn: async (): Promise<FlatmateListing | null> => {
      const { data, error } = await supabase
        .from("flatmate_listings")
        .select("*")
        .eq("user_id", currentUserId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useFlatmateMatches(enabled: boolean) {
  const { currentUserId } = useAuth();
  return useQuery({
    queryKey: KEYS.matches(currentUserId),
    enabled: !!currentUserId && enabled,
    staleTime: 30_000,
    queryFn: async (): Promise<FlatmateMatch[]> => {
      const { data, error } = await supabase.rpc("get_flatmate_matches");
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** People openly looking in my city (a floor; used before I start a search). */
export function useFlatmateCityCount(city: string | null | undefined) {
  const { currentUserId } = useAuth();
  return useQuery({
    queryKey: KEYS.count(currentUserId, city),
    enabled: !!currentUserId && !!city,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<number> => {
      const { data, error } = await supabase.rpc("get_flatmate_city_count");
      if (error) throw error;
      return data ?? 0;
    },
  });
}

/** Which of these users have a flatmate search I'm allowed to see. */
export function useFlatmateFlags(ids: string[]) {
  const { currentUserId } = useAuth();
  const sorted = [...new Set(ids)].sort().slice(0, 300);
  const key = sorted.join(",");
  return useQuery({
    queryKey: KEYS.flags(currentUserId, key),
    enabled: !!currentUserId && sorted.length > 0,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<Set<string>> => {
      const { data, error } = await supabase.rpc("get_flatmate_flags", { p_ids: sorted });
      if (error) throw error;
      return new Set((data ?? []) as string[]);
    },
  });
}

export function useFlatmateListingFor(userId: string | undefined, enabled: boolean) {
  const { currentUserId } = useAuth();
  return useQuery({
    queryKey: KEYS.listing(currentUserId, userId),
    enabled: !!currentUserId && !!userId && enabled && userId !== currentUserId,
    staleTime: 60_000,
    queryFn: async (): Promise<FlatmateMatch | null> => {
      const { data, error } = await supabase.rpc("get_flatmate_listing", { p_user: userId! });
      if (error) throw error;
      return data?.[0] ?? null;
    },
  });
}

/** The database's city key for a city name (same alias rules as the search). */
export function useFlatmateCityKey(city: string | null | undefined) {
  return useQuery({
    queryKey: KEYS.key(city ?? ""),
    enabled: !!city,
    staleTime: Infinity,
    queryFn: async (): Promise<string> => {
      const { data, error } = await supabase.rpc("flatmate_city_key", { t: city! });
      if (error) throw error;
      return data ?? "";
    },
  });
}

/** PostgREST reports success when RLS or a delete elsewhere left 0 rows to update. */
function assertUpdated(rows: unknown[] | null) {
  if (!rows || rows.length === 0) throw new Error("Your flatmate search no longer exists");
}

function useInvalidateFlatmates() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["flatmates"] });
}

export function useSaveFlatmateListing() {
  const { currentUserId } = useAuth();
  const invalidate = useInvalidateFlatmates();
  return useMutation({
    mutationFn: async ({ draft, isNew }: { draft: FlatmateDraft; isNew: boolean }) => {
      const row = draftToRow(currentUserId!, draft);
      const query = isNew
        ? supabase.from("flatmate_listings").insert({ ...row, status: "looking" }).select("user_id")
        : supabase.from("flatmate_listings").update(row).eq("user_id", currentUserId!).select("user_id");
      const { data, error } = await query;
      if (error) throw error;
      assertUpdated(data);
    },
    onSuccess: invalidate,
    onError: invalidate,
  });
}

export function useSetFlatmateStatus() {
  const { currentUserId } = useAuth();
  const invalidate = useInvalidateFlatmates();
  return useMutation({
    mutationFn: async (status: FlatmateStatus) => {
      const { data, error } = await supabase
        .from("flatmate_listings")
        .update({ status })
        .eq("user_id", currentUserId!)
        .select("user_id");
      if (error) throw error;
      assertUpdated(data);
    },
    onSuccess: invalidate,
  });
}

/** Move the search to the city now on the profile. Keeps its status. */
export function useMoveFlatmateListing() {
  const invalidate = useInvalidateFlatmates();
  return useMutation({
    mutationFn: async (): Promise<string> => {
      const { data, error } = await supabase.rpc("move_flatmate_search");
      if (error) throw error;
      return data;
    },
    onSuccess: invalidate,
    onError: invalidate,
  });
}

export function useDeleteFlatmateListing() {
  const { currentUserId } = useAuth();
  const invalidate = useInvalidateFlatmates();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("flatmate_listings").delete().eq("user_id", currentUserId!);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}
