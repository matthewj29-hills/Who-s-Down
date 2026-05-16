import { cn } from "@/lib/utils";
import { reputationLabel } from "@/lib/reputation";
import { Badge } from "@/components/ui/badge";

export function ReputationBadge({
  score,
  className,
  showTooltip = false,
}: {
  score: number;
  className?: string;
  showTooltip?: boolean;
}) {
  const { label, tier } = reputationLabel(score);
  return (
    <Badge
      variant="outline"
      title={
        showTooltip
          ? `Campus rep: ${score} pts · Past hosted events, past RSVPs (going), live lobbies with 2+ people, posts (capped). Comments don’t count.`
          : undefined
      }
      className={cn(
        "border font-medium tabular-nums",
        tier === "core" && "border-amber-500/50 bg-amber-500/10 text-amber-950 dark:text-amber-100",
        tier === "active" && "border-[hsl(var(--accent))]/40 bg-[hsl(var(--accent))]/10",
        tier === "regular" && "border-muted-foreground/30",
        tier === "new" && "text-muted-foreground",
        className
      )}
    >
      {score} · {label}
    </Badge>
  );
}
