import {
  BuildingsIcon,
  type Icon,
  MapPinIcon,
  UsersThreeIcon,
  VideoCameraIcon,
} from "phosphor-react-native";

import { parseSchoolDate } from "@/components/student/ClassroomParts";
import type { MeetingType } from "@/types/api";

/** Shared by the class meetings list, detail and the calendar. */

export const MEETING_TYPE: Record<MeetingType, { label: string; Icon: Icon }> = {
  inPerson: { label: "In person", Icon: BuildingsIcon },
  online: { label: "Online", Icon: VideoCameraIcon },
  hybrid: { label: "In person or online", Icon: UsersThreeIcon },
};

const time = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/** "09:00–09:30", or "09:00" without an end. School-local, shown as sent. */
export function timeRange(start: string, end: string | null): string {
  const s = parseSchoolDate(start);
  const e = end ? parseSchoolDate(end) : null;
  if (!s) return "";
  return e ? `${time(s)}–${time(e)}` : time(s);
}

/** "Fri 27 Nov" */
export function shortDate(value: string): string {
  return parseSchoolDate(value)?.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) ?? "";
}

/** "Room 12 · Main hall" */
export function placeLine(location: string | null, room: string | null): string | null {
  return [room, location].filter(Boolean).join(" · ") || null;
}
