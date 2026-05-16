"use client";

import { cn } from "@/lib/utils";

const PRESET_COLORS = [
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
];

export function AvatarColorPicker({
  value,
  onChange,
  className,
}: {
  value?: string | null;
  onChange: (color: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {PRESET_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          onClick={() => onChange(color)}
          className={cn(
            "h-8 w-8 rounded-full transition-transform hover:scale-110",
            value === color && "ring-2 ring-offset-2 ring-foreground"
          )}
          style={{ backgroundColor: color }}
          aria-label={`Pick color ${color}`}
        />
      ))}
    </div>
  );
}
