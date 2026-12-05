import { cn } from "@/lib/utils";
import { APP_TAGLINE } from "@/lib/utils";

interface LogoProps {
  size?: number;
  withText?: boolean;
  withTagline?: boolean;
  className?: string;
  textClassName?: string;
}

export function Logo({ size = 36, withText = true, withTagline = false, className, textClassName }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div
        className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-card ring-1 ring-slate-100"
        style={{ width: size, height: size }}
      >
        <img src="./logo.jpg" alt="TRBlink" className="h-full w-full object-cover" />
      </div>
      {withText && (
        <div className="leading-tight">
          <div className={cn("text-lg font-extrabold tracking-tight text-foreground", textClassName)}>
            TRB<span className="text-primary">link</span>
          </div>
          {withTagline && <div className="text-[10px] font-medium text-muted">{APP_TAGLINE}</div>}
        </div>
      )}
    </div>
  );
}