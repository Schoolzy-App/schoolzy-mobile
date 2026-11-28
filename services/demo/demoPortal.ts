import type { StudentWeekTimetableDto, WeekDayName, WeekLessonDto } from "@/types/api";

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
