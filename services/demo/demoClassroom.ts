import type {
  ClassworkItemDto,
  ClassworkStatus,
  StudentDashboardDto,
  StudentGradesDto,
  StudentHomeDto,
  StudentTodoDto,
  SubjectCardDto,
  SubjectPageDto,
  SubjectPeopleDto,
  TodoBucket,
} from "@/types/api";

import { demoAttendance } from "./demoPortal";

/**
 * Made-up classroom for demo mode (see `demoAdapter.ts`): four subjects and a
 * mix of homework, exams and materials in every state. Built with the same
 * rules as the server (StudentClassroomService), so the screens look as they
 * will with real data.
 */

/** School-local date with no zone, like the server sends. */
function schoolDate(daysFromNow: number, hour = 23, minute = 59): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, minute, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
}

const SUBJECTS = [
  { id: 1, name: "Mathematics", color: "#3F6AD8", icon: "math", teacher: "Mr. Karim Adel", initials: "KA" },
  { id: 2, name: "Science", color: "#2E9E6B", icon: "science", teacher: "Ms. Nour Samir", initials: "NS" },
  { id: 3, name: "English", color: "#D9822B", icon: "english", teacher: "Ms. Sarah Lewis", initials: "SL" },
  { id: 4, name: "Arabic", color: "#8E44AD", icon: "arabic", teacher: "Mr. Hany Fathy", initials: "HF" },
];

let nextId = 500;
function item(
  subjectId: number,
  kind: ClassworkItemDto["kind"],
  title: string,
  status: ClassworkStatus,
  due: number | null,
  posted: number,
  extra: Partial<ClassworkItemDto> = {},
): ClassworkItemDto {
  return {
    kind,
    id: nextId++,
    title,
    subjectId,
    startDate: schoolDate(posted, 8, 0),
    endDate: kind === "material" || due === null ? null : schoolDate(due),
    postedAt: schoolDate(posted, 8, 0),
    points: kind === "material" ? null : kind === "exam" ? 20 : 10,
    status,
    score: null,
    submissionId: status === "turnedIn" || status === "graded" ? nextId + 1000 : null,
    attachmentsCount: 0,
    isClosed: false,
    ...extra,
  };
}

const ITEMS: ClassworkItemDto[] = [
  item(1, "homework", "Fractions worksheet", "assigned", 2, -1, { attachmentsCount: 1 }),
  item(1, "exam", "Unit 3 quiz", "assigned", 9, -2),
  item(1, "homework", "Long division practice", "missing", -2, -6),
  item(1, "homework", "Times tables", "graded", -8, -12, { score: 9 }),
  item(1, "material", "Unit 3 notes", "none", null, -3, { attachmentsCount: 2 }),
  item(2, "homework", "Plant cell diagram", "assigned", 4, -1, { attachmentsCount: 1 }),
  item(2, "exam", "Matter and energy test", "graded", -5, -10, { score: 16 }),
  item(2, "homework", "Lab report: density", "turnedIn", -1, -7),
  item(3, "homework", "Book review: Wonder", "assigned", 16, -2),
  item(3, "homework", "Past tense exercises", "graded", -4, -9, { score: 7 }),
  item(4, "homework", "Reading comprehension", "assigned", null, -1),
  item(4, "exam", "Grammar quiz", "missing", -3, -8),
  item(2, "material", "Cell structure video", "none", null, -5, { attachmentsCount: 2 }),
  item(3, "material", "Wonder: reading guide", "none", null, -9, { attachmentsCount: 1 }),
  item(4, "material", "Grammar summary sheet", "none", null, -14, { attachmentsCount: 1 }),
];

/** Every classroom item with its subject name (live objects: the demo updates them). */
export function demoClassworkItems() {
  return ITEMS.map((i) => ({ item: i, subjectName: subjectOf(i.subjectId).name }));
}

/** Materials for the student/materials demo, with their subject. */
export function demoMaterialItems() {
  return ITEMS.filter((i) => i.kind === "material").map((i) => ({ item: i, subjectName: subjectOf(i.subjectId).name }));
}

const subjectOf = (id: number) => SUBJECTS.find((s) => s.id === id)!;

function averagePercent(items: ClassworkItemDto[]): number | null {
  const graded = items.filter((i) => i.status === "graded" && i.score != null && i.points);
  if (!graded.length) return null;
  return (graded.reduce((sum, i) => sum + (i.score! / i.points!) * 100, 0) / graded.length);
}

function card(s: (typeof SUBJECTS)[number]): SubjectCardDto {
  const items = ITEMS.filter((i) => i.subjectId === s.id && i.kind !== "material");
  const open = items.filter((i) => i.status === "assigned" || i.status === "missing");
  const dueSoon = [
    ...open.filter((i) => i.status === "missing"),
    ...open
      .filter((i) => i.status === "assigned")
      .sort((a, b) => (a.endDate ?? "9").localeCompare(b.endDate ?? "9")),
  ].slice(0, 2);
  return {
    subjectId: s.id,
    name: s.name,
    colorHex: s.color,
    iconKey: s.icon,
    teacherName: s.teacher,
    teacherInitials: s.initials,
    dueSoon,
    doneCount: items.filter((i) => i.status === "turnedIn" || i.status === "graded").length,
    totalCount: items.length,
  };
}

export function demoHome(studentName: string): StudentHomeDto {
  const work = ITEMS.filter((i) => i.kind !== "material");
  const weekEnd = schoolDate(7);
  return {
    studentName,
    className: "Year 8 B",
    yearName: "2026/2027",
    isActiveYear: true,
    dueThisWeek: work.filter((i) => i.status === "assigned" && i.endDate && i.endDate <= weekEnd).length,
    missing: work.filter((i) => i.status === "missing").length,
    periodsToday: 6,
    subjects: SUBJECTS.map(card),
  };
}

export function demoSubject(subjectId: number): SubjectPageDto | null {
  const s = SUBJECTS.find((x) => x.id === subjectId);
  if (!s) return null;
  const items = ITEMS.filter((i) => i.subjectId === subjectId).sort((a, b) =>
    b.postedAt.localeCompare(a.postedAt),
  );
  return {
    subject: card(s),
    items,
    upcoming: items
      .filter((i) => i.kind !== "material" && i.status === "assigned" && i.endDate)
      .sort((a, b) => a.endDate!.localeCompare(b.endDate!))
      .slice(0, 3),
    averagePercent: averagePercent(items),
  };
}

export function demoPeople(subjectId: number): SubjectPeopleDto | null {
  const s = SUBJECTS.find((x) => x.id === subjectId);
  if (!s) return null;
  const classmates = ["Adam Youssef", "Farida Ali", "Hana Mostafa", "Malek Demo", "Omar Tarek", "Salma Hassan"];
  return {
    teachers: [{ name: s.teacher, initials: s.initials }],
    students: classmates.map((name) => ({
      name,
      initials: name.split(" ").map((p) => p[0]).join(""),
    })),
  };
}

function bucketFor(i: ClassworkItemDto): TodoBucket {
  if (i.status === "missing") return "past";
  if (!i.endDate) return "noDueDate";
  if (i.endDate <= schoolDate(7)) return "thisWeek";
  return i.endDate <= schoolDate(14) ? "nextWeek" : "later";
}

export function demoTodo(subjectId?: number): StudentTodoDto {
  const rows = ITEMS.filter(
    (i) => i.kind !== "material" && (!subjectId || i.subjectId === subjectId),
  ).map((i) => {
    const s = subjectOf(i.subjectId);
    return { bucket: bucketFor(i), item: i, subjectName: s.name, colorHex: s.color };
  });
  return {
    assigned: rows
      .filter((r) => r.item.status === "assigned")
      .sort((a, b) => (a.item.endDate ?? "9").localeCompare(b.item.endDate ?? "9")),
    missing: rows.filter((r) => r.item.status === "missing"),
    done: rows.filter((r) => r.item.status === "turnedIn" || r.item.status === "graded"),
  };
}

export function demoGrades(): StudentGradesDto {
  return {
    subjects: SUBJECTS.map((s) => {
      const items = ITEMS.filter((i) => i.subjectId === s.id && i.kind !== "material");
      return {
        subjectId: s.id,
        name: s.name,
        colorHex: s.color,
        items,
        averagePercent: averagePercent(items),
      };
    }),
  };
}

/** Today's lessons for the demo Home: period 2 is running, period 3 is next. */
const DEMO_PERIODS = [
  { periodNumber: 1, startTime: "08:00", endTime: "08:45", subjectName: "Science", teacherName: "Ms. Nour Samir", colorKey: "green" },
  { periodNumber: 2, startTime: "08:50", endTime: "09:35", subjectName: "English", teacherName: "Ms. Sarah Lewis", colorKey: "amber" },
  { periodNumber: 3, startTime: "10:15", endTime: "11:00", subjectName: "Mathematics", teacherName: "Mr. Karim Adel", colorKey: "blue" },
  { periodNumber: 4, startTime: "11:05", endTime: "11:50", subjectName: "Arabic", teacherName: "Mr. Hany Fathy", colorKey: "purple" },
  { periodNumber: 5, startTime: "12:20", endTime: "13:05", subjectName: "Science", teacherName: "Ms. Nour Samir", colorKey: "green" },
  { periodNumber: 6, startTime: "13:10", endTime: "13:55", subjectName: "PE", teacherName: "Mr. Ali Samy", colorKey: "grey" },
];

/**
 * GET student/dashboard in demo mode, picked with the server's rules
 * (StudentDashboardSelfController): due soon = missing first, then nearest;
 * latest results = newest graded first; average over everything graded.
 *
 * Try the edge cases from the browser console, then pull to refresh:
 * `__schoolzyDemoDashboard = { behaviour: null, failedSections: ["today"] }`.
 */
export function demoDashboard(): StudentDashboardDto {
  const todo = demoTodo();
  const dueSoon = [
    ...todo.missing.sort((a, b) => (a.item.endDate ?? "9").localeCompare(b.item.endDate ?? "9")),
    ...todo.assigned,
  ].slice(0, 3);
  const graded = ITEMS.filter((i) => i.score != null);
  const latestResults = [...graded]
    .sort((a, b) => (b.endDate ?? b.postedAt).localeCompare(a.endDate ?? a.postedAt))
    .slice(0, 3)
    .map((i) => ({ item: i, subjectName: subjectOf(i.subjectId).name, colorHex: subjectOf(i.subjectId).color }));
  const home = demoHome("");
  const avg = averagePercent(ITEMS);

  const base: StudentDashboardDto = {
    header: {
      fullName: "Malek Ahmed Hassan",
      initials: "MA",
      code: "S-24-0187",
      yearGroup: "Year 8",
      className: "8B",
      academicYear: "2026/2027",
      photoUrl: null,
    },
    today: {
      date: schoolDate(0, 0, 0),
      attendance: "present",
      periods: DEMO_PERIODS,
      currentPeriodNumber: 2,
      nextPeriodNumber: 3,
    },
    attendance: (() => {
      // Same records as the Attendance screen.
      const t = demoAttendance(undefined).totals;
      return { percentage: t.attendancePercent, presentDays: t.attendedDays, absentDays: t.absent, recordedDays: t.recordedDays };
    })(),
    behaviour: {
      net: 34,
      merit: 40,
      demerit: 6,
      lastSevenDays: 5,
      houseName: "Falcons",
      houseColour: "#2E9E6B",
      houseRank: 1,
      houseCount: 4,
    },
    unreadNotifications: 3,
    work: { dueThisWeek: home.dueThisWeek, missing: home.missing },
    dueSoon,
    latestResults,
    averagePercent: avg == null ? null : Math.round(avg * 10) / 10,
    subjects: home.subjects.map((s) => ({
      subjectId: s.subjectId,
      name: s.name,
      colorHex: s.colorHex,
      iconKey: s.iconKey,
      doneCount: s.doneCount,
      totalCount: s.totalCount,
    })),
    failedSections: [],
  };
  const overrides =
    (globalThis as { __schoolzyDemoDashboard?: Partial<StudentDashboardDto> })
      .__schoolzyDemoDashboard ?? {};
  return { ...base, ...overrides };
}
