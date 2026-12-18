import { fallbackColour } from "@/lib/avatarColour";
import React, { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { differenceInDays } from "date-fns";
import { transformAvatarUrl } from "@/lib/avatar";

interface StudentAvatarProps {
  avatarUrl: string | null;
  name: string | null;
  className?: string;
  lastActiveAt?: string | null;
  priority?: boolean;
}

const StudentAvatar = ({ avatarUrl, name, className = "", lastActiveAt, priority = false }: StudentAvatarProps) => {
  const [imgError, setImgError] = useState(false);
  const avatarSrc = imgError ? undefined : transformAvatarUrl(avatarUrl);

  const getInitials = (name: string | null) => {
    if (!name) return "?";
    return name.split(" ").map((n) => n[0]).join("").toUpperCase().substring(0, 2);
  };

  const isActive = lastActiveAt
    ? differenceInDays(new Date(), new Date(lastActiveAt)) <= 21
    : false;

  return (
    <div className="relative inline-block w-fit">
      <Avatar className={`${className} border-4 border-card shadow-soft transition-transform duration-300 group-hover:scale-105`}>
        {avatarSrc ? (
          <img
            key={avatarSrc}
            src={avatarSrc}
            alt={name || "Student profile photo"}
            className="aspect-square h-full w-full object-cover"
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            onError={() => setImgError(true)}
          />
        ) : (
          <AvatarFallback className={`text-2xl font-bold sm:text-3xl ${fallbackColour(name)}`}>
            {getInitials(name)}
          </AvatarFallback>
        )}
      </Avatar>
      {isActive && (
        <span className="absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full border-2 border-card bg-green-500" role="img" aria-label="Active recently" />
      )}
    </div>
  );
};

export default StudentAvatar;