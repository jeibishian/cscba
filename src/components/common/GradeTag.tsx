import { cn } from "@/lib/utils";

export function getGradeClass(grade: string): string {
  const g = grade.trim().toUpperCase();
  if (g.startsWith("A")) return "bg-grade-a-bg text-grade-a-fg";
  if (g.startsWith("B")) return "bg-grade-b-bg text-grade-b-fg";
  if (g.startsWith("C")) return "bg-grade-c-bg text-grade-c-fg";
  if (g.startsWith("D")) return "bg-grade-d-bg text-grade-d-fg";
  return "bg-muted text-muted-foreground";
}

interface GradeTagProps {
  grade: string;
  label?: string;
  className?: string;
}

export function GradeTag({ grade, label, className }: GradeTagProps) {
  const value = grade?.trim();
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border py-2 last:border-b-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span
        className={cn(
          "inline-flex min-w-9 items-center justify-center rounded-sm px-2 py-0.5 text-sm font-semibold tracking-wide",
          getGradeClass(value),
          className,
        )}
      >
        {value || "—"}
      </span>
    </div>
  );
}