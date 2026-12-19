import { openCookieSettings } from "@/components/CookieConsent";
import { fallbackColour } from "@/lib/avatarColour";
import { ProfileProvider } from "@/components/profile/context/ProfileProvider";
import { PageTitle } from "@/components/PageTitle";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { DeleteAccountDialog } from "@/components/profile/DeleteAccountDialog";
import { DataExportDialog } from "@/components/profile/DataExportDialog";
import { useAuth } from "@/contexts/AuthContext";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { UserCog, ShieldCheck, Eye, MessageSquare, Loader2, Share2, ChevronDown } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { transformAvatarUrl } from "@/lib/avatar";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useProfileViewers } from "@/hooks/useProfileViewers";
import { useNavigate } from "react-router-dom";
import { ShareModal } from "@/components/share/ShareModal";

const Profile = () => {
  const { currentUserId, currentUserProfile, handleProfileUpdate, refreshProfile } = useAuth();
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [showShareModal, setShowShareModal] = useState(false);
  const { viewers, isLoading: isLoadingViewers } = useProfileViewers(currentUserId);
  const navigate = useNavigate();

  const refCode = currentUserProfile?.ref_code || "";
  const shareLink = `https://www.erasmatch.com/?ref=${refCode}`;

  useEffect(() => {
    if (currentUserProfile) {
      setEmailNotifications(currentUserProfile.email_notifications !== false);
    }
  }, [currentUserProfile]);

  const handleToggleEmailNotifications = async (checked: boolean) => {
    setEmailNotifications(checked);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ email_notifications: checked } as any)
        .eq('id', currentUserId);
      if (error) throw error;
      await refreshProfile();
      toast.success(checked ? "Email notifications on" : "Email notifications off");
    } catch (err: any) {
      setEmailNotifications(!checked);
      toast.error("Couldn't save that. Try again in a moment.");
    }
  };

  return (
    <>
      <PageTitle title={"Your profile | ErasMatch"} />
    <Tabs defaultValue="edit" className="min-h-screen w-full bg-background">
      {/* Navy header band */}
      <header className="relative overflow-hidden bg-[#19202C] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#2F5AE3]" />
        <div className="relative mx-auto max-w-3xl px-4 pb-20 pt-6 sm:px-6 sm:pt-10 lg:px-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h1 className="font-display text-[2.2rem] font-extrabold leading-[1.03] tracking-[-0.035em] sm:text-5xl">
              Your profile
            </h1>
            {refCode && (
              <Button
                size="sm"
                className="h-10 gap-1.5 rounded-full bg-[#F6C945] px-4 font-bold text-[#19202C] hover:bg-[#F6C945]/90"
                onClick={() => setShowShareModal(true)}
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                Invite friends
              </Button>
            )}
          </div>
          <p className="mt-2 max-w-lg text-base text-white/90">Keep it up to date so people going to your city can find you.</p>
          <TabsList className="mt-5 h-auto w-full rounded-full bg-white/10 p-1 sm:w-auto">
            <TabsTrigger
              value="edit"
              className="h-10 flex-1 gap-2 rounded-full px-5 text-[15px] font-bold text-white data-[state=active]:bg-white data-[state=active]:text-[#19202C] sm:flex-none"
            >
              <UserCog className="h-4 w-4" aria-hidden="true" />
              Edit profile
            </TabsTrigger>
            <TabsTrigger
              value="privacy"
              className="h-10 flex-1 gap-2 rounded-full px-5 text-[15px] font-bold text-white data-[state=active]:bg-white data-[state=active]:text-[#19202C] sm:flex-none"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Privacy and data
            </TabsTrigger>
          </TabsList>
        </div>
      </header>

      <div className="relative mx-auto -mt-14 max-w-3xl px-4 pb-10 sm:px-6 lg:px-8">
        <div className="rounded-[28px] bg-card p-5 shadow-[0_30px_60px_-34px_rgba(25,32,44,0.45)] ring-1 ring-border/70 sm:p-8">
            <TabsContent value="edit">
              {/* Who viewed your profile */}
              <Collapsible className="mb-8 rounded-[20px] bg-[#E8EEFD] dark:bg-[#2F5AE3]/15">
                <CollapsibleTrigger className="group flex w-full items-center justify-between gap-2 p-4 text-left">
                  <div className="flex items-center gap-2 min-w-0">
                    <Eye className="h-4 w-4 shrink-0 text-[#2F5AE3] dark:text-[#8AA6FF]" aria-hidden="true" />
                    <h2 className="truncate text-[15px] font-bold text-foreground">
                      Who viewed your profile
                      {!isLoadingViewers && viewers.length > 0 && (
                        <span className="ml-2 text-xs font-normal text-foreground/70">({viewers.length})</span>
                      )}
                    </h2>
                  </div>
                  <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
                </CollapsibleTrigger>
                <CollapsibleContent className="px-4 pb-4">
                  {isLoadingViewers ? (
                    <div className="flex items-center justify-center py-6">
                      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    </div>
                  ) : viewers.length === 0 ? (
                    <p className="py-3 text-sm text-foreground/70">No profile views yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {viewers.map(({ profile: viewer, viewedAt }) => (
                        <div key={viewer.id} className="flex items-center justify-between gap-3 rounded-2xl bg-card p-3 ring-1 ring-border/70">
                          <button
                            type="button"
                            className="flex min-w-0 items-center gap-3 text-left"
                            onClick={() => navigate(`/profile/${viewer.id}`)}
                          >
                            <Avatar className="h-10 w-10 shrink-0">
                              <AvatarImage src={transformAvatarUrl(viewer.avatar_url, 40)} alt={viewer.name || "User"} loading="lazy" decoding="async" />
                              <AvatarFallback className={`text-sm font-bold ${fallbackColour(viewer.name)}`}>
                                {viewer.name ? viewer.name.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2) : "?"}
                              </AvatarFallback>
                            </Avatar>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-bold text-foreground">{viewer.name || "Anonymous"}</span>
                              {viewer.home_university && (
                                <span className="block truncate text-xs text-muted-foreground">{viewer.home_university}</span>
                              )}
                            </span>
                          </button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-9 shrink-0 gap-1.5 rounded-full border-0 bg-[#2F5AE3] font-bold text-white hover:bg-[#2F5AE3]/90 hover:text-white"
                            onClick={() => navigate(`/messages?user=${viewer.id}`)}
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            Message
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CollapsibleContent>
              </Collapsible>

              <ProfileProvider
                profile={currentUserProfile}
                onProfileUpdate={handleProfileUpdate}
              >
                <ProfileForm />
              </ProfileProvider>
            </TabsContent>

            <TabsContent value="privacy">
              <div className="space-y-6">
                <div>
                  <h2 className="mb-1 font-display text-xl font-extrabold text-foreground">Notifications</h2>
                  <p className="text-sm text-muted-foreground mb-4">Manage how you receive updates.</p>
                  <div className="flex items-center justify-between rounded-[20px] bg-secondary/60 p-4">
                    <div className="space-y-0.5">
                      <Label htmlFor="email-notifications" className="text-sm font-medium text-foreground">
                        Emails from ErasMatch
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        New messages, unread reminders and a tips email before you arrive
                      </p>
                    </div>
                    <Switch
                      id="email-notifications"
                      checked={emailNotifications}
                      onCheckedChange={handleToggleEmailNotifications}
                    />
                  </div>
                </div>

                <div>
                  <h2 className="mb-1 font-display text-xl font-extrabold text-foreground">Cookies</h2>
                  <p className="text-sm text-muted-foreground mb-4">Choose whether we can use analytics cookies. You can change this any time.</p>
                  <Button type="button" variant="outline" className="h-11 rounded-full border-2 px-5 font-bold" onClick={openCookieSettings}>
                    Cookie settings
                  </Button>
                </div>

                <div>
                  <h2 className="mb-1 font-display text-xl font-extrabold text-foreground">Your data</h2>
                  <p className="text-sm text-muted-foreground mb-4">Download or delete your data at any time.</p>
                  <div className="space-y-3">
                    <DataExportDialog userId={currentUserId} />
                    <DeleteAccountDialog userId={currentUserId} />
                  </div>
                </div>

                <p className="text-sm text-muted-foreground pt-2">
                  The download includes your profile, messages and flatmate search. For anything else we hold about you,
                  email erasmatchbusiness@gmail.com. See the Privacy Policy for details.
                </p>
              </div>
            </TabsContent>
        </div>
      </div>
    </Tabs>

    <ShareModal
      isOpen={showShareModal}
      onClose={() => setShowShareModal(false)}
      city={currentUserProfile?.city || undefined}
      link={shareLink}
    />
    </>
  );
};

export default Profile;
