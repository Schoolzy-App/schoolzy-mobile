import { AppConfig } from "@/apps";

/**
 * A teacher's homework or exam file: the API sends a path on the school's
 * web site ("/uploads/homework/5/sheet.pdf"). Null when this app doesn't
 * know its web address yet (`webUrl` in apps/*.ts).
 */
export function teacherFileUrl(url: string): string | null {
  if (/^https?:\/\//i.test(url)) return url;
  const base = AppConfig.webUrl?.replace(/\/+$/, "");
  if (!base) return null;
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
}
