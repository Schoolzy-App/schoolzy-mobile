import Constants from "expo-constants";

import { AppConfig } from "@/apps";
import type { NewsletterItemSource } from "@/types/api";

/**
 * Base URL resolution, highest priority first:
 *
 * 1. `EXPO_PUBLIC_API_URL` — build-time override for pointing a build at a
 *    different environment without touching code.
 * 2. `Config.apiUrl` in `apps/<variant>.ts` — the per-app default, so Brighton,
 *    Schoolzy and Ajial can each move to their own host independently.
 * 3. `extra.apiUrl` in `app.config.ts` — optional per-variant escape hatch.
 *
 * (The Swagger spec ships an empty `servers` array, so the host has to come
 * from the app rather than the schema.)
 */
const extra = (Constants.expoConfig?.extra ?? {}) as { apiUrl?: string };

/** Trailing slashes would produce `//api/...` once joined with a route. */
const stripTrailingSlash = (url: string) => url.replace(/\/+$/, "");

export const API_BASE_URL = stripTrailingSlash(
  process.env.EXPO_PUBLIC_API_URL ?? AppConfig.apiUrl ?? extra.apiUrl ?? "",
);

/**
 * Every `/api/mobile/*` endpoint accepts an optional `api-version` query
 * parameter. It is sent on all mobile requests so the backend can route
 * versioned handlers; override with `EXPO_PUBLIC_API_VERSION` if needed.
 */
export const API_VERSION = process.env.EXPO_PUBLIC_API_VERSION ?? "1.0";

/** Request timeout in milliseconds. */
export const API_TIMEOUT_MS = 20_000;

/**
 * The API exposes two route prefixes:
 * - `/api/v1/*`     — auth, home, ping
 * - `/api/mobile/*` — students, agenda, document requests, newsletters
 */
export const ROUTES = {
  auth: {
    login: "/api/v1/auth/login",
    refreshToken: "/api/v1/auth/refresh-token",
    logout: "/api/v1/auth/logout",
    sendOtp: "/api/v1/auth/otp/send",
    verifyOtp: "/api/v1/auth/otp/verify",
    resetPassword: "/api/v1/auth/reset-password",
    changePassword: "/api/v1/auth/change-password",
    /** Issue a device-bound biometric credential — requires a session. */
    biometricEnroll: "/api/v1/auth/biometric/enroll",
    /** Exchange the biometric credential for a new session — anonymous. */
    biometricLogin: "/api/v1/auth/biometric/login",
    /** Revoke this device's biometric credential — requires a session. */
    biometricRevoke: "/api/v1/auth/biometric/revoke",
  },
  home: "/api/v1/home",
  /** Name, user type and gender of the signed-in parent/relative. */
  currentUser: "/api/v1/home/current-user",
  ping: "/api/v1/Ping",
  /** The school's mobile feature switches; anonymous. */
  features: "/api/v1/features",
  students: {
    list: "/api/mobile/students",
    profile: (studentSeasonId: number) =>
      `/api/mobile/students/${studentSeasonId}/profile`,
    agenda: (studentSeasonId: number) =>
      `/api/mobile/students/${studentSeasonId}/agenda`,
    reports: (studentSeasonId: number) =>
      `/api/mobile/students/${studentSeasonId}/reports`,
    /** Summary tiles for the profile screen. */
    dashboardToday: (studentSeasonId: number) =>
      `/api/mobile/students/${studentSeasonId}/dashboard/today`,
    /** Actionable items: overdue installments, empty wallet, unordered meal. */
    dashboardNeedsAttention: (studentSeasonId: number) =>
      `/api/mobile/students/${studentSeasonId}/dashboard/needs-attention`,
    /** Newest activity per source — reports, exams, homework, health. */
    dashboardLatest: (studentSeasonId: number) =>
      `/api/mobile/students/${studentSeasonId}/dashboard/latest`,
    /** School-fee totals: outstanding, overdue, next installment. */
    dashboardFinancialSummary: (studentSeasonId: number) =>
      `/api/mobile/students/${studentSeasonId}/dashboard/financial-summary`,
    /**
     * Report files used to arrive as an absolute `fileUrl` on another host.
     * They are now served from here and require the bearer token.
     */
    /** The same file by report id alone — what a notification carries. */
    reportFileById: (reportId: number) =>
      `/api/mobile/reports/${reportId}/file`,
    reportFile: (studentSeasonId: number, reportId: number) =>
      `/api/mobile/students/${studentSeasonId}/reports/${reportId}/file`,
    /** Points, house, certificates and paged history for the year. */
    behaviour: (studentSeasonId: number) =>
      `/api/mobile/students/${studentSeasonId}/behaviour`,
  },
  settings: {
    /** GET / PUT — which behaviour pushes this parent gets. */
    behaviourNotifications: "/api/mobile/settings/behaviour-notifications",
  },
  parentDashboard: {
    /** The whole Home screen in one request. `date` is optional. */
    root: "/api/v1/parent/dashboard",
    quickActions: "/api/v1/parent/dashboard/quick-actions",
    quickActionsCatalog: "/api/v1/parent/dashboard/quick-actions/catalog",
  },
  parentProfile: {
    relatives: "/api/mobile/parent-profile/relatives",
    relative: (relativeId: number) =>
      `/api/mobile/parent-profile/relatives/${relativeId}`,
    /** linkId is the StudentRelatives row id, not the relative's id. */
    linkPermission: (linkId: number) =>
      `/api/mobile/parent-profile/relatives/links/${linkId}/permission`,
    genders: "/api/mobile/parent-profile/genders",
    /** Names for the RelativeType enum, which Swagger exposes only as ints. */
    relativeTypes: "/api/mobile/parent-profile/relative-types",
    guardians: "/api/mobile/parent-profile/students/guardians",
  },
  parent: {
    /** "My Information" — the signed-in parent's own record. */
    profile: "/api/mobile/parent/profile",
    nationalities: "/api/mobile/parent/nationalities",
  },
  complaints: {
    list: "/api/mobile/complaints",
    create: "/api/mobile/complaints",
    detail: (id: number) => `/api/mobile/complaints/${id}`,
    /** Binary — the parent's own attachment. Only when `hasAttachment`. */
    attachment: (id: number) => `/api/mobile/complaints/${id}/attachment`,
    /** Binary — the school's reply. Only when `hasResponseAttachment`. */
    responseAttachment: (id: number) =>
      `/api/mobile/complaints/${id}/response-attachment`,
    students: "/api/mobile/complaints/students",
    categories: "/api/mobile/complaints/categories",
    priorities: "/api/mobile/complaints/priorities",
    contactMethods: "/api/mobile/complaints/contact-methods",
  },
  gateRequests: {
    eligibility: "/api/mobile/gate-requests/eligibility",
    students: "/api/mobile/gate-requests/students",
    createOptions: "/api/mobile/gate-requests/create-options",
    list: "/api/mobile/gate-requests",
    create: "/api/mobile/gate-requests",
    detail: (id: number) => `/api/mobile/gate-requests/${id}`,
    cancel: (id: number) => `/api/mobile/gate-requests/${id}/cancel`,
    otp: (id: number) => `/api/mobile/gate-requests/${id}/otp`,
  },
  homeLocation: {
    overview: "/api/mobile/home-location",
    set: "/api/mobile/home-location",
    changeRequests: "/api/mobile/home-location/change-requests",
    cancelRequest: (id: number) =>
      `/api/mobile/home-location/change-requests/${id}/cancel`,
  },
  busTrip: {
    current: "/api/mobile/bus-trip/current",
    start: "/api/mobile/bus-trip/start",
    locations: (tripId: number) => `/api/mobile/bus-trip/${tripId}/locations`,
    end: (tripId: number) => `/api/mobile/bus-trip/${tripId}/end`,
    stops: (tripId: number) => `/api/mobile/bus-trip/${tripId}/stops`,
    stop: (tripId: number, studentId: number) =>
      `/api/mobile/bus-trip/${tripId}/stops/${studentId}`,
    stopsOrder: (tripId: number) => `/api/mobile/bus-trip/${tripId}/stops/order`,
  },
  busTracking: {
    parent: "/api/mobile/bus-tracking",
  },
  /** Parents' Evening booking. Not under /api/mobile, so no api-version param. */
  parentsEvening: {
    list: "/api/v1/parent/parents-evenings",
    teachers: (eveningId: number, studentId: number) =>
      `/api/v1/parent/parents-evenings/${eveningId}/students/${studentId}/teachers`,
    myBookings: "/api/v1/parent/parents-evenings/my-bookings",
    book: "/api/v1/parent/parents-evenings/bookings",
    booking: (bookingId: number) =>
      `/api/v1/parent/parents-evenings/bookings/${bookingId}`,
  },
  /**
   * Counsellor appointments for one child. `studentId` is the Student id
   * (not the student-season id); the server checks it with
   * IStudentAccessService.
   */
  counsellorAppointments: {
    list: (studentId: number) =>
      `/api/mobile/students/${studentId}/counsellor-appointments`,
    counsellors: (studentId: number) =>
      `/api/mobile/students/${studentId}/counsellor-appointments/counsellors`,
    slots: (studentId: number, counsellorId: number) =>
      `/api/mobile/students/${studentId}/counsellor-appointments/counsellors/${counsellorId}/slots`,
    detail: (studentId: number, id: number) =>
      `/api/mobile/students/${studentId}/counsellor-appointments/${id}`,
    cancel: (studentId: number, id: number) =>
      `/api/mobile/students/${studentId}/counsellor-appointments/${id}/cancel`,
  },
  consentForms: {
    /** `?status=pending|answered`; omit for all. */
    list: "/api/mobile/consent-forms",
    pendingCount: "/api/mobile/consent-forms/pending-count",
    detail: (recipientId: number) => `/api/mobile/consent-forms/${recipientId}`,
    /** Binary, inline. Only when `hasAttachment`. */
    attachment: (recipientId: number) =>
      `/api/mobile/consent-forms/${recipientId}/attachment`,
    respond: (recipientId: number) =>
      `/api/mobile/consent-forms/${recipientId}/respond`,
  },
  learningPlan: {
    /** `data` = null when the school hasn't sent a plan yet. */
    get: (studentSeasonId: number) =>
      `/api/mobile/students/${studentSeasonId}/learning-plan`,
    decision: (studentSeasonId: number, iepId: number) =>
      `/api/mobile/students/${studentSeasonId}/learning-plan/${iepId}/decision`,
    /** Binary PDF; Arabic with `Accept-Language: ar`. */
    pdf: (studentSeasonId: number, iepId: number) =>
      `/api/mobile/students/${studentSeasonId}/learning-plan/${iepId}/pdf`,
    /** Term progress reports the school sent, newest first. */
    reports: (studentSeasonId: number) =>
      `/api/mobile/students/${studentSeasonId}/learning-plan/reports`,
    /** One report; the first GET marks it read for the school. */
    report: (studentSeasonId: number, reportId: number) =>
      `/api/mobile/students/${studentSeasonId}/learning-plan/reports/${reportId}`,
    reportPdf: (studentSeasonId: number, reportId: number) =>
      `/api/mobile/students/${studentSeasonId}/learning-plan/reports/${reportId}/pdf`,
  },
  dailyBook: {
    /** ?month=yyyy-MM; the newest month without it. */
    get: (studentSeasonId: number) =>
      `/api/mobile/students/${studentSeasonId}/daily-book`,
    note: (studentSeasonId: number, noteId: number) =>
      `/api/mobile/students/${studentSeasonId}/daily-book/${noteId}`,
    replies: (studentSeasonId: number, noteId: number) =>
      `/api/mobile/students/${studentSeasonId}/daily-book/${noteId}/replies`,
  },
  therapy: {
    /** ?month=yyyy-MM; the newest month without it. */
    get: (studentSeasonId: number) => `/api/mobile/students/${studentSeasonId}/therapy`,
    session: (studentSeasonId: number, sessionId: number) =>
      `/api/mobile/students/${studentSeasonId}/therapy/${sessionId}`,
    /** ?year=&month= — the parent copy (no internal notes). */
    pdf: (studentSeasonId: number) => `/api/mobile/students/${studentSeasonId}/therapy/pdf`,
  },
  shadow: {
    /** ?month=yyyy-MM; the newest month without it. */
    get: (studentSeasonId: number) => `/api/mobile/students/${studentSeasonId}/shadow`,
    /** ?year=&month= — attendance only. */
    pdf: (studentSeasonId: number) => `/api/mobile/students/${studentSeasonId}/shadow/pdf`,
  },
  behaviourPlan: {
    get: (studentSeasonId: number) => `/api/mobile/students/${studentSeasonId}/behaviour-plan`,
    /** POST — "I've read it". */
    read: (studentSeasonId: number) => `/api/mobile/students/${studentSeasonId}/behaviour-plan/read`,
    /** The parent copy (no crisis steps, no internal notes). */
    pdf: (studentSeasonId: number) => `/api/mobile/students/${studentSeasonId}/behaviour-plan/pdf`,
  },
  /** Medication given at school (Health Center; read only). */
  medication: {
    get: (studentSeasonId: number) => `/api/mobile/students/${studentSeasonId}/medication`,
  },
  documentRequests: {
    createOptions: "/api/mobile/document-requests/create-options",
    list: "/api/mobile/document-requests",
    create: "/api/mobile/document-requests",
    detail: (id: number) => `/api/mobile/document-requests/${id}`,
    file: (fileId: number) => `/api/mobile/document-requests/files/${fileId}`,
    uploadFile: (requestId: number) =>
      `/api/mobile/document-requests/${requestId}/files`,
  },
  newsletters: {
    list: "/api/mobile/newsletters",
    /**
     * Source-scoped: the list mixes real newsletters with student reports, and
     * their ids come from different tables and can collide. The backend needs
     * `source` to know which table to look in.
     */
    file: (source: NewsletterItemSource, id: number) =>
      `/api/mobile/newsletters/${source}/${id}/file`,
    /** Body and attachment; opening it marks the newsletter read. */
    detail: (source: NewsletterItemSource, id: number) =>
      `/api/mobile/newsletters/${source}/${id}`,
  },
  healthProfile: {
    overview: (studentSeasonId: number) =>
      `/api/mobile/health-profile/${studentSeasonId}`,
    edit: (studentSeasonId: number) =>
      `/api/mobile/health-profile/${studentSeasonId}/edit`,
    save: (studentSeasonId: number) =>
      `/api/mobile/health-profile/${studentSeasonId}`,
    attachments: (studentSeasonId: number) =>
      `/api/mobile/health-profile/${studentSeasonId}/attachments`,
    attachment: (studentSeasonId: number, attachmentId: number) =>
      `/api/mobile/health-profile/${studentSeasonId}/attachments/${attachmentId}`,
    attachmentFile: (studentSeasonId: number, attachmentId: number) =>
      `/api/mobile/health-profile/${studentSeasonId}/attachments/${attachmentId}/file`,
  },
  payments: {
    history: (studentSeasonId: number) =>
      `/api/mobile/student-payments/${studentSeasonId}/history`,
    due: (studentSeasonId: number) =>
      `/api/mobile/student-payments/${studentSeasonId}/due`,
    /**
     * Not student-scoped — the category list is the same for every student.
     * Excludes the cafeteria and wallet top-up categories.
     */
    categories: () =>
      `/api/mobile/student-payments/categories/without-wallet-and-cafeteria`,
    /** Only the wallet top-up category, for the Top up flow. */
    walletCategories: () => `/api/mobile/student-payments/categories/wallet`,
    igAccountOptions: (studentSeasonId: number) =>
      `/api/mobile/student-payments/${studentSeasonId}/ig-account-options`,
    /** Idempotency-protected. Completes immediately. */
    wallet: () => `/api/mobile/student-payments/wallet`,
    /** Idempotency-protected, multipart. Starts as "Pending". */
    online: () => `/api/mobile/student-payments/online`,
  },
  /** Daily class schedule. Student-scoped via the query string, not the path. */
  timetable: "/api/mobile/timetable",

  wallet: {
    balance: (studentSeasonId: number) =>
      `/api/mobile/wallet/${studentSeasonId}/balance`,
    /** Every student the authenticated user can access. */
    balances: "/api/mobile/wallet/balances",
  },

  notifications: {
    devices: "/api/mobile/notifications/devices",
    list: "/api/mobile/notifications",
    recent: "/api/mobile/notifications/recent",
    unreadCount: "/api/mobile/notifications/unread-count",
    markRead: (notificationId: number) =>
      `/api/mobile/notifications/${notificationId}/read`,
    markAllRead: "/api/mobile/notifications/read-all",
  },
  // "cafeteriaa" (double A) is the real server spelling — verified on dev.
  cafeteria: {
    meals: "/api/mobile/cafeteriaa/meals",
    mealItems: (mealId: number) =>
      `/api/mobile/cafeteriaa/meals/${mealId}/items`,
    mealOrders: "/api/mobile/cafeteriaa/meal-orders",
    /** Wallet balance + the available payment methods. */
    paymentOptions: "/api/mobile/cafeteriaa/payment-options",
    /** Idempotency-protected. One order per meal. */
    checkoutWallet: "/api/mobile/cafeteriaa/checkout/wallet",
    /** Idempotency-protected, multipart with payment proof. */
    checkoutInsta: "/api/mobile/cafeteriaa/checkout/insta",
  },
  /**
   * The student app's own endpoints (`Student` policy). No student id is ever
   * sent: the server resolves the student from the token.
   */
  student: {
    me: "/api/mobile/student/me",
    home: "/api/mobile/student/home",
    /** The Home page in one call (header, today, stats, due soon, results, subjects). */
    dashboard: "/api/mobile/student/dashboard",
    /** The student's photo; binary, needs the bearer header. 404 when none. */
    photo: "/api/mobile/student/me/photo",
    /** `?date=yyyy-MM-dd` (default today); 7 days from the week start. */
    timetableWeek: "/api/mobile/student/timetable/week",
    /** Paged; `status` repeats or is comma-separated. */
    attendance: "/api/mobile/student/attendance",
    /** `from` and `to` required, at most 120 days. */
    calendar: "/api/mobile/student/calendar",
    classMeetings: "/api/mobile/student/class-meetings",
    classMeeting: (id: number) => `/api/mobile/student/class-meetings/${id}`,
    /** `?subjectId=` optional; not paged. */
    materials: "/api/mobile/student/materials",
    material: (id: number) => `/api/mobile/student/materials/${id}`,
    /** Same shapes as `newsletters`, for the student's own grade and year; no read state. */
    homeworks: "/api/mobile/student/homeworks",
    homework: (id: number) => `/api/mobile/student/homeworks/${id}`,
    /** JSON answers only. */
    homeworkSubmit: (id: number) => `/api/mobile/student/homeworks/${id}/submit`,
    /** Multipart: `answers` (JSON text) + `files` (≤ 5, ≤ 10 MB, JPEG/PNG/WebP/PDF). */
    homeworkSubmitWithFiles: (id: number) => `/api/mobile/student/homeworks/${id}/submit-with-files`,
    homeworkGrade: (submissionId: number) => `/api/mobile/student/homeworks/submissions/${submissionId}/grade`,
    exams: "/api/mobile/student/exams",
    exam: (id: number) => `/api/mobile/student/exams/${id}`,
    /** Starts or resumes (same startedAt / endsAt / order). */
    examStart: (id: number) => `/api/mobile/student/exams/${id}/start`,
    /** Refused (409 timeUp) after endsAt + grace. */
    examSubmit: (id: number) => `/api/mobile/student/exams/${id}/submit`,
    examResult: (submissionId: number) => `/api/mobile/student/exams/submissions/${submissionId}/grade`,
    /** GET: progress + history (paged). POST: create (the timer starts). */
    selfTests: "/api/mobile/student/self-tests",
    selfTestSetup: "/api/mobile/student/self-tests/setup",
    /** `?subjectId=&difficulty=` → a number. */
    selfTestAvailable: "/api/mobile/student/self-tests/available-count",
    selfTest: (id: number) => `/api/mobile/student/self-tests/${id}`,
    selfTestSubmit: (id: number) => `/api/mobile/student/self-tests/${id}/submit`,
    selfTestResult: (id: number) => `/api/mobile/student/self-tests/${id}/result`,
    /** Paged history; 403 FeatureDisabled when Behaviour is off. */
    behaviour: "/api/mobile/student/behaviour",
    newsletters: "/api/mobile/student/newsletters",
    newsletter: (source: NewsletterItemSource, id: number) =>
      `/api/mobile/student/newsletters/${source}/${id}`,
    newsletterFile: (source: NewsletterItemSource, id: number) =>
      `/api/mobile/student/newsletters/${source}/${id}/file`,
    subject: (subjectId: number) => `/api/mobile/student/subjects/${subjectId}`,
    subjectPeople: (subjectId: number) =>
      `/api/mobile/student/subjects/${subjectId}/people`,
    todo: "/api/mobile/student/todo",
    grades: "/api/mobile/student/grades",
  },
  /** Student wellbeing cases — contract in docs/wellbeing-api-spec.md. */
  safeSpace: {
    categories: "/api/mobile/safe-space/categories",
    /** GET the student's own cases; POST (multipart) a new one. */
    cases: "/api/mobile/safe-space/cases",
    detail: (id: number) => `/api/mobile/safe-space/cases/${id}`,
    messages: (id: number) => `/api/mobile/safe-space/cases/${id}/messages`,
    attachment: (id: number, attachmentId: number) =>
      `/api/mobile/safe-space/cases/${id}/attachments/${attachmentId}`,
  },
} as const;

/** True when a path belongs to the versioned mobile surface. */
export const isMobileRoute = (url: string) => url.startsWith("/api/mobile");
