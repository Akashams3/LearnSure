import { Award, Layers, Sparkles } from "lucide-react";
import type { SkillLevel } from "../../types/learning";

interface LevelBadgeProps {
  level: SkillLevel;
  size?: "sm" | "md";
}

export function LevelBadge({ level, size = "sm" }: LevelBadgeProps) {
  const styles: Record<SkillLevel, { container: string; Icon: typeof Layers }> = {
    Beginner: {
      container: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      Icon: Layers,
    },
    Intermediate: {
      container: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
      Icon: Sparkles,
    },
    Advanced: {
      container: "bg-violet-50 text-violet-700 border-violet-200/80",
      Icon: Award,
    },
  };

  const { container, Icon } = styles[level] ?? styles.Beginner;
  const sizing = size === "md" ? "px-3 py-1 text-xs gap-1.5 font-bold" : "px-2.5 py-0.5 text-[11px] gap-1 font-bold";

  return (
    <span
      className={`inline-flex items-center border rounded-full whitespace-nowrap shrink-0 shadow-2xs ${container} ${sizing}`}
    >
      <Icon className={size === "md" ? "w-3.5 h-3.5" : "w-3 h-3"} aria-hidden="true" />
      <span>{level}</span>
    </span>
  );
}
