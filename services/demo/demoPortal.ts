import type {
  AttendanceRecordDto,
  AttendanceStatus,
  ClassMeetingDetailDto,
  ClassMeetingListItemDto,
  MaterialAttachmentKind,
  MaterialDetailDto,
  MaterialListItemDto,
  NewsletterDetailDto,
  StudentSelfBehaviourDto,
  StudentSelfBehaviourItemDto,
  StudentCalendarDto,
  StudentAttendancePageDto,
  StudentWeekTimetableDto,
  WeekDayName,
  WeekLessonDto,
} from "@/types/api";

import { demoMaterialItems, demoTodo } from "./demoClassroom";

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

// ─── Class meetings and calendar ─────────────────────────────────────────────

/** A school day (not Fri/Sat) about `daysFromToday` away, at a school-local time. */
function at(daysFromToday: number, hhmm: string): string {
  const d = parseQueryDate(undefined);
  d.setDate(d.getDate() + daysFromToday);
  while (d.getDay() === 5 || d.getDay() === 6) d.setDate(d.getDate() + (daysFromToday < 0 ? -1 : 1));
  return `${isoDay(d).slice(0, 10)}T${hhmm}:00`;
}

/** Cancelled ones stay out of the list but still open (from a notification). */
const MEETINGS: ClassMeetingDetailDto[] = [
  {
    id: 40, title: "Start-of-term welcome", start: at(-20, "08:15"), end: at(-20, "08:45"),
    meetingType: "inPerson", status: "completed", location: "Main hall", room: null, onlineLink: null,
    description: "Meet your class teacher and go over the term plan.", agenda: null, notes: "Slides were shared on the class page.",
    organizedBy: "Ms. Nour Samir", className: "8B", colorHex: "#64748b",
  },
  {
    id: 41, title: "Class council", start: at(2, "09:00"), end: at(2, "09:30"),
    meetingType: "online", status: "scheduled", location: null, room: null, onlineLink: "https://meet.example.com/abc-class-council",
    description: null, agenda: "1. Class trip ideas\n2. Classroom jobs for December\n3. Any other business", notes: null,
    organizedBy: "Mr. Karim Adel", className: "8B", colorHex: "#0ea5e9",
  },
  {
    id: 42, title: "Science fair briefing", start: at(6, "12:20"), end: at(6, "13:00"),
    meetingType: "inPerson", status: "scheduled", location: "Science building", room: "Lab 2", onlineLink: null,
    description: "How the science fair works this year, and how to pick a project.", agenda: null, notes: null,
    organizedBy: "Ms. Nour Samir", className: "8B", colorHex: "#2E9E6B",
  },
  {
    id: 43, title: "Trip planning with parents", start: at(12, "17:00"), end: at(12, "18:00"),
    meetingType: "hybrid", status: "scheduled", location: "Main hall", room: null, onlineLink: "https://meet.example.com/trip-8b",
    description: "Students and parents together. Join in the hall or online.", agenda: "Dates, costs, permission forms", notes: null,
    organizedBy: "coordinator1", className: "8B", colorHex: "#8E44AD",
  },
  {
    id: 44, title: "Sports day rehearsal", start: at(4, "13:10"), end: at(4, "13:55"),
    meetingType: "inPerson", status: "cancelled", location: "Playground", room: null, onlineLink: null,
    description: null, agenda: null, notes: "Cancelled because of the weather. A new date will follow.",
    organizedBy: "Mr. Ali Samy", className: "8B", colorHex: "#64748b",
  },
];

const dayOf = (iso: string) => iso.slice(0, 10);

export function demoClassMeetings(params: Record<string, unknown> | undefined): ClassMeetingListItemDto[] {
  const from = typeof params?.from === "string" ? params.from : null;
  const to = typeof params?.to === "string" ? params.to : null;
  return MEETINGS.filter(
    (m) => m.status !== "cancelled" && (!from || dayOf(m.start) >= from) && (!to || dayOf(m.start) <= to),
  )
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((m) => ({
      id: m.id, title: m.title, start: m.start, end: m.end, meetingType: m.meetingType, status: m.status,
      location: m.location, room: m.room, hasOnlineLink: !!m.onlineLink, className: m.className, colorHex: m.colorHex,
    }));
}

export const demoClassMeeting = (id: number) => MEETINGS.find((m) => m.id === id) ?? null;

export function demoCalendar(params: Record<string, unknown> | undefined): StudentCalendarDto {
  const from = String(params?.from ?? "");
  const to = String(params?.to ?? "");
  const todo = demoTodo();
  const work = [...todo.assigned, ...todo.missing, ...todo.done]
    .filter((r) => r.item.endDate)
    .map((r) => ({
      kind: r.item.kind === "exam" ? ("exam" as const) : ("homework" as const),
      id: r.item.id,
      subjectId: r.item.subjectId,
      title: r.item.title,
      start: r.item.endDate as string,
      end: null,
      colorHex: r.colorHex,
    }));
  const meetings = MEETINGS.filter((m) => m.status !== "cancelled").map((m) => ({
    kind: "meeting" as const, id: m.id, subjectId: null, title: m.title, start: m.start, end: m.end, colorHex: m.colorHex,
  }));
  return {
    from: `${from}T00:00:00`,
    to: `${to}T00:00:00`,
    events: [...work, ...meetings]
      .filter((e) => dayOf(e.start) >= from && dayOf(e.start) <= to)
      .sort((a, b) => a.start.localeCompare(b.start)),
  };
}

// ─── Materials ───────────────────────────────────────────────────────────────

const MATERIAL_FILES: Record<string, { fileName: string; contentType: string; kind: MaterialAttachmentKind; size: number }[]> = {
  "Unit 3 notes": [
    { fileName: "unit-3-notes.pdf", contentType: "application/pdf", kind: "pdf", size: 183_422 },
    { fileName: "worked-examples.pdf", contentType: "application/pdf", kind: "pdf", size: 96_210 },
  ],
  "Cell structure video": [
    { fileName: "cell-structure.mp4", contentType: "video/mp4", kind: "video", size: 24_800_000 },
    { fileName: "cell-diagram.png", contentType: "image/png", kind: "image", size: 412_000 },
  ],
  "Wonder: reading guide": [{ fileName: "wonder-guide.pdf", contentType: "application/pdf", kind: "pdf", size: 240_118 }],
  "Grammar summary sheet": [{ fileName: "grammar-summary.jpg", contentType: "image/jpeg", kind: "image", size: 301_552 }],
};

const MATERIAL_TEXT: Record<string, string> = {
  "Unit 3 notes": "Read pages 1–5 before Tuesday's lesson. The worked examples show every step of adding fractions.",
  "Cell structure video": "Watch the video and label the diagram. We'll check it together in class.",
};

export function demoMaterials(params: Record<string, unknown> | undefined, subjectId?: number): MaterialListItemDto[] {
  const only = subjectId ?? (params?.subjectId != null ? Number(params.subjectId) : undefined);
  return demoMaterialItems()
    .filter(({ item }) => !only || item.subjectId === only)
    .sort((a, b) => b.item.postedAt.localeCompare(a.item.postedAt))
    .map(({ item, subjectName }) => ({
      id: item.id,
      title: item.title,
      subjectId: item.subjectId,
      subjectName,
      postedAt: item.postedAt,
      attachmentsCount: (MATERIAL_FILES[item.title] ?? []).length,
      attachmentTypes: [...new Set((MATERIAL_FILES[item.title] ?? []).map((f) => f.contentType))],
    }));
}

export function demoMaterial(id: number): MaterialDetailDto | null {
  const found = demoMaterialItems().find(({ item }) => item.id === id);
  if (!found) return null;
  const text = MATERIAL_TEXT[found.item.title] ?? null;
  return {
    id,
    title: found.item.title,
    description: text ? `<p>${text}</p>` : null,
    descriptionText: text,
    subjectId: found.item.subjectId,
    subjectName: found.subjectName,
    attachments: (MATERIAL_FILES[found.item.title] ?? []).map((f, i) => ({
      id: id * 10 + i,
      ...f,
      url: `/api/mobile/student/materials/${id}/attachments/${id * 10 + i}/file`,
    })),
  };
}

// ─── Newsletters (student) ───────────────────────────────────────────────────

/** Student newsletters have no read state: `isRead` is always null. */
const NEWSLETTERS: NewsletterDetailDto[] = [
  {
    id: 71, source: 1, kind: 1, kindDisplay: "Announcement", name: "Winter sports week",
    date: at(-1, "10:00"), description: "Sign up for football, basketball or table tennis by Thursday.",
    students: [{ studentSeasonId: 9150, studentId: 4021, studentName: "Malek Ahmed Hassan" }],
    audience: "Year 8", isRead: null, hasAttachment: true,
    body: "Winter sports week starts on Sunday. Pick one sport and sign up with your PE teacher by Thursday. Bring your PE kit every day of the week.",
    attachment: { name: "sports-week-timetable.pdf", size: 120_400, contentType: "application/pdf", url: "/api/mobile/student/newsletters/1/71/file" },
  },
  {
    id: 70, source: 1, kind: 1, kindDisplay: "Announcement", name: "Library books due back",
    date: at(-6, "09:00"), description: "Return any library books before the end of term.",
    students: [{ studentSeasonId: 9150, studentId: 4021, studentName: "Malek Ahmed Hassan" }],
    audience: "All school", isRead: null, hasAttachment: false,
    body: "Please return any library books before the end of term so the library can check its stock.",
    attachment: null,
  },
  {
    id: 12, source: 2, kind: 2, kindDisplay: "Letter", name: "First-term report",
    date: at(-15, "12:00"), description: "Your first-term report is ready.",
    students: [{ studentSeasonId: 9150, studentId: 4021, studentName: "Malek Ahmed Hassan" }],
    audience: "Malek Ahmed Hassan", isRead: null, hasAttachment: true,
    body: "Your first-term report is attached. Talk it over with your parents and your class teacher.",
    attachment: { name: "term-1-report.pdf", size: 210_900, contentType: "application/pdf", url: "/api/mobile/student/newsletters/2/12/file" },
  },
];

export function demoNewsletters() {
  return NEWSLETTERS.map((n) => {
    const item: Partial<NewsletterDetailDto> = { ...n };
    delete item.body;
    delete item.attachment;
    return item;
  });
}

export const demoNewsletter = (source: number, id: number) =>
  NEWSLETTERS.find((n) => n.source === source && n.id === id) ?? null;

// ─── Behaviour ───────────────────────────────────────────────────────────────

/** 12 merits (+40) and 2 demerits (-6): net +34, like the Home tile. */
const BEHAVIOUR_ITEMS: StudentSelfBehaviourItemDto[] = (
  [
    [1, 2, "Helping a classmate", "Kindness", "Ms. Nour Samir", 1],
    [1, 3, "Excellent science project", "Achievement", "Ms. Nour Samir", 3],
    [2, 3, "Phone out in class", "Conduct", "Mr. Karim Adel", 6, "Put away after one reminder."],
    [1, 5, "Top score in the fractions quiz", "Achievement", "Mr. Karim Adel", 8],
    [1, 2, "Tidied the classroom without being asked", "Responsibility", "Ms. Sarah Lewis", 10],
    [1, 4, "Led the group presentation", "Leadership", "Ms. Sarah Lewis", 13],
    [1, 3, "Homework handed in early all week", "Effort", "Mr. Hany Fathy", 17],
    [2, 3, "Late to class twice", "Punctuality", "Mr. Ali Samy", 20],
    [1, 2, "Great teamwork in PE", "Teamwork", "Mr. Ali Samy", 22],
    [1, 5, "Reading challenge completed", "Achievement", "Ms. Sarah Lewis", 27],
    [1, 3, "Helped a new student settle in", "Kindness", "Ms. Mona Fawzy", 31],
    [1, 4, "Science fair volunteer", "Responsibility", "Ms. Nour Samir", 36],
    [1, 4, "Perfect attendance for a month", "Effort", "Ms. Nour Samir", 40],
    [1, 3, "Model behaviour on the class trip", "Conduct", "Mr. Karim Adel", 45],
  ] as [number, number, string, string, string, number, string?][]
).map(([kind, points, reason, category, awardedBy, daysAgo, note], i) => {
  const d = parseQueryDate(undefined);
  d.setDate(d.getDate() - daysAgo);
  return {
    id: 991 - i, kind, points, signed: kind === 2 ? -points : points, reason, category, icon: null,
    note: note ?? null, date: isoDay(d), awardedBy, houseName: "Falcons", houseColour: "#2E9E6B", source: 1,
  };
});

export function demoBehaviour(params: Record<string, unknown> | undefined): StudentSelfBehaviourDto {
  const page = Number(params?.page ?? 1) || 1;
  const pageSize = Math.min(Number(params?.pageSize ?? 20) || 20, 100);
  const merits = BEHAVIOUR_ITEMS.filter((i) => i.kind === 1);
  const demerits = BEHAVIOUR_ITEMS.filter((i) => i.kind === 2);
  const meritPoints = merits.reduce((n, i) => n + i.points, 0);
  const demeritPoints = demerits.reduce((n, i) => n + i.points, 0);
  return {
    studentName: "Malek Ahmed Hassan",
    className: "8B",
    meritPoints,
    demeritPoints,
    net: meritPoints - demeritPoints,
    meritCount: merits.length,
    demeritCount: demerits.length,
    house: { id: 2, name: "Falcons", colour: "#2E9E6B", rank: 1, houseCount: 4, points: 412 },
    items: BEHAVIOUR_ITEMS.slice((page - 1) * pageSize, page * pageSize),
    totalItems: BEHAVIOUR_ITEMS.length,
    page,
    pageSize,
    certificates: [{ id: 3, name: "Bronze certificate", threshold: 25, awardedAt: at(-13, "12:00"), colour: "#C07A12" }],
    nextMilestone: { name: "Silver certificate", threshold: 50, remaining: 50 - (meritPoints - demeritPoints) },
  };
}
