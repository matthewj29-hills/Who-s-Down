import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

type Props = {
  avatarUrl?: string | null;
  avatarColor?: string | null;
  fullName?: string | null;
  username?: string;
  className?: string;
};

/** Renders avatar with photo or colored initials fallback. */
export function ProfileAvatar({ avatarUrl, avatarColor, fullName, username, className }: Props) {
  const initials = fullName?.slice(0, 2)?.toUpperCase() || username?.slice(0, 2)?.toUpperCase() || "??";
  const bgStyle = avatarColor ? { backgroundColor: avatarColor } : undefined;

  return (
    <Avatar className={cn(className)}>
      {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
      <AvatarFallback className={cn(!avatarUrl && avatarColor && "text-white")} style={bgStyle}>
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
