import { Link, NavLink, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft, LogIn, UserPlus } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

const links = [
  { to: "/", key: "nav.home" },
  { to: "/opportunities", key: "nav.opportunities" },
  { to: "/workshops", key: "nav.workshops" },
  { to: "/about", key: "nav.about" },
];

export function Navbar() {
  const { t } = useTranslation();
  const { session, role } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/85 backdrop-blur-md">
      <div className="container-page">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link to="/">
            <Logo withTagline />
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "rounded-lg px-3.5 py-2 text-sm font-semibold text-muted transition hover:bg-slate-50 hover:text-foreground",
                    isActive && "bg-primary-50 text-primary"
                  )
                }
              >
                {t(l.key)}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            {session ? (
              <Button size="sm" variant="default" onClick={() => navigate(`/${role}`)}>
                <ChevronLeft className="rtl-flip" />
                {t("nav.dashboard")}
              </Button>
            ) : (
              <>
                <Button asChild size="sm" variant="ghost">
                  <Link to="/login">
                    <LogIn />
                    {t("nav.login")}
                  </Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/register">
                    <UserPlus />
                    {t("nav.register")}
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>

        <nav className="-mx-2 flex items-center gap-0.5 overflow-x-auto border-t border-slate-100 py-1 md:hidden">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === "/"}
              className={({ isActive }) =>
                cn(
                  "shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold text-muted transition hover:bg-slate-50 hover:text-foreground",
                  isActive && "bg-primary-50 text-primary"
                )
              }
            >
              {t(l.key)}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}