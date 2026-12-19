import { supabase } from "@/integrations/supabase/client";
import type { TablesUpdate } from "@/integrations/supabase/types";
import type { Profile } from "@/types";
import { clearPendingRef, getPendingRef } from "@/lib/pendingSignup";

/**
 * Fills in what a brand-new account still needs. Email signups get this from
 * the handle_new_user trigger; Google signups don't, so it runs here once the
 * profile has loaded. Consent is recorded because the Google button sits
 * directly above the consent notice on both auth tabs.
 * Returns the profile with the saved values merged in.
 */
export async function finishNewUserSetup(profile: Profile): Promise<Profile> {
  const updates: TablesUpdate<"profiles"> = {};

  if (!profile.privacy_consent_at) updates.privacy_consent_at = new Date().toISOString();

  if (!profile.ref_code) {
    const { generateUniqueRefCode } = await import("@/utils/refCodeGenerator");
    updates.ref_code = await generateUniqueRefCode(profile.name || "");
  }

  const pendingRef = getPendingRef();
  if (pendingRef) {
    // invited_by can only be set once and never to your own code; skipping it
    // here keeps the rest of the update from being rejected with it.
    const ownCode = updates.ref_code ?? profile.ref_code;
    if (!profile.invited_by && pendingRef !== ownCode) updates.invited_by = pendingRef;
    clearPendingRef();
  }

  if (Object.keys(updates).length === 0) return profile;

  const { error } = await supabase.from("profiles").update(updates).eq("id", profile.id);
  if (error) {
    console.error("New user setup failed:", error.message);
    return profile;
  }
  return { ...profile, ...updates } as Profile;
}
