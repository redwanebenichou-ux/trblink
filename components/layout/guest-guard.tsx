import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "react-i18next";
import { Logo } from "@/components/shared/logo";

export function GuestGuard() {
  const { loading, session, profile } = useAuth();
  const { pathname } = useLocation();
  const { i18n } = useTranslation();

  if (loading || (session && !profile)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Logo size={48} withText={false} />
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
          <p className="text-sm text-muted">{i18n.language === "fr" ? "Chargement..." : "جارٍ التحميل..."}</p>
        </div>
      </div>
    );
  }

  if (session && profile && !pathname.startsWith("/register")) {
    return <Navigate to={`/${profile.role}`} replace />;
  }

  return <Outlet />;
}