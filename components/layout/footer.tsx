import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ExternalLink, Facebook, Instagram, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { usePlatformSettings } from "@/hooks/use-admin";
import { APP_TAGLINE } from "@/lib/utils";

const mapsSearchUrl = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

const withScheme = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);

export function Footer() {
  const { t } = useTranslation();
  const { data } = usePlatformSettings();
  const raw = (data ?? {}) as Record<string, unknown>;
  const get = (k: string) => {
    const v = raw[k];
    return typeof v === "string" ? v.trim() : "";
  };

  const mapUrl = get("contact_map_url");
  const address = get("contact_address");
  const phone = get("contact_phone");
  const email = get("contact_email");
  const facebook = get("contact_facebook") && withScheme(get("contact_facebook"));
  const instagram = get("contact_instagram") && withScheme(get("contact_instagram"));
  const mapHref = (mapUrl && withScheme(mapUrl)) || (address ? mapsSearchUrl(address) : "");
  const showMap = Boolean(mapHref && (address || mapUrl));
  const hasAny = Boolean(address || mapUrl || phone || email || facebook || instagram);

  return (
    <footer className="mt-auto border-t border-slate-100 bg-white">
      <div className="container-page py-10">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <Logo withTagline size={44} />
            <p className="mt-3 max-w-sm text-sm text-muted">{t("app.description")}</p>
          </div>
          <div>
            <h4 className="text-sm font-bold">{t("landing.featuresTitle")}</h4>
            <ul className="mt-3 space-y-2">
              <li>
                <Link to="/opportunities" className="text-sm text-muted transition hover:text-primary">
                  {t("nav.opportunities")}
                </Link>
              </li>
              <li>
                <Link to="/workshops" className="text-sm text-muted transition hover:text-primary">
                  {t("nav.workshops")}
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-sm text-muted transition hover:text-primary">
                  {t("nav.about")}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-bold">{t("contact.title")}</h4>
            {hasAny ? (
              <ul className="mt-3 space-y-3">
                {showMap && (
                  <li>
                    <div className="flex items-start gap-2 text-sm text-muted">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{address || t("contact.map")}</span>
                    </div>
                    <a
                      href={mapHref}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-white transition hover:bg-accent-dark"
                    >
                      {t("contact.exploreMap")}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </li>
                )}
                {phone && (
                  <li>
                    <a
                      href={`tel:${phone}`}
                      dir="ltr"
                      className="flex items-start gap-2 text-sm text-muted transition hover:text-primary"
                    >
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{phone}</span>
                    </a>
                  </li>
                )}
                {email && (
                  <li>
                    <a
                      href={`mailto:${email}`}
                      dir="ltr"
                      className="flex items-start gap-2 text-sm text-muted transition hover:text-primary"
                    >
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{email}</span>
                    </a>
                  </li>
                )}
                {(facebook || instagram) && (
                  <li>
                    <span className="text-xs font-bold text-muted">{t("contact.social")}</span>
                    <div className="mt-1.5 flex items-center gap-2">
                      {facebook && (
                        <a
                          href={facebook}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="Facebook"
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-muted transition hover:bg-primary-50 hover:text-primary"
                        >
                          <Facebook className="h-4 w-4" />
                        </a>
                      )}
                      {instagram && (
                        <a
                          href={instagram}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="Instagram"
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-muted transition hover:bg-primary-50 hover:text-primary"
                        >
                          <Instagram className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  </li>
                )}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted">{t("contact.empty")}</p>
            )}
          </div>
        </div>
        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} TRBlink — {APP_TAGLINE}</p>
          <p>{t("landing.ctaText")}</p>
        </div>
      </div>
    </footer>
  );
}