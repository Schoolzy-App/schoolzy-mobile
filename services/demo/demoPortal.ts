import type {
  AttendanceRecordDto,
  AttendanceStatus,
  StudentAttendancePageDto,
  StudentWeekTimetableDto,
  WeekDayName,
  WeekLessonDto,
} from "@/types/api";

/**
 * Made-up data for the student portal screens in demo mode (see
 * `demoAdapter.ts`), built with the server's rules from
 * `docs/mobile-api/student-portal-endpoints.md` (Schoolzy-LMS PR 275).
 */

const pad = (n: number) => String(n).padStart(2, "0");
/** "yyyy-MM-ddT00:00:00", school-local, no zone. */
export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T00:00:00`;
const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
/** "yyyy-MM-dd" query value → local date; anything else → today. */
export function parseQueryDate(value: unknown): Date {
  const m = typeof value === "string" ? value.match(/^(\d{4})-(\d{2})-(\d{2})/) : null;
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

const DAY_NAMES: WeekDayName[] = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

const SUBJECTS = [
  { id: 1, name: "Mathematics", teacher: "Mr. Karim Adel", color: "blue" },
  { id: 2, name: "Science", teacher: "Ms. Nour Samir", color: "green" },
  { id: 3, name: "English", teacher: "Ms. Sarah Lewis", color: "amber" },
  { id: 4, name: "Arabic", teacher: "Mr. Hany Fathy", color: "purple" },
  { id: 5, name: "PE", teacher: "Mr. Ali Samy", color: "grey" },
  { id: 6, name: "Social Studies", teacher: "Ms. Mona Fawzy", color: "burgundy" },
];
const TIMES = [
  ["08:00", "08:45"],
  ["08:50", "09:35"],
  ["10:15", "11:00"],
  ["11:05", "11:50"],
  ["12:20", "13:05"],
  ["13:10", "13:55"],
];

/** Friday + Saturday weekend (the server default): weeks start on Sunday. */
export function demoTimetableWeek(dateParam?: unknown): StudentWeekTimetableDto {
  const date = parseQueryDate(dateParam);
  const start = addDays(date, -date.getDay());
  const today = parseQueryDate(undefined);
  const holiday = addDays(today, 11 - today.getDay()); // Thursday of next week

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i);
    const isWeekend = d.getDay() === 5 || d.getDay() === 6;
    const lessons: WeekLessonDto[] = isWeekend
      ? []
      : TIMES.map(([startTime, endTime], p) => {
          const s = SUBJECTS[(p + d.getDay() * 2) % SUBJECTS.length];
          // Tuesdays: a named substitute in period 2, a pending one in period 4.
          const tuesday = d.getDay() === 2;
          const sub = tuesday && p === 1;
          const pending = tuesday && p === 3;
          return {
            periodNumber: p + 1,
            startTime,
            endTime,
            subjectId: s.id,
            subjectName: s.name,
            teacherName: pending ? null : sub ? "Mr. Tamer Nabil" : s.teacher,
            isSubstitution: sub || pending,
            substitutePending: pending,
            colorKey: s.color,
          };
        });
    return {
      date: isoDay(d),
      dayOfWeek: DAY_NAMES[d.getDay()],
      isWeekend,
      holidayName: isoDay(d) === isoDay(holiday) ? "National Day" : null,
      lessons,
    };
  });

  return {
    weekStart: isoDay(start),
    weekEnd: isoDay(addDays(start, 6)),
    today: isoDay(today),
    isActiveYear: true,
    days,
  };
}

// ─── Attendance ──────────────────────────────────────────────────────────────

/** The last 50 school days (Sun–Thu): mostly present, a few of each other status. */
const ATTENDANCE: AttendanceRecordDto[] = (() => {
  const special: Record<number, [AttendanceStatus, string | null]> = {
    3: ["late", null],
    9: ["absent", "Sick"],
    10: ["absent", "Sick"],
    17: ["leftEarly", "Dentist appointment"],
    24: ["late", "Bus was late"],
    31: ["excused", "Family event, letter from parent"],
    42: ["unexcused", null],
  };
  const out: AttendanceRecordDto[] = [];
  const d = parseQueryDate(undefined);
  let n = 0;
  while (out.length < 50) {
    d.setDate(d.getDate() - 1);
    if (d.getDay() === 5 || d.getDay() === 6) continue;
    const [status, notes] = special[n] ?? ["present", null];
    out.push({ id: 9000 + n, date: isoDay(d), status, notes });
    n++;
  }
  return out;
})();

export function demoAttendance(params: Record<string, unknown> | undefined): StudentAttendancePageDto {
  const from = typeof params?.from === "string" ? `${params.from}T00:00:00` : null;
  const to = typeof params?.to === "string" ? `${params.to}T00:00:00` : null;
  const statuses =
    typeof params?.status === "string" && params.status ? params.status.split(",") : null;
  const page = Number(params?.page ?? 1) || 1;
  const pageSize = Math.min(Number(params?.pageSize ?? 20) || 20, 100);

  const inRange = ATTENDANCE.filter((r) => (!from || r.date >= from) && (!to || r.date <= to));
  const count = (s: AttendanceStatus) => inRange.filter((r) => r.status === s).length;
  const attended = count("present") + count("late") + count("leftEarly");
  const filtered = statuses ? inRange.filter((r) => statuses.includes(r.status)) : inRange;

  return {
    items: filtered.slice((page - 1) * pageSize, page * pageSize),
    page,
    pageSize,
    totalCount: filtered.length,
    totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
    totals: {
      recordedDays: inRange.length,
      attendedDays: attended,
      attendancePercent: inRange.length ? Math.round((attended / inRange.length) * 1000) / 10 : null,
      present: count("present"),
      absent: count("absent"),
      late: count("late"),
      leftEarly: count("leftEarly"),
      excused: count("excused"),
      unexcused: count("unexcused"),
    },
  };
}
