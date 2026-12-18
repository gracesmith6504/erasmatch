import { useState } from "react";
import { Users } from "lucide-react";
import { Profile } from "@/types";
import { ParticipantsDialog } from "./ParticipantsDialog";

interface GroupParticipantsInfoProps {
  count: number;
  participants?: Profile[];
}

export const GroupParticipantsInfo = ({ count, participants = [] }: GroupParticipantsInfoProps) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className="flex items-center text-sm font-semibold text-[#19202C]/80 underline decoration-dotted underline-offset-2 transition-colors hover:text-[#19202C]"
        onClick={() => setOpen(true)}
      >
        <Users className="w-3 h-3 mr-1" aria-hidden="true" />
        {count} student{count !== 1 ? "s" : ""} in this group
      </button>
      <ParticipantsDialog
        open={open}
        onOpenChange={setOpen}
        participants={participants}
        title="Members in this group"
      />
    </>
  );
};
