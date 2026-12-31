import {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";

import {
  demoDashboard,
  demoGrades,
  demoHome,
  demoPeople,
  demoSubject,
  demoTodo,
} from "./demoClassroom";
import {
  demoAttendance,
  demoBehaviour,
  demoCalendar,
  demoClassMeeting,
  demoClassMeetings,
  demoMaterial,
  demoMaterials,
  demoNewsletter,
  demoNewsletters,
  demoTimetableWeek,
} from "./demoPortal";
import { demoExam, demoExamResult, demoExams, demoStartExam, demoSubmitExam } from "./demoExams";
import {
  demoCreateSelfTest,
  demoSelfTest,
  demoSelfTestAvailable,
  demoSelfTestResult,
  demoSelfTests,
  demoSelfTestSetup,
  demoSubmitSelfTest,
} from "./demoSelfTests";
import { demoHomework, demoHomeworkGrade, demoHomeworks, demoSubmitHomework } from "./demoWork";
import type {
  NotificationDto,
  StudentMeDto,
  SafeSpaceCaseDetailDto,
  SafeSpaceCaseListItemDto,
  SafeSpaceCategoryDto,
} from "@/types/api";

/**
 * Answers API calls in demo mode (see `demoMode.ts`) from in-memory data, so
 * no request leaves the device. Only the routes the student app uses are
 * here; anything else gets a 404, like a missing endpoint would.
 *
 * Every case below is invented for the preview.
 */

/** Same ids and order as the real server (docs/wellbeing-api-spec.md). */
const CATEGORIES: SafeSpaceCategoryDto[] = [
  { id: 3, name: "Bullying" },
  { id: 7, name: "Harassment" },
  { id: 8, name: "Feeling unsafe" },
  { id: 9, name: "Stress or anxiety" },
  { id: 2, name: "Family or home" },
  { id: 10, name: "Online safety" },
  { id: 99, name: "Something else" },
];

const ME: StudentMeDto = {
  studentId: 4021,
  studentSeasonId: 9150,
  code: "S-24-0187",
  nameEn: "Malek Demo",
  nameAr: "مالك",
  classNameEn: "Year 8 · B",
  classNameAr: "الصف الثامن · ب",
  academicYearEn: "2026/2027",
  academicYearAr: "2026/2027",
};

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

const cases: SafeSpaceCaseDetailDto[] = [
  {
    id: 102,
    categoryId: 10,
    categoryName: "Online safety",
    description:
      "Someone made a group chat about me and keeps posting edited photos. I don't know who started it.",
    status: 3,
    shareIdentity: false,
    isUrgent: false,
    createdAt: hoursAgo(30),
    canReply: true,
    attachments: [],
    messages: [
      {
        id: 1,
        fromStudent: false,
        senderLabel: "School counsellor",
        text: "Thank you for telling us. You did the right thing. Can you tell us the name of the group, so we can look into it?",
        sentAt: hoursAgo(26),
      },
      {
        id: 2,
        fromStudent: true,
        senderLabel: null,
        text: "It's called \"Grade 8 memes\".",
        sentAt: hoursAgo(25),
      },
      {
        id: 3,
        fromStudent: false,
        senderLabel: "School counsellor",
        text: "Thanks. We're working on it with the IT team. We'll update you here.",
        sentAt: hoursAgo(4),
      },
    ],
  },
  {
    id: 101,
    categoryId: 9,
    categoryName: "Stress or anxiety",
    description: "I can't sleep before exams and I feel sick every morning.",
    status: 4,
    shareIdentity: true,
    isUrgent: false,
    createdAt: hoursAgo(24 * 9),
    canReply: false,
    attachments: [],
    messages: [
      {
        id: 4,
        fromStudent: false,
        senderLabel: "School counsellor",
        text: "Let's meet on Sunday at break time in room 12. We'll make a plan together.",
        sentAt: hoursAgo(24 * 8),
      },
    ],
  },
];

/** The student's inbox: three unread, like the Home bell badge. */
const notifications: NotificationDto[] = [
  { id: 9001, title: "New homework: Fractions worksheet", body: "Mathematics · due in 2 days", type: 4, typeLabel: "Homework", referenceId: 500, isRead: false, sentAt: hoursAgo(20), timeAgo: "20h ago" },
  { id: 9002, title: "Unit 3 quiz is scheduled", body: "Mathematics · opens next week", type: 3, typeLabel: "Exam", referenceId: 501, isRead: false, sentAt: hoursAgo(26), timeAgo: "1d ago" },
  { id: 9003, title: "You have a reply in Safe Space", body: null, type: 31, typeLabel: "SafeSpaceReply", referenceId: 102, isRead: false, sentAt: hoursAgo(4), timeAgo: "4h ago" },
  { id: 9005, title: "Sports day rehearsal changed", body: "Class meeting update", type: 1, typeLabel: "Meeting", referenceId: 44, isRead: false, sentAt: hoursAgo(30), timeAgo: "1d ago" },
  { id: 9006, title: "Class timetable updated", body: "Your class timetable was republished.", type: 2, typeLabel: "Timetable", referenceId: 7, isRead: true, sentAt: hoursAgo(50), timeAgo: "2d ago" },
  { id: 9004, title: "School trip on Thursday", body: "Bring a packed lunch and your school ID.", type: 5, typeLabel: "General", referenceId: null, isRead: true, sentAt: hoursAgo(72), timeAgo: "3d ago" },
];

let nextId = 103;
let nextMessageId = 10;

function toListItem(c: SafeSpaceCaseDetailDto): SafeSpaceCaseListItemDto {
  const last = c.messages[c.messages.length - 1];
  return {
    id: c.id,
    categoryId: c.categoryId,
    categoryName: c.categoryName,
    preview: c.description,
    status: c.status,
    shareIdentity: c.shareIdentity,
    isUrgent: c.isUrgent,
    createdAt: c.createdAt,
    lastActivityAt: last?.sentAt ?? null,
    unreadCount: c.id === 102 ? 1 : 0,
  };
}

/** Reads a field from a FormData body (web) or returns undefined. */
function formValue(data: unknown, key: string): string | undefined {
  if (data && typeof (data as FormData).get === "function") {
    const value = (data as FormData).get(key);
    return typeof value === "string" ? value : undefined;
  }
  return undefined;
}

function ok<T>(config: InternalAxiosRequestConfig, data: T): AxiosResponse {
  return {
    // A fresh copy each time, like JSON from a server. Handing out the live
    // objects would let react-query see "no change" after a mutation.
    data: { success: true, data: JSON.parse(JSON.stringify(data)) },
    status: 200,
    statusText: "OK",
    headers: {},
    config,
  };
}

function notFound(config: InternalAxiosRequestConfig): Promise<never> {
  const response: AxiosResponse = {
    data: { success: false, message: "Not available in demo mode." },
    status: 404,
    statusText: "Not Found",
    headers: {},
    config,
  };
  return Promise.reject(
    new AxiosError("Not available in demo mode.", "ERR_BAD_REQUEST", config, null, response),
  );
}

/** 409 with a stable code in errors[0], as the server answers exam/self-test conflicts. */
function conflict(config: InternalAxiosRequestConfig, code: string): Promise<never> {
  const response: AxiosResponse = {
    data: { success: false, message: code, errors: [code] },
    status: 409,
    statusText: "Conflict",
    headers: {},
    config,
  };
  return Promise.reject(new AxiosError(code, "ERR_BAD_REQUEST", config, null, response));
}

function badRequest(
  config: InternalAxiosRequestConfig,
  key: string,
  message: string,
): Promise<never> {
  const response: AxiosResponse = {
    data: { success: false, message, errors: [key] },
    status: 400,
    statusText: "Bad Request",
    headers: {},
    config,
  };
  return Promise.reject(
    new AxiosError(message, "ERR_BAD_REQUEST", config, null, response),
  );
}

/**
 * The school's switches in demo mode: all on. To try a switch off in the
 * browser console: `__schoolzyDemoFeatures = { wellbeing: false }`, then
 * bring the tab back to the front (or pull a screen).
 */
function demoFeatures(): Record<string, boolean> {
  const overrides =
    (globalThis as { __schoolzyDemoFeatures?: Record<string, boolean> })
      .__schoolzyDemoFeatures ?? {};
  return {
    meals: true,
    finance: true,
    wallet: true,
    complaints: true,
    transport: true,
    onlinePayment: true,
    mealOrdering: true,
    homeLocation: true,
    busTracking: true,
    parentsEvening: true,
    behaviour: true,
    wellbeing: true,
    studentApp: true,
    consentForms: true,
    inclusion: true,
    ...overrides,
  };
}

/** 403 FeatureDisabled, exactly as the server answers for a switched-off module. */
function featureDisabled(config: InternalAxiosRequestConfig, feature: string): Promise<never> {
  const response: AxiosResponse = {
    data: {
      success: false,
      message: "This feature is turned off.",
      errors: ["FeatureDisabled"],
      data: { feature },
    },
    status: 403,
    statusText: "Forbidden",
    headers: {},
    config,
  };
  return Promise.reject(
    new AxiosError("Forbidden", "ERR_BAD_REQUEST", config, null, response),
  );
}

const delay = () => new Promise((r) => setTimeout(r, 350));

export const demoAdapter: AxiosAdapter = async (config) => {
  await delay();
  const url = (config.url ?? "").replace(/^https?:\/\/[^/]+/, "");
  const method = (config.method ?? "get").toLowerCase();

  if (url === "/api/v1/features") return ok(config, demoFeatures());

  const features = demoFeatures();
  if (url.startsWith("/api/mobile/student/") && !features.studentApp) {
    return featureDisabled(config, "studentApp");
  }
  if (url.startsWith("/api/mobile/safe-space") && !features.wellbeing) {
    return featureDisabled(config, "wellbeing");
  }

  if (url === "/api/mobile/student/me" && method === "get") return ok(config, ME);

  if (url === "/api/mobile/notifications" && method === "get") {
    const page = Number((config.params as { pageNumber?: number } | undefined)?.pageNumber ?? 1);
    return ok(config, page === 1 ? [...notifications].sort((a, b) => (b.sentAt ?? "").localeCompare(a.sentAt ?? "")) : []);
  }
  if (url === "/api/mobile/notifications/unread-count" && method === "get") {
    return ok(config, notifications.filter((n) => !n.isRead).length);
  }
  if (url === "/api/mobile/notifications/read-all" && method === "put") {
    notifications.forEach((n) => (n.isRead = true));
    return ok(config, true);
  }
  const readOne = url.match(/^\/api\/mobile\/notifications\/(\d+)\/read$/);
  if (readOne && method === "put") {
    const found = notifications.find((n) => n.id === Number(readOne[1]));
    if (found) found.isRead = true;
    return ok(config, true);
  }

  // ── Self-tests (PR 276) ──
  if (url === "/api/mobile/student/self-tests") {
    if (method === "get") return ok(config, demoSelfTests());
    if (method === "post") {
      const r = demoCreateSelfTest(config.data);
      return "error" in r ? badRequest(config, r.error, r.error) : ok(config, r);
    }
  }
  if (url === "/api/mobile/student/self-tests/setup") return ok(config, demoSelfTestSetup());
  if (url === "/api/mobile/student/self-tests/available-count") {
    return ok(config, demoSelfTestAvailable(config.params as Record<string, unknown> | undefined));
  }
  const stSubmit = url.match(/^\/api\/mobile\/student\/self-tests\/(\d+)\/submit$/);
  if (stSubmit && method === "post") {
    const r = demoSubmitSelfTest(Number(stSubmit[1]), config.data);
    if (!r) return notFound(config);
    return "error" in r ? conflict(config, r.error) : ok(config, r);
  }
  const stResult = url.match(/^\/api\/mobile\/student\/self-tests\/(\d+)\/result$/);
  if (stResult) {
    const found = demoSelfTestResult(Number(stResult[1]));
    return found ? ok(config, found) : notFound(config);
  }
  const st = url.match(/^\/api\/mobile\/student\/self-tests\/(\d+)$/);
  if (st) {
    const found = demoSelfTest(Number(st[1]));
    return found ? ok(config, found) : notFound(config);
  }

  // ── Exams (PR 276) ──
  if (url === "/api/mobile/student/exams" && method === "get") {
    return ok(config, demoExams(config.params as Record<string, unknown> | undefined));
  }
  const examStart = url.match(/^\/api\/mobile\/student\/exams\/(\d+)\/start$/);
  if (examStart && method === "post") {
    const r = demoStartExam(Number(examStart[1]));
    if (!r) return notFound(config);
    return "error" in r ? conflict(config, r.error) : ok(config, r);
  }
  const examSubmit = url.match(/^\/api\/mobile\/student\/exams\/(\d+)\/submit$/);
  if (examSubmit && method === "post") {
    const r = demoSubmitExam(Number(examSubmit[1]), config.data);
    if (!r) return notFound(config);
    return "error" in r ? conflict(config, r.error) : ok(config, r);
  }
  const examResult = url.match(/^\/api\/mobile\/student\/exams\/submissions\/(\d+)\/grade$/);
  if (examResult && method === "get") {
    const found = demoExamResult(Number(examResult[1]));
    return found ? ok(config, found) : notFound(config);
  }
  const exam = url.match(/^\/api\/mobile\/student\/exams\/(\d+)$/);
  if (exam && method === "get") {
    const found = demoExam(Number(exam[1]));
    return found ? ok(config, found) : notFound(config);
  }

  // ── Homework (PR 276) ──
  if (url === "/api/mobile/student/homeworks" && method === "get") {
    return ok(config, demoHomeworks(config.params as Record<string, unknown> | undefined));
  }
  const hwSubmit = url.match(/^\/api\/mobile\/student\/homeworks\/(\d+)\/submit(-with-files)?$/);
  if (hwSubmit && method === "post") {
    const result = demoSubmitHomework(Number(hwSubmit[1]), config.data);
    return result ? ok(config, result) : notFound(config);
  }
  const hwGrade = url.match(/^\/api\/mobile\/student\/homeworks\/submissions\/(\d+)\/grade$/);
  if (hwGrade && method === "get") {
    const found = demoHomeworkGrade(Number(hwGrade[1]));
    return found ? ok(config, found) : notFound(config);
  }
  const hw = url.match(/^\/api\/mobile\/student\/homeworks\/(\d+)$/);
  if (hw && method === "get") {
    const found = demoHomework(Number(hw[1]));
    return found ? ok(config, found) : notFound(config);
  }

  if (method === "get") {
    if (url === "/api/mobile/student/dashboard") {
      return ok(config, {
        ...demoDashboard(),
        unreadNotifications: notifications.filter((n) => !n.isRead).length,
      });
    }
    const params = config.params as Record<string, unknown> | undefined;
    if (url === "/api/mobile/student/behaviour") {
      if (!features.behaviour) return featureDisabled(config, "behaviour");
      return ok(config, demoBehaviour(params));
    }
    if (url === "/api/mobile/student/newsletters") return ok(config, demoNewsletters());
    const newsletter = url.match(/^\/api\/mobile\/student\/newsletters\/(\d+)\/(\d+)$/);
    if (newsletter) {
      const found = demoNewsletter(Number(newsletter[1]), Number(newsletter[2]));
      return found ? ok(config, found) : notFound(config);
    }
    if (url === "/api/mobile/student/materials") return ok(config, demoMaterials(params));
    const subjectMaterials = url.match(/^\/api\/mobile\/student\/subjects\/(\d+)\/materials$/);
    if (subjectMaterials) return ok(config, demoMaterials(undefined, Number(subjectMaterials[1])));
    const material = url.match(/^\/api\/mobile\/student\/materials\/(\d+)$/);
    if (material) {
      const found = demoMaterial(Number(material[1]));
      return found ? ok(config, found) : notFound(config);
    }
    if (url === "/api/mobile/student/calendar") return ok(config, demoCalendar(params));
    if (url === "/api/mobile/student/class-meetings") return ok(config, demoClassMeetings(params));
    const meeting = url.match(/^\/api\/mobile\/student\/class-meetings\/(\d+)$/);
    if (meeting) {
      const found = demoClassMeeting(Number(meeting[1]));
      return found ? ok(config, found) : notFound(config);
    }
    if (url === "/api/mobile/student/attendance") {
      return ok(config, demoAttendance(config.params as Record<string, unknown> | undefined));
    }
    if (url === "/api/mobile/student/timetable/week") {
      return ok(config, demoTimetableWeek((config.params as { date?: string } | undefined)?.date));
    }
    if (url === "/api/mobile/student/home") return ok(config, demoHome(ME.nameEn));
    if (url === "/api/mobile/student/grades") return ok(config, demoGrades());
    if (url === "/api/mobile/student/todo") {
      const subjectId = Number((config.params as { subjectId?: number } | undefined)?.subjectId);
      return ok(config, demoTodo(Number.isFinite(subjectId) ? subjectId : undefined));
    }
    const people = url.match(/^\/api\/mobile\/student\/subjects\/(\d+)\/people$/);
    if (people) {
      const found = demoPeople(Number(people[1]));
      return found ? ok(config, found) : notFound(config);
    }
    const subject = url.match(/^\/api\/mobile\/student\/subjects\/(\d+)$/);
    if (subject) {
      const found = demoSubject(Number(subject[1]));
      return found ? ok(config, found) : notFound(config);
    }
  }

  if (url === "/api/mobile/safe-space/categories") return ok(config, CATEGORIES);

  if (url === "/api/mobile/safe-space/cases") {
    if (method === "get") return ok(config, cases.map(toListItem));
    if (method === "post") {
      const categoryId = Number(formValue(config.data, "categoryId") ?? 99);
      const created: SafeSpaceCaseDetailDto = {
        id: nextId++,
        categoryId,
        categoryName: CATEGORIES.find((c) => c.id === categoryId)?.name ?? "Something else",
        description: formValue(config.data, "description") ?? "",
        status: 1,
        shareIdentity: formValue(config.data, "shareIdentity") === "true",
        isUrgent: formValue(config.data, "isUrgent") === "true",
        createdAt: new Date().toISOString(),
        canReply: true,
        attachments: [],
        messages: [],
      };
      cases.unshift(created);
      return ok(config, { id: created.id });
    }
  }

  const detail = url.match(/^\/api\/mobile\/safe-space\/cases\/(\d+)$/);
  if (detail && method === "get") {
    const found = cases.find((c) => c.id === Number(detail[1]));
    return found ? ok(config, found) : notFound(config);
  }

  const messages = url.match(/^\/api\/mobile\/safe-space\/cases\/(\d+)\/messages$/);
  if (messages && method === "post") {
    const found = cases.find((c) => c.id === Number(messages[1]));
    if (!found) return notFound(config);
    if (!found.canReply) return badRequest(config, "WellbeingCaseClosed", "This case is closed.");
    const body = typeof config.data === "string" ? JSON.parse(config.data) : config.data;
    const message = {
      id: nextMessageId++,
      fromStudent: true,
      senderLabel: null,
      text: String(body?.text ?? ""),
      sentAt: new Date().toISOString(),
    };
    found.messages.push(message);
    return ok(config, true);
  }

  return notFound(config);
};
