import { useEffect, useState } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ShieldAlert, Ban } from "lucide-react";
import { cn } from "@/lib/utils";

export type ReportReason = "harassment" | "sexual" | "spam" | "underage" | "other";

const REASONS: { value: ReportReason; label: string }[] = [
  { value: "sexual", label: "Creepy or sexual messages" },
  { value: "harassment", label: "Harassment or threats" },
  { value: "spam", label: "Spam, scam or fake account" },
  { value: "underage", label: "Seems under 18" },
  { value: "other", label: "Something else" },
];

interface BlockUserDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  userName: string;
  /** Which screen to open on: plain block, or straight to the report form. */
  mode?: "block" | "report";
  onBlock: () => void;
  onReport: (reason: ReportReason, details: string) => void;
}

export const BlockUserDialog = ({
  isOpen,
  onOpenChange,
  userName,
  mode = "block",
  onBlock,
  onReport,
}: BlockUserDialogProps) => {
  const [showReport, setShowReport] = useState(mode === "report");
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");

  // Reset every time the dialog opens, on the screen that was asked for.
  useEffect(() => {
    if (isOpen) {
      setShowReport(mode === "report");
      setReason(null);
      setDetails("");
    }
  }, [isOpen, mode]);

  const close = () => onOpenChange(false);

  const handleBlock = () => {
    onBlock();
    close();
  };

  const handleReport = () => {
    if (!reason) return;
    onReport(reason, details.trim());
    close();
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{showReport ? `Report ${userName}` : "Block user"}</AlertDialogTitle>
          <AlertDialogDescription>
            {showReport
              ? "What's wrong? We'll review it, and we'll also block them for you. They won't know you reported them."
              : `Block ${userName}? They won't be able to message you, see your profile, or appear in your student list. They won't be told.`}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {showReport && (
          <div className="space-y-3">
            <div className="flex flex-col gap-2" role="radiogroup" aria-label="Reason">
              {REASONS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  role="radio"
                  aria-checked={reason === r.value}
                  onClick={() => setReason(r.value)}
                  className={cn(
                    "text-left text-sm rounded-lg border px-3 py-2.5 transition-colors",
                    reason === r.value
                      ? "border-destructive bg-destructive/10 text-foreground font-medium"
                      : "border-border hover:bg-muted"
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <Textarea
              placeholder="Anything else we should know? (optional)"
              value={details}
              onChange={(e) => setDetails(e.target.value.slice(0, 1000))}
              className="min-h-[70px]"
            />
          </div>
        )}

        <AlertDialogFooter className="flex-col sm:flex-row gap-2">
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          {showReport ? (
            <Button
              variant="destructive"
              onClick={handleReport}
              disabled={!reason}
              className="flex items-center gap-2"
            >
              <ShieldAlert className="h-4 w-4" />
              Report and block
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={() => setShowReport(true)}
                className="flex items-center gap-2 text-destructive border-destructive/30 hover:bg-destructive/10"
              >
                <ShieldAlert className="h-4 w-4" />
                Report instead
              </Button>
              <Button variant="destructive" onClick={handleBlock} className="flex items-center gap-2">
                <Ban className="h-4 w-4" />
                Block
              </Button>
            </>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
