import { useTranslation } from "react-i18next";
import { Logo } from "@/components/shared/logo";

export function LoadingScreen({ text }: { text?: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24">
      <Logo size={40} withText={false} />
      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
      <p className="text-sm text-muted">{text || t("common.loading")}</p>
    </div>
  );
}