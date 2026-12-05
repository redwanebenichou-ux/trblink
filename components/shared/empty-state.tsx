import { t } from "i18next";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/60 px-6 py-16 text-center">
      {icon && <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary">{icon}</div>}
      <h3 className="text-base font-bold text-foreground">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-danger/30 bg-danger-light/40 px-6 py-12 text-center">
      <p className="text-sm font-semibold text-danger">{message || t("common.error")}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-3 text-sm font-bold text-primary hover:underline">
          {t("common.retry")}
        </button>
      )}
    </div>
  );
}