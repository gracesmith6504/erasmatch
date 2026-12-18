import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";
import ConnectModal from "@/components/student/ConnectModal";
import { useAuth } from "@/contexts/AuthContext";
import { isPastSemester } from "@/lib/semesterParsing";

function buildAlumniNote(city?: string | null, university?: string | null) {
  if (city) return `Hey! Saw you went to ${city}. Any tips?`;
  if (university) return `Hey! Saw you studied at ${university}. Any tips?`;
  return `Hey! Saw you've already done your Erasmus. Any tips?`;
}

interface StudentCardActionsProps {
  studentId: string;
  studentName: string;
  studentCity?: string | null;
  studentUniversity?: string | null;
  studentAvatarUrl?: string | null;
  studentSemester?: string | null;
  studentLastActiveAt?: string | null;
  initialNote?: string;
}

const StudentCardActions: React.FC<StudentCardActionsProps> = ({
  studentId,
  studentName,
  studentCity,
  studentUniversity,
  studentAvatarUrl,
  studentSemester,
  studentLastActiveAt,
  initialNote,
}) => {
  const { currentUserProfile } = useAuth();
  const [connectOpen, setConnectOpen] = useState(false);

  const sharedCity =
    currentUserProfile?.city && studentCity && currentUserProfile.city === studentCity
      ? studentCity
      : null;

  const sharedUniversity =
    currentUserProfile?.university && studentUniversity && currentUserProfile.university === studentUniversity
      ? studentUniversity
      : null;

  const handleConnectClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (typeof window !== "undefined" && window.posthog) {
      window.posthog.capture("message_button_clicked");
    }
    setConnectOpen(true);
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="relative z-10 h-11 w-full rounded-full border-0 bg-[#2F5AE3] text-[15px] font-bold text-white transition-colors hover:bg-[#2F5AE3]/90 hover:text-white"
        onClick={handleConnectClick}
      >
        <MessageCircle className="mr-1.5 h-4 w-4" aria-hidden="true" /> Message
      </Button>

      <ConnectModal
        open={connectOpen}
        onOpenChange={setConnectOpen}
        studentId={studentId}
        studentName={studentName}
        studentAvatarUrl={studentAvatarUrl}
        studentCity={studentCity}
        studentSemester={studentSemester}
        studentLastActiveAt={studentLastActiveAt}
        sharedCity={sharedCity}
        sharedUniversity={sharedUniversity}
        initialNote={initialNote ?? (isPastSemester(studentSemester) ? buildAlumniNote(studentCity, studentUniversity) : undefined)}
      />
    </>
  );
};

export default StudentCardActions;

