import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import dayjs from "dayjs";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date?: string | Date | null, locale = "ar") {
  if (!date) return "—";
  return dayjs(date).locale(locale === "ar" ? "ar" : "fr").format("DD MMM YYYY");
}

export function formatDateTime(date?: string | Date | null, locale = "ar") {
  if (!date) return "—";
  return dayjs(date).locale(locale === "ar" ? "ar" : "fr").format("DD MMM YYYY • HH:mm");
}

export function timeAgo(date?: string | Date | null, locale = "ar") {
  if (!date) return "—";
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return locale === "ar" ? "الآن" : "à l'instant";
  if (mins < 60) return locale === "ar" ? `منذ ${mins} دقيقة` : `il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return locale === "ar" ? `منذ ${hours} ساعة` : `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return locale === "ar" ? `منذ ${days} يوم` : `il y a ${days} j`;
  return formatDate(date, locale);
}

export function formatNumber(n: number | null | undefined) {
  if (n == null) return "0";
  return new Intl.NumberFormat("en-US").format(n);
}

export function formatAmount(n: number | null | undefined) {
  if (n == null) return "0";
  return `${new Intl.NumberFormat("en-US").format(n)} DZD`;
}

export function initials(first?: string | null, last?: string | null) {
  const f = (first || "").trim().charAt(0);
  const l = (last || "").trim().charAt(0);
  return `${f}${l}` || "؟";
}

export function maskEmail(email: string) {
  const [user, domain] = email.split("@");
  if (!domain) return email;
  return `${user.slice(0, 2)}***@${domain}`;
}

export function downloadUrl(url: string | null | undefined, name = "file") {
  if (!url) return;
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function range(n: number) {
  return Array.from({ length: n }, (_, i) => i);
}

export const APP_NAME = "TRBlink";
export const APP_TAGLINE = "Training Research Business";
export const PLATFORM_COMMISSION = 0.1;