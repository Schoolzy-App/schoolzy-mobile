import { formatSchoolDate } from "@/components/student/ClassroomParts";
import { Palette } from "@/constants/tokens";
import type { ExamState } from "@/types/api";

/** Shared by the exam list and the exam page. */

export const EXAM_STATE: Record<ExamState, { label: string; fg: string; bg: string }> = {
  notOpenYet: { label: "Not open yet", fg: Palette.status.neutral.fg, bg: Palette.status.neutral.tint },
  open: { label: "Open", fg: Palette.status.info.fg, bg: Palette.status.info.tint },
  inProgress: { label: "In progress", fg: Palette.status.warning.fg, bg: Palette.status.warning.tint },
  timeUp: { label: "Time is up", fg: Palette.status.danger.fg, bg: Palette.status.danger.tint },
  submitted: { label: "Waiting for grade", fg: Palette.status.neutral.fg, bg: Palette.status.neutral.tint },
  graded: { label: "Graded", fg: Palette.status.success.fg, bg: Palette.status.success.tint },
  closed: { label: "Closed", fg: Palette.status.neutral.fg, bg: Palette.status.neutral.tint },
  ended: { label: "Ended", fg: Palette.status.neutral.fg, bg: Palette.status.neutral.tint },
};

/** "Opens Tue 8 Dec, 10:00 · closes Tue 8 Dec, 23:59" style lines. */
export function examWindow(startDate: string | null, endDate: string | null): string {
  return [
    startDate ? `Opens ${formatSchoolDate(startDate)}` : null,
    endDate ? `closes ${formatSchoolDate(endDate)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function minutesLabel(m: number | null): string {
  if (!m) return "No time limit";
  if (m < 60) return `${m} minutes`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} h ${rest} min` : `${h} ${h === 1 ? "hour" : "hours"}`;
}
