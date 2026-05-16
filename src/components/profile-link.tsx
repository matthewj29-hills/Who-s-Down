import Link from "next/link";
import { ReputationBadge } from "@/components/reputation-badge";
import { cn } from "@/lib/utils";

type Props = {
  username: string;
  displayName: string;
  reputationScore?: number | null;
  className?: string;
  badgeClassName?: string;
  showBadge?: boolean;
};

/** Links to profile with optional reputation badge. Use wherever a person's name appears. */
export function ProfileLink({
  username,
  displayName,
  reputationScore,
  className,
  badgeClassName,
  showBadge = true,
}: Props) {
  const href = `/profile/${encodeURIComponent(username)}`;
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1.5", className)}>
      <Link
        href={href}
        className="font-medium text-foreground underline-offset-4 hover:underline hover:text-[hsl(var(--accent))]"
      >
        {displayName}
      </Link>
      {showBadge && typeof reputationScore === "number" ? (
        <ReputationBadge score={reputationScore} showTooltip className={cn("text-[10px]", badgeClassName)} />
      ) : null}
    </span>
  );
}
