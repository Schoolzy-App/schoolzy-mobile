import type {
  BookingState,
  ParentsEveningBookingDto,
  ParentsEveningSlotDto,
  SlotUnavailableReason,
} from "@/types/api";
import { BookingMode, BookingStatus, EveningMode } from "@/types/api";
import { formatDate, formatDateTime } from "@/utils/format";

/**
 * Display helpers for Parents' Evening. The DTOs are used as they are; the
 * server's times are school-local and are shown verbatim ("15:00").
 */

/** "In person" / "Online" / "In person or online". */
export function eveningModeLabel(mode: number): string {
  switch (mode) {
    case EveningMode.Online:
      return "Online";
    case EveningMode.Both:
      return "In person or online";
    default:
      return "In person";
  }
}

export function bookingModeLabel(mode: number): string {
  return mode === BookingMode.Online ? "Online" : "In person";
}

export type PeTone = "success" | "warning" | "neutral" | "danger" | "info";

export function bookingStatusLabel(status: number): string {
  switch (status) {
    case BookingStatus.Booked:
      return "Booked";
    case BookingStatus.CancelledByParent:
      return "Cancelled by you";
    case BookingStatus.CancelledBySchool:
      return "Cancelled by the school";
    case BookingStatus.Attended:
      return "Attended";
    case BookingStatus.Absent:
      return "Missed";
    default:
      return "Unknown";
  }
}

export function bookingStatusTone(status: number): PeTone {
  switch (status) {
    case BookingStatus.Booked:
      return "info";
    case BookingStatus.Attended:
      return "success";
    case BookingStatus.CancelledBySchool:
    case BookingStatus.Absent:
      return "danger";
    default:
      return "neutral";
  }
}

/** Chip text and tone for the evening's booking window. */
export function bookingStateInfo(
  state: BookingState,
  opensAt: string,
  closesAt: string,
): { label: string; detail: string; tone: PeTone } {
  switch (state) {
    case "Open":
      return {
        label: "Booking open",
        detail: `Closes ${formatDateTime(closesAt)}`,
        tone: "success",
      };
    case "NotOpen":
      return {
        label: "Opens soon",
        detail: `Booking opens ${formatDateTime(opensAt)}`,
        tone: "warning",
      };
    default:
      return {
        label: "Booking closed",
        detail: `Closed ${formatDateTime(closesAt)}`,
        tone: "neutral",
      };
  }
}

export function unavailableLabel(reason: SlotUnavailableReason | null): string {
  switch (reason) {
    case "Taken":
      return "Booked";
    case "Blocked":
      return "Not available";
    case "SiblingClash":
      return "Clashes with another meeting";
    default:
      return "Not available";
  }
}

/** "Thu 10/12/2026" */
export function eveningDateLabel(eventDate: string): string {
  const d = new Date(eventDate);
  if (Number.isNaN(d.getTime())) return formatDate(eventDate);
  const day = d.toLocaleDateString("en-US", { weekday: "short" });
  return `${day} ${formatDate(eventDate)}`;
}

/** The slot a booking sits in: bookings carry no slot id, so match on time. */
export function isBookedSlot(
  slot: ParentsEveningSlotDto,
  booking: ParentsEveningBookingDto | null,
): boolean {
  return (
    !!booking &&
    booking.status === BookingStatus.Booked &&
    booking.start === slot.start &&
    booking.end === slot.end
  );
}

/** Meeting end on the phone's clock (event date + "HH:mm"). */
function meetingEnd(booking: ParentsEveningBookingDto): Date | null {
  const d = new Date(booking.eventDate);
  if (Number.isNaN(d.getTime())) return null;
  const [h, m] = booking.end.split(":").map(Number);
  if (!Number.isNaN(h)) d.setHours(h, Number.isNaN(m) ? 0 : m, 0, 0);
  return d;
}

export interface GroupedBookings {
  upcoming: ParentsEveningBookingDto[];
  past: ParentsEveningBookingDto[];
}

/**
 * Upcoming = still Booked and not over yet, soonest first. Everything else
 * (attended, missed, cancelled, or over) is past, newest first.
 */
export function selectGroupedBookings(
  bookings: ParentsEveningBookingDto[],
  now: Date = new Date(),
): GroupedBookings {
  const upcoming: ParentsEveningBookingDto[] = [];
  const past: ParentsEveningBookingDto[] = [];
  for (const booking of bookings) {
    const end = meetingEnd(booking);
    const over = end ? end.getTime() < now.getTime() : false;
    if (booking.status === BookingStatus.Booked && !over) upcoming.push(booking);
    else past.push(booking);
  }
  const key = (b: ParentsEveningBookingDto) =>
    `${b.eventDate.slice(0, 10)} ${b.start}`;
  upcoming.sort((a, b) => key(a).localeCompare(key(b)));
  past.sort((a, b) => key(b).localeCompare(key(a)));
  return { upcoming, past };
}
