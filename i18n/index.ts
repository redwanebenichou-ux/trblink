import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import ar from "./locales/ar";
import fr from "./locales/fr";

const storageOK = (() => {
  try {
    localStorage.setItem("__t", "1");
    localStorage.removeItem("__t");
    return true;
  } catch {
    return false;
  }
})();

const saved = storageOK ? localStorage.getItem("trblink_lang") : null;
const lang = saved === "fr" ? "fr" : "ar";

document.documentElement.lang = lang;
document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

void i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    fr: { translation: fr },
  },
  lng: lang,
  fallbackLng: "ar",
  interpolation: { escapeValue: false },
  returnNull: false,
});

export function setLocale(lng: "ar" | "fr") {
  if (storageOK) {
    try {
      localStorage.setItem("trblink_lang", lng);
    } catch {
      /* ignore */
    }
  }
  document.documentElement.lang = lng;
  document.documentElement.dir = lng === "ar" ? "rtl" : "ltr";
  void i18n.changeLanguage(lng);
}

export default i18n;