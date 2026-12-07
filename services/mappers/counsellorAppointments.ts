import type { CounsellorAppointmentDto } from "@/types/api";
import { CounsellorAppointmentStatus, CounsellorDayPeriod } from "@/types/api";

/**
 * Display helpers for counsellor appointments. The server's dates are
 * school-local without a zone, so they're read as text ("2026-12-03",
 * "10:00") rather than through `Date`, which would shift them by the phone's
 * zone.
 */

export type CounsellorTone = "success" | "warning" | "neutral" | "danger" | "info";

export function counsellorStatusLabel(status: number): string {
  switch (status) {
    case CounsellorAppointmentStatus.Requested:
      return "Requested";
    case CounsellorAppointmentStatus.Confirmed:
      return "Confirmed";
    case CounsellorAppointmentStatus.Declined:
      return "Declined";
    case CounsellorAppointmentStatus.Done:
      return "Done";
    case CounsellorAppointmentStatus.Cancelled:
      return "Cancelled";
    default:
      return "Unknown";
  }
}

export function counsellorStatusTone(status: number): CounsellorTone {
  switch (status) {
    case CounsellorAppointmentStatus.Requested:
      return "warning";
    case CounsellorAppointmentStatus.Confirmed:
      return "info";
    case CounsellorAppointmentStatus.Done:
      return "success";
    case CounsellorAppointmentStatus.Declined:
      return "danger";
    default:
      return "neutral";
  }
}

export function counsellorPeriodLabel(period: number): string {
  switch (period) {
    case CounsellorDayPeriod.Morning:
      return "Morning";
    case CounsellorDayPeriod.Midday:
      return "Midday";
    case CounsellorDayPeriod.Afternoon:
      return "Afternoon";
    default:
      return "Any time";
  }
}

/** "2026-12-03" from "2026-12-03T10:00:00" or "2026-12-03". */
export function localDatePart(value: string): string {
  return value.slice(0, 10);
}

/** "10:00" from "2026-12-03T10:00:00"; "" when there is no time. */
export function localTimePart(value: string): string {
  return value.length >= 16 ? value.slice(11, 16) : "";
}

/** "Thu 3 Dec" for "2026-12-03" (or a date-time); the raw text if unreadable. */
export function counsellorDayLabel(value: string): string {
  const [y, m, d] = localDatePart(value).split("-").map(Number);
  if (!y || !m || !d) return value;
  const date = new Date(y, m - 1, d);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

/** "Thu 3 Dec · 10:00", or the preferred period while not confirmed. */
export function counsellorAppointmentWhen(item: CounsellorAppointmentDto): string {
  if (item.confirmedAt) {
    const time = localTimePart(item.confirmedAt);
    const day = counsellorDayLabel(item.confirmedAt);
    return time ? `${day} · ${time}` : day;
  }
  return `${counsellorDayLabel(item.preferredDate)} · ${counsellorPeriodLabel(item.preferredPeriod)}`;
}
