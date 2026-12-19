import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { chromeIntentUrl, type InAppInfo } from "@/lib/inAppBrowser";

/**
 * Shown instead of the Google button inside Instagram, TikTok and similar
 * apps, where Google refuses to sign anyone in. Email still works here.
 */
export const InAppBrowserNotice = ({ info }: { info: InAppInfo }) => {
  const [href] = useState(() => window.location.href);
  const appName = info.app ?? "this app";

  useEffect(() => {
    window.posthog?.capture("auth_in_app_browser", { app: info.app ?? "other", os: info.os });
  }, [info.app, info.os]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(href);
      toast.success("Link copied. Paste it into Safari or Chrome.");
    } catch {
      toast.error("Couldn't copy. Press and hold the address bar to copy it.");
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-secondary/60 p-4 text-sm" role="note">
      <p className="font-semibold text-foreground">Google sign-in doesn't work inside {appName}.</p>
      <p className="mt-1 text-muted-foreground">
        Sign up with your email below, or open this page in your browser to use Google.
        {info.os === "ios" && " Tap the ••• or share icon, then Open in browser."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {info.os === "android" && (
          <Button asChild size="sm" className="rounded-full">
            <a href={chromeIntentUrl(href)}>
              <ExternalLink className="mr-1.5 h-4 w-4" aria-hidden="true" /> Open in Chrome
            </a>
          </Button>
        )}
        <Button type="button" size="sm" variant="outline" className="rounded-full" onClick={copyLink}>
          <Copy className="mr-1.5 h-4 w-4" aria-hidden="true" /> Copy link
        </Button>
      </div>
    </div>
  );
};
