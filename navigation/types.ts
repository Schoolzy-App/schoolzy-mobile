import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import type { StudentReport } from '@/services/mappers';
import type { ChildAvatarIcon } from '@/types/child';

// ─── Auth Stack ──────────────────────────────────────────────────────────────

export type AuthStackParamList = {
  Login: undefined;
  ForgotPassword: undefined;
  /** Step 2 carries the address the code was sent to. */
  VerifyOtp: { email: string };
  /** Step 3 carries the token returned by /auth/otp/verify. */
  ResetPassword: { email: string; resetToken: string };
};

export type AuthStackNavigationProp<T extends keyof AuthStackParamList> =
  NativeStackNavigationProp<AuthStackParamList, T>;

export type AuthStackScreenProps<T extends keyof AuthStackParamList> =
  NativeStackScreenProps<AuthStackParamList, T>;

// ─── Main Tab Stack ──────────────────────────────────────────────────────────

export type MainTabParamList = {
  Home: undefined;
  Chatting: undefined;
  /**
   * Placeholder route for the Requests tab. Pressing it navigates to the root
   * `Request` screen rather than rendering here — same pattern as `Chatting`.
   */
  Requests: undefined;
  /**
   * Placeholder for the optional Gate tab; pressing it pushes the root
   * `GateRequests` screen. Must not share that name, or tab screens'
   * `navigate("GateRequests")` would land on this placeholder.
   */
  GateTab: undefined;
  Account: undefined;
  Add: undefined;
};

export type MainTabScreenProps<T extends keyof MainTabParamList> =
  BottomTabScreenProps<MainTabParamList, T>;

// ─── Root Stack ──────────────────────────────────────────────────────────────

export type StudentProfileParams = {
  id: string;
  /** Numeric API id — required by every /api/mobile/students/* call. */
  studentSeasonId: number;
  name: string;
  year: string;
  activeBus?: boolean;
  allergies?: string;
  bloodType?: string;
  attendance?: string;
  avatarIcon?: ChildAvatarIcon;
};

export type ReportsParams = {
  studentName: string;
  studentSeasonId?: number;
};

export type WellnessParams = {
  studentName: string;
  studentSeasonId?: number;
  year?: string;
  activeBus?: boolean;
  allergies?: string;
  bloodType?: string;
  attendance?: string;
  avatarIcon?: ChildAvatarIcon;
};

export type WellnessEditParams = WellnessParams;

export type AgendaParams = {
  studentName: string;
  /** Required to load the agenda; optional only so older links still type-check. */
  studentSeasonId?: number;
};

export type TimesheetParams = {
  studentName: string;
  studentSeasonId?: number;
};

export type MealsParams = {
  studentName: string;
  studentSeasonId?: number;
};

export type BehaviourParams = {
  studentSeasonId: number;
  /** Shown until the summary loads; a notification tap may not have it. */
  studentName?: string;
};

export type FinancesParams = {
  studentName: string;
  studentSeasonId?: number;
};

/** The two fee streams a payment can belong to. */
export type PaymentFeeKind = "school" | "ig";

/**
 * What the parent tapped on the Finances screen — a shortcut that pre-fills the
 * payment form. It never decides the category or the IG account: those are
 * separate server-side lists the parent picks from explicitly.
 */
export type PaymentPrefill = {
  kind: PaymentFeeKind;
  /** Header label: "Installment 2", or the IG account name. */
  label: string;
  amountValue: number;
  /** Installments only. */
  dueDate?: string;
  /** IG only, for context on the header card. */
  subjects?: string[];
};

export type PaymentDetailsParams = {
  studentName: string;
  studentSeasonId?: number;
  /** Absent when the parent started a free-form payment. */
  prefill?: PaymentPrefill;
  /**
   * Wallet Top up: the category comes from `categories/wallet`, there are no
   * School / IG tabs, and the wallet itself isn't offered as a method.
   */
  topUp?: boolean;
};

export type ConfirmDepositParams = {
  studentName: string;
  studentSeasonId?: number;
  /** The numeric amount actually submitted to the API. */
  amountValue: number;
  /** Chosen in PaymentDetails — the online endpoint requires both. */
  categoryId: number;
  subjectAccountId?: number | null;
  categoryName?: string;
  /** What is being paid, for the confirmation header. */
  payingFor?: string;
};

/** `toast`: a message handed back by the form ("Relative saved."). */
export type RelativesParams = { toast?: string } | undefined;

/** Omit `relativeId` to create; pass one to edit that relative. */
export type AddRelativeParams = {
  relativeId?: number;
};

export type ComplaintDetailsParams = {
  complaintId: number;
  /** Shown in the header until the complaint loads. */
  title?: string;
};

export type RequestDetailsParams = {
  requestId: number;
  /** Shown in the header until the request loads. */
  title?: string;
};

export type PdfParams = {
  title: string;
  /** Absolute URL of the document to render. Falls back to the bundled sample. */
  uri?: string;
  /** Auth headers for protected file endpoints. */
  headers?: Record<string, string>;
  /**
   * What the file actually is. Health-profile attachments are photos, not PDFs,
   * and a PDF renderer shows nothing for them. Omit it and the viewer guesses
   * from the URL, then falls back to the other renderer if that guess fails.
   */
  kind?: "pdf" | "image";
};

/** One child's teachers in one evening; the screen can switch child. */
export type ParentsEveningTeachersParams = {
  eveningId: number;
  /** Student id (not the student-season id). */
  studentId: number;
};

/** Counsellor appointments; opens on this child when given. */
export type CounsellorAppointmentsParams = {
  /** Student id (not the student-season id). */
  studentId?: number;
};

export type CounsellorBookParams = {
  /** Student id (not the student-season id). */
  studentId: number;
};

export type CounsellorAppointmentDetailParams = {
  /** Student id (not the student-season id). */
  studentId: number;
  appointmentId: number;
};

export type NotificationParams = undefined;
export type EditParentInfoParams = undefined;
export type ComplaintsParams = undefined;
export type AddComplaintParams = undefined;
export type RequestParams = undefined;
export type AddRequestParams = undefined;
export type NewsletterParams = undefined;
export type ReportDetailParams = {
  studentSeasonId: number;
  /** The list row itself: the API has no single-report endpoint. */
  report: StudentReport;
};
export type NewsletterDetailParams = {
  /** 1 Newsletter (Announcement), 2 StudentReport (Letter). */
  source: 1 | 2;
  id: number;
  /** Shown while the detail loads. */
  title?: string;
};

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  /** The student app — see `StudentNavigator`. */
  Student: undefined;
  ChangePassword: undefined;
  ChatWithSchool: undefined;
  Relatives: RelativesParams;
  EditParentInfo: EditParentInfoParams;
  AddRelative: AddRelativeParams;
  Complaints: ComplaintsParams;
  ComplaintDetails: ComplaintDetailsParams;
  AddComplaint: AddComplaintParams;
  Request: RequestParams;
  RequestDetails: RequestDetailsParams;
  AddRequest: AddRequestParams;
  GateRequests: undefined;
  AddGateRequest: undefined;
  GateRequestDetails: { requestId: number };
  HomeLocation: undefined;
  HomeLocationDetails: { studentId: number };
  HomeLocationPicker: { studentId: number; mode: "set" | "change" };
  /** Parent: a child's bus, live. `studentId` preselects that child. */
  BusTracking: { studentId?: number } | undefined;
  /** Bus login: the only screen of the bus tracking mode. */
  BusTrip: undefined;
  ParentsEvenings: undefined;
  ParentsEveningTeachers: ParentsEveningTeachersParams;
  ParentsEveningBookings: undefined;
  CounsellorAppointments: CounsellorAppointmentsParams | undefined;
  CounsellorBook: CounsellorBookParams;
  CounsellorAppointmentDetail: CounsellorAppointmentDetailParams;
  ConsentForms: undefined;
  /** `recipientId` is the consent form recipient row (the notification's referenceId). */
  ConsentFormDetails: { recipientId: number };
  /**
   * A child's learning plan (People of Determination). A type-50 notification
   * sends only the studentSeasonId; the name shows until the plan loads.
   */
  LearningPlan: { studentSeasonId: number; studentName?: string };
  /** Approve the plan or ask for changes. */
  LearningPlanDecision: { studentSeasonId: number };
  /** One term progress report (#353); opening it marks it read for the school. */
  ProgressReport: { studentSeasonId: number; reportId: number };
  /**
   * A child's daily book (People of Determination). A type-52 notification
   * sends only the studentSeasonId.
   */
  DailyBook: { studentSeasonId: number; studentName?: string };
  /** One day's note with its replies. */
  DailyNote: { studentSeasonId: number; noteId: number; studentName?: string };
  /**
   * A child's therapy sessions (People of Determination). A type-53
   * notification sends only the studentSeasonId.
   */
  Therapy: { studentSeasonId: number; studentName?: string };
  /** One session: attendance, the therapist's summary, home activity. */
  TherapySession: { studentSeasonId: number; sessionId: number };
  /** A child's shadow teacher (People of Determination): who, when, attendance. */
  ShadowTeacher: { studentSeasonId: number; studentName?: string };
  /** A child's behaviour support plan (People of Determination): the parent part. */
  BehaviourPlan: { studentSeasonId: number; studentName?: string };
  StudentProfile: StudentProfileParams;
  Reports: ReportsParams;
  Wellness: WellnessParams;
  WellnessEdit: WellnessEditParams;
  Agenda: AgendaParams;
  Timesheet: TimesheetParams;
  Meals: MealsParams;
  Finances: FinancesParams;
  Behaviour: BehaviourParams;
  PaymentDetails: PaymentDetailsParams;
  ConfirmDeposit: ConfirmDepositParams;
  Pdf: PdfParams;
  Notification: NotificationParams;
  Newsletter: NewsletterParams;
  NewsletterDetail: NewsletterDetailParams;
  ReportDetail: ReportDetailParams;
};

export type RootStackNavigationProp<T extends keyof RootStackParamList> =
  NativeStackNavigationProp<RootStackParamList, T>;

export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

// ─── Student app ─────────────────────────────────────────────────────────────

export type StudentTodoTab = "assigned" | "missing" | "done";

export type StudentTabParamList = {
  StudentHome: undefined;
  /** Home's counters open a given segment. */
  StudentTodo: { tab?: StudentTodoTab } | undefined;
  /** Week timetable, attendance, due dates and meetings (was Calendar). */
  StudentTimetable: undefined;
  StudentAccount: undefined;
};

export type StudentStackParamList = {
  /** The tabs; a push notification can name the tab to open. */
  StudentMain: NavigatorScreenParams<StudentTabParamList> | undefined;
  ChangePassword: undefined;
  Pdf: PdfParams;
  /** Name and colour come from the Home card so the header shows at once. */
  StudentSubject: { subjectId: number; name: string; colorHex: string };
  StudentGrades: undefined;
  /** This year's attendance records and totals. */
  StudentAttendance: undefined;
  /** Homework/exam due dates and class meetings by month. */
  StudentCalendar: undefined;
  StudentClassMeetings: undefined;
  /** `title` shows while the meeting loads; a notification sends only the id. */
  StudentClassMeeting: { id: number; title?: string };
  StudentMaterials: undefined;
  StudentHomeworks: undefined;
  /** `title` shows while it loads; a notification sends only the id. */
  StudentHomework: { id: number; title?: string };
  StudentHomeworkGrade: { submissionId: number; title?: string };
  StudentExams: undefined;
  StudentExam: { id: number; title?: string };
  /** Starts or resumes the exam (the server keeps the same deadline). */
  StudentExamTake: { id: number; title?: string };
  StudentExamResult: { submissionId: number; title?: string; justSubmitted?: boolean };
  /** Practice tests: progress and history. */
  StudentSelfTests: undefined;
  StudentSelfTestNew: undefined;
  StudentSelfTestTake: { id: number };
  StudentSelfTestResult: { id: number; justSubmitted?: boolean; timeUp?: boolean };
  /** Behaviour points: totals, house, certificates and history. */
  StudentBehaviour: undefined;
  StudentMaterial: { id: number; title?: string };
  /** The parent app's newsletter screens, on the student endpoints. */
  Newsletter: NewsletterParams;
  NewsletterDetail: NewsletterDetailParams;
  /** The notifications inbox (the Home bell). */
  Notification: undefined;
  /** Demo mode only: every question type (shared question components). */
  QuestionsPreview: undefined;
  /** Safe Space — student wellbeing cases. */
  SafeSpace: undefined;
  NewSafeSpaceCase: undefined;
  SafeSpaceCase: { caseId: number };
};
