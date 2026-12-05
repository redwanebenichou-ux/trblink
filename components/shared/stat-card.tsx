import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = "default",
  loading,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  hint?: string;
  tone?: "default" | "success" | "accent" | "info";
  loading?: boolean;
}) {
  const tones = {
    default: "bg-primary-50 text-primary",
    success: "bg-success-light text-success",
    accent: "bg-accent-light text-accent-dark",
    info: "bg-info-light text-info",
  };
  if (loading) {
    return (
      <div className="card-base p-5">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-3 h-8 w-16" />
      </div>
    );
  }
  return (
    <div className="card-base p-5 transition-shadow hover:shadow-pop">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted">{label}</p>
        <div className={cn("flex h-10 w-10 items-center justify-center rounded-lg", tones[tone])}>{icon}</div>
      </div>
      <p className="mt-2 text-2xl font-extrabold text-foreground">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}