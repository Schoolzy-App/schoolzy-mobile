/**
 * Centralized query keys. Hierarchical so a parent key invalidates every child:
 * `invalidateQueries({ queryKey: queryKeys.students.all })` clears the list and
 * every per-student profile.
 */
export const queryKeys = {
  students: {
    all: ["students"] as const,
    list: () => [...queryKeys.students.all, "list"] as const,
    profile: (studentSeasonId: number) =>
      [...queryKeys.students.all, "profile", studentSeasonId] as const,
    /** Paging is the infinite query's; the category chip is part of the key. */
    reports: (studentSeasonId: number, category?: number) =>
      [...queryKeys.students.all, "reports", studentSeasonId, category ?? "all"] as const,
    /**
     * Under `students` so a push (which invalidates `students.all`) refreshes
     * it too. Paging is the infinite query's.
     */
    behaviour: (studentSeasonId: number) =>
      [...queryKeys.students.all, "behaviour", studentSeasonId] as const,
  },

  settings: {
    all: ["settings"] as const,
    behaviourNotifications: () =>
      [...queryKeys.settings.all, "behaviourNotifications"] as const,
  },

  agenda: {
    all: ["agenda"] as const,
    /** `date` is the yyyy-mm-dd key so the cache is per day, not per timestamp. */
    byDate: (studentSeasonId: number, date?: string) =>
      [...queryKeys.agenda.all, studentSeasonId, date ?? "today"] as const,
  },

  parentDashboard: {
    all: ["parentDashboard"] as const,
    root: (date?: string) =>
      [...queryKeys.parentDashboard.all, "root", date ?? "today"] as const,
    quickActions: () =>
      [...queryKeys.parentDashboard.all, "quickActions"] as const,
    catalog: () => [...queryKeys.parentDashboard.all, "catalog"] as const,
  },
  parentProfile: {
    all: ["parentProfile"] as const,
    relatives: () => [...queryKeys.parentProfile.all, "relatives"] as const,
    relative: (id: number) =>
      [...queryKeys.parentProfile.all, "relative", id] as const,
    guardians: () => [...queryKeys.parentProfile.all, "guardians"] as const,
    lookup: (name: string) =>
      [...queryKeys.parentProfile.all, "lookup", name] as const,
    /** The signed-in parent's own record. */
    info: () => [...queryKeys.parentProfile.all, "info"] as const,
  },
  dashboard: {
    all: ["dashboard"] as const,
    today: (studentSeasonId: number) =>
      [...queryKeys.dashboard.all, "today", studentSeasonId] as const,
    needsAttention: (studentSeasonId: number) =>
      [...queryKeys.dashboard.all, "needsAttention", studentSeasonId] as const,
    latest: (studentSeasonId: number) =>
      [...queryKeys.dashboard.all, "latest", studentSeasonId] as const,
    financialSummary: (studentSeasonId: number) =>
      [...queryKeys.dashboard.all, "financialSummary", studentSeasonId] as const,
  },
  complaints: {
    all: ["complaints"] as const,
    /** Prefix of every filtered list — invalidating it refreshes them all. */
    list: () => [...queryKeys.complaints.all, "list"] as const,
    listByStatus: (status?: number) =>
      [...queryKeys.complaints.list(), status ?? "all"] as const,
    detail: (id: number) =>
      [...queryKeys.complaints.all, "detail", id] as const,
    /** The four create-form lookups, cached independently of the list. */
    lookups: (name: string) =>
      [...queryKeys.complaints.all, "lookup", name] as const,
  },
  gateRequests: {
    all: ["gateRequests"] as const,
    list: () => [...queryKeys.gateRequests.all, "list"] as const,
    detail: (id: number) =>
      [...queryKeys.gateRequests.all, "detail", id] as const,
    eligibility: () => [...queryKeys.gateRequests.all, "eligibility"] as const,
    students: () => [...queryKeys.gateRequests.all, "students"] as const,
    createOptions: (studentSeasonId: number) =>
      [...queryKeys.gateRequests.all, "createOptions", studentSeasonId] as const,
  },
  homeLocation: {
    all: ["homeLocation"] as const,
    overview: () => [...queryKeys.homeLocation.all, "overview"] as const,
  },
  busTracking: {
    all: ["busTracking"] as const,
    parent: () => [...queryKeys.busTracking.all, "parent"] as const,
    trip: () => [...queryKeys.busTracking.all, "trip"] as const,
    stops: (tripId: number) => [...queryKeys.busTracking.all, "stops", tripId] as const,
  },
  consentForms: {
    all: ["consentForms"] as const,
    /** Prefix of every filtered list — invalidating it refreshes both tabs. */
    list: () => [...queryKeys.consentForms.all, "list"] as const,
    listByStatus: (status?: string) =>
      [...queryKeys.consentForms.list(), status ?? "all"] as const,
    detail: (recipientId: number) =>
      [...queryKeys.consentForms.all, "detail", recipientId] as const,
    pendingCount: () => [...queryKeys.consentForms.all, "pendingCount"] as const,
  },
  learningPlan: {
    all: ["learningPlan"] as const,
    detail: (studentSeasonId: number) =>
      [...queryKeys.learningPlan.all, studentSeasonId] as const,
    reports: (studentSeasonId: number) =>
      [...queryKeys.learningPlan.all, studentSeasonId, "reports"] as const,
    report: (studentSeasonId: number, reportId: number) =>
      [...queryKeys.learningPlan.all, studentSeasonId, "reports", reportId] as const,
  },
  dailyBook: {
    all: ["dailyBook"] as const,
    /** Every month of one child's book. */
    child: (studentSeasonId: number) => [...queryKeys.dailyBook.all, studentSeasonId] as const,
    month: (studentSeasonId: number, month: string | null) =>
      [...queryKeys.dailyBook.child(studentSeasonId), "month", month ?? "latest"] as const,
    note: (studentSeasonId: number, noteId: number) =>
      [...queryKeys.dailyBook.child(studentSeasonId), "note", noteId] as const,
  },
  therapy: {
    all: ["therapy"] as const,
    /** Every month of one child's sessions. */
    child: (studentSeasonId: number) => [...queryKeys.therapy.all, studentSeasonId] as const,
    month: (studentSeasonId: number, month: string | null) =>
      [...queryKeys.therapy.child(studentSeasonId), "month", month ?? "latest"] as const,
    session: (studentSeasonId: number, sessionId: number) =>
      [...queryKeys.therapy.child(studentSeasonId), "session", sessionId] as const,
  },
  shadow: {
    all: ["shadow"] as const,
    child: (studentSeasonId: number) => [...queryKeys.shadow.all, studentSeasonId] as const,
    month: (studentSeasonId: number, month: string | null) =>
      [...queryKeys.shadow.child(studentSeasonId), "month", month ?? "latest"] as const,
  },
  behaviourPlan: {
    all: ["behaviourPlan"] as const,
    child: (studentSeasonId: number) => [...queryKeys.behaviourPlan.all, studentSeasonId] as const,
  },
  medication: {
    all: ["medication"] as const,
    child: (studentSeasonId: number) => [...queryKeys.medication.all, studentSeasonId] as const,
  },
  documentRequests: {
    all: ["documentRequests"] as const,
    list: () => [...queryKeys.documentRequests.all, "list"] as const,
    detail: (id: number) =>
      [...queryKeys.documentRequests.all, "detail", id] as const,
    createOptions: () =>
      [...queryKeys.documentRequests.all, "createOptions"] as const,
  },

  parentsEvening: {
    all: ["parentsEvening"] as const,
    list: () => [...queryKeys.parentsEvening.all, "list"] as const,
    /** Prefix of every child's teachers — invalidating it refreshes them all. */
    teachersAll: () => [...queryKeys.parentsEvening.all, "teachers"] as const,
    teachers: (eveningId: number, studentId: number) =>
      [...queryKeys.parentsEvening.teachersAll(), eveningId, studentId] as const,
    myBookings: () => [...queryKeys.parentsEvening.all, "myBookings"] as const,
  },
  counsellorAppointments: {
    all: ["counsellorAppointments"] as const,
    list: (studentId: number) =>
      [...queryKeys.counsellorAppointments.all, "list", studentId] as const,
    counsellors: (studentId: number) =>
      [...queryKeys.counsellorAppointments.all, "counsellors", studentId] as const,
    slots: (studentId: number, counsellorId: number) =>
      [...queryKeys.counsellorAppointments.all, "slots", studentId, counsellorId] as const,
    detail: (studentId: number, id: number) =>
      [...queryKeys.counsellorAppointments.all, "detail", studentId, id] as const,
  },

  newsletters: {
    all: ["newsletters"] as const,
    list: (audience: "parent" | "student" = "parent") =>
      [...queryKeys.newsletters.all, "list", audience] as const,
    detail: (source: number, id: number, audience: "parent" | "student" = "parent") =>
      [...queryKeys.newsletters.all, "detail", audience, source, id] as const,
  },

  healthProfile: {
    all: ["healthProfile"] as const,
    overview: (studentSeasonId: number) =>
      [...queryKeys.healthProfile.all, "overview", studentSeasonId] as const,
    edit: (studentSeasonId: number) =>
      [...queryKeys.healthProfile.all, "edit", studentSeasonId] as const,
  },

  payments: {
    all: ["payments"] as const,
    due: (studentSeasonId: number, all = false) =>
      [...queryKeys.payments.all, "due", studentSeasonId, { all }] as const,
    /**
     * Paging is handled by the infinite query, not the key; the kind filter
     * is part of it, since each chip is its own list.
     */
    history: (studentSeasonId: number, type?: number) =>
      [...queryKeys.payments.all, "history", studentSeasonId, type ?? "all"] as const,
    categories: () => [...queryKeys.payments.all, "categories"] as const,
    walletCategories: () => [...queryKeys.payments.all, "walletCategories"] as const,
    igAccountOptions: (studentSeasonId: number) =>
      [...queryKeys.payments.all, "igAccountOptions", studentSeasonId] as const,
  },

  cafeteria: {
    all: ["cafeteria"] as const,
    meals: () => [...queryKeys.cafeteria.all, "meals"] as const,
    mealItems: (mealId: number) =>
      [...queryKeys.cafeteria.all, "items", mealId] as const,
    /** `date` is the yyyy-mm-dd key so the cache is per day. */
    orders: (studentSeasonId: number, date?: string) =>
      [
        ...queryKeys.cafeteria.all,
        "orders",
        studentSeasonId,
        date ?? "today",
      ] as const,
    paymentOptions: (studentSeasonId: number) =>
      [...queryKeys.cafeteria.all, "paymentOptions", studentSeasonId] as const,
  },

  notifications: {
    all: ["notifications"] as const,
    /** Single key: paging is handled by the infinite query, not the key. */
    list: () => [...queryKeys.notifications.all, "list"] as const,
    recent: () => [...queryKeys.notifications.all, "recent"] as const,
    unreadCount: () =>
      [...queryKeys.notifications.all, "unreadCount"] as const,
  },

  wallet: {
    all: ["wallet"] as const,
    balance: (studentSeasonId: number) =>
      [...queryKeys.wallet.all, "balance", studentSeasonId] as const,
    balances: () => [...queryKeys.wallet.all, "balances"] as const,
  },

  timetable: {
    all: ["timetable"] as const,
    /** `date` is the yyyy-mm-dd key so the cache is per day, not per timestamp. */
    byDate: (studentSeasonId: number, date?: string) =>
      [...queryKeys.timetable.all, studentSeasonId, date ?? "today"] as const,
  },

  currentUser: {
    all: ["currentUser"] as const,
  },

  home: {
    all: ["home"] as const,
  },

  /** The student app's own data (student tokens only). */
  student: {
    all: ["student"] as const,
    me: () => [...queryKeys.student.all, "me"] as const,
    home: () => [...queryKeys.student.all, "home"] as const,
    dashboard: () => [...queryKeys.student.all, "dashboard"] as const,
    attendance: (from?: string, to?: string, status?: string) =>
      [...queryKeys.student.all, "attendance", from ?? "", to ?? "", status ?? "all"] as const,
    calendar: (from: string, to: string) => [...queryKeys.student.all, "calendar", from, to] as const,
    classMeetings: (from?: string, to?: string) =>
      [...queryKeys.student.all, "classMeetings", from ?? "", to ?? ""] as const,
    classMeeting: (id: number) => [...queryKeys.student.all, "classMeeting", id] as const,
    behaviour: () => [...queryKeys.student.all, "behaviour"] as const,
    homeworks: () => [...queryKeys.student.all, "homeworks"] as const,
    exams: () => [...queryKeys.student.all, "exams"] as const,
    selfTests: () => [...queryKeys.student.all, "selfTests"] as const,
    selfTestSetup: () => [...queryKeys.student.all, "selfTestSetup"] as const,
    selfTestAvailable: (subjectId: number, difficulty: string) =>
      [...queryKeys.student.all, "selfTestAvailable", subjectId, difficulty] as const,
    selfTest: (id: number) => [...queryKeys.student.all, "selfTest", id] as const,
    selfTestResult: (id: number) => [...queryKeys.student.all, "selfTestResult", id] as const,
    exam: (id: number) => [...queryKeys.student.all, "exam", id] as const,
    examSession: (id: number) => [...queryKeys.student.all, "examSession", id] as const,
    examResult: (submissionId: number) => [...queryKeys.student.all, "examResult", submissionId] as const,
    homework: (id: number) => [...queryKeys.student.all, "homework", id] as const,
    homeworkGrade: (submissionId: number) => [...queryKeys.student.all, "homeworkGrade", submissionId] as const,
    materials: (subjectId?: number) => [...queryKeys.student.all, "materials", subjectId ?? "all"] as const,
    material: (id: number) => [...queryKeys.student.all, "material", id] as const,
    timetableWeek: (date?: string) =>
      [...queryKeys.student.all, "timetableWeek", date ?? "current"] as const,
    subject: (subjectId: number) =>
      [...queryKeys.student.all, "subject", subjectId] as const,
    people: (subjectId: number) =>
      [...queryKeys.student.all, "people", subjectId] as const,
    todo: (subjectId?: number) =>
      [...queryKeys.student.all, "todo", subjectId ?? "all"] as const,
    grades: () => [...queryKeys.student.all, "grades"] as const,
  },

  safeSpace: {
    all: ["safeSpace"] as const,
    categories: () => [...queryKeys.safeSpace.all, "categories"] as const,
    list: () => [...queryKeys.safeSpace.all, "list"] as const,
    detail: (id: number) => [...queryKeys.safeSpace.all, "detail", id] as const,
  },

  /** The school's mobile feature switches (GET /api/v1/features). */
  features: {
    all: ["features"] as const,
  },
} as const;
