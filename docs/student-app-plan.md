# Student App — plan and task breakdown

Branch: `feature/student-app` (from `main`, v3.1.0).

Goal: a student who signs in to the mobile app gets every feature of the web
student portal (the Google-Classroom-style area in
`Schoolzy-LMS/WebApp/SchoolzyApp/Areas/Student`), in the mobile app's own
design. A parent or relative who signs in keeps today's parent app. One app,
one login screen; the account type decides which app you get.

## Where things stand (checked 2026-11-27)

- **Web:** the student portal is complete — 14 controllers (Dashboard, Subject,
  Todo, Grades, Calendar, Homework, Exam, SelfTest, Material, Attendance,
  Timetable, ClassMeeting, Notification, Profile).
- **Mobile API (`MobileApp/Schoolzy.Mobile.Api`):** students **cannot log in**.
  `AuthAppService.ResolveMobileProfileAsync` (`AuthAppService.cs:445-466`)
  accepts only `Parent` and `Relative` and returns 403 for everything else.
  `StudentAccessService` and `CurrentUserProfileResolver` are parent-only too.
- **Mobile API has no student endpoints.** Every `api/mobile/students/{id}/…`
  route is a *parent viewing a child*. There is nothing for submitting
  homework or exams, self-tests, materials or the classroom view.
- **Login response already carries `UserType`** (`LoginResponseDto`) and the JWT
  has a `UserType` claim — enough for the app to pick a version.

So the work is two tracks: **backend** (Schoolzy-LMS repo, mobile API) and
**mobile** (this repo). Mobile screens for a feature can't ship before that
feature's endpoints exist.

## Security model

1. **The server decides, the app only routes.** The app reads `UserType` from
   the login response to pick the parent or student navigator. That is UX, not
   security — every student endpoint must check on the server.
2. **Student endpoints never take a student id from the client.** They resolve
   the student from the token (`sub` → `Student.UserId` → current
   `StudentSeason`), like the web's `StudentClassScope.SeasonsOf`. A student can
   only ever reach their own data.
3. **A role policy per controller group:** `[Authorize(Policy = "Student")]`
   on student controllers (claim `UserType == "Student"`), and a `Parent`
   policy (Parent/Relative) on the existing parent controllers so a student
   token is refused there.
4. **Unknown account types are refused** by both the server (403, as today)
   and the app (signs out and shows "not supported").
5. **Fix the web gaps while porting:** `ClassMeeting.Events/Detail` don't
   check class membership; the exam timer is enforced only in the browser —
   the API must reject a submission after `StartedAt + DurationMinutes`
   (plus a small grace period).
6. **Sessions:** on sign-out the app clears tokens and the whole query cache
   (already done), so a parent and a student sharing a phone never see each
   other's data. Biometric enrollment is per account (already done).

## Tasks

### Phase 0 — login and routing

| # | Track | Task | Status |
|---|---|---|---|
| 0.1 | Backend | Allow `Student` in `ResolveMobileProfileAsync`; `ProfileId` = `Student.Id`, `ProfileName` = student name | todo |
| 0.2 | Backend | `Student` / `Parent` authorization policies; apply `Parent` to all existing parent controllers | todo |
| 0.3 | Backend | `StudentSelfResolver`: token → current `StudentSeason` (shared by all student endpoints) | todo |
| 0.4 | Mobile | Read `UserType`/`ProfileName` from login; store with the session | done |
| 0.5 | Mobile | `role` in `AuthContext`; refuse unknown types; old stored sessions count as parent | done |
| 0.6 | Mobile | `RootNavigator` switches between parent app and student app | done |
| 0.7 | Mobile | Student shell: tabs (Home, To-do, Calendar, Account) with placeholder screens | done |
| 0.8 | Mobile | Push notifications: student notification routing (homework/exam/grade) | todo |

### Phase 1 — classroom (read-only)

| # | Track | Task |
|---|---|---|
| 1.1 | Backend | `GET api/mobile/student/home` — subject cards, due soon, counters (from `StudentClassroomService`) |
| 1.2 | Backend | `GET api/mobile/student/subjects/{id}` — classwork / people / grades tabs |
| 1.3 | Backend | `GET api/mobile/student/todo?tab=assigned|missing|done` |
| 1.4 | Backend | `GET api/mobile/student/grades` |
| 1.5 | Mobile | Student Home (subject cards in our card style, due-soon list, counters) |
| 1.6 | Mobile | Subject screen with Classwork / People / Grades segmented tabs |
| 1.7 | Mobile | To-do screen (Assigned / Missing / Done) |
| 1.8 | Mobile | Grades screen |

### Phase 2 — homework

| # | Track | Task |
|---|---|---|
| 2.1 | Backend | `GET student/homeworks` (paged), `GET student/homeworks/{id}` (instructions, attachments, questions without answers) |
| 2.2 | Backend | `POST student/homeworks/{id}/submit` — same DTO as the web (`StudentHomeworkSubmitDto`), idempotent, one submission |
| 2.3 | Backend | `GET student/homeworks/submissions/{id}/grade` |
| 2.4 | Mobile | Question components for all 7 types: MCQ, True/False, Short answer, Essay, True/False with correction, Multiple answers, Sentence matching |
| 2.5 | Mobile | Homework list + details + attachments (reuse `PdfScreen`) |
| 2.6 | Mobile | Answer and submit flow (draft kept locally until submit, confirm dialog, `useIdempotentMutation`) |
| 2.7 | Mobile | My grade screen (score, feedback, answer vs correct) |

### Phase 3 — exams

| # | Track | Task |
|---|---|---|
| 3.1 | Backend | `GET student/exams`, `GET student/exams/{id}` (header only until started) |
| 3.2 | Backend | `POST student/exams/{id}/start` → questions + server `StartedAt`/`EndsAt` |
| 3.3 | Backend | `POST student/exams/{id}/submit` — **reject after the deadline** (server-side timer) |
| 3.4 | Backend | `GET student/exams/submissions/{id}/grade` |
| 3.5 | Mobile | Exam list, start screen, "not open yet" / closed states |
| 3.6 | Mobile | Exam taking screen: server-based countdown, auto-submit at zero, survives app background/kill (resume from `StartedAt`), answers saved locally |
| 3.7 | Mobile | Exam result screen |

### Phase 4 — self-tests (practice)

| # | Track | Task |
|---|---|---|
| 4.1 | Backend | Endpoints for SelfTest Index / Create / AvailableCount / Take / Submit / Result |
| 4.2 | Mobile | Build a practice test (subject, difficulty, count, timer), take it (reuses phase 2/3 question components), result |

### Phase 5 — the rest

| # | Track | Task |
|---|---|---|
| 5.1 | Both | Materials list + details with attachments |
| 5.2 | Both | Calendar (homework/exam due dates + class meetings) — reuse `WeekCalendar` |
| 5.3 | Both | Timetable (reuse parent `TimesheetScreen` components) |
| 5.4 | Both | Class meetings (detail, online link) — with the membership check |
| 5.5 | Both | Attendance (filters, paged) |
| 5.6 | Both | Notifications (list, unread count, mark read) |
| 5.7 | Both | Profile (read-only) + change password + biometric |

### Phase 6 — release

| # | Task |
|---|---|
| 6.1 | Test with real student accounts on dev (one per school variant) |
| 6.2 | Check a parent and a student on the same phone (sign out → sign in, biometrics, push) |
| 6.3 | Update the user manual and store listing text |

## Decisions (2026-11-27)

- **Newsletters:** students see them. Add 5.8 below.
- **Homework file answers:** a student can answer with a photo or a file.
  - Backend: a new `StudentHomeworkSubmissionAttachment` table, plus multipart on
    the submit endpoint. Limits: 5 files, 10 MB each; images and PDF.
  - Mobile: photos work with what's already installed (`expo-image-picker`).
    PDFs and other files need `expo-document-picker`. That's a **native
    dependency, so it ships in a new store build**, not over the air.
  - Web: teachers see and download the files when grading; the student's
    web submit page gets the same upload.
- **Which apps:** this repo builds three branded apps from one codebase
  (`apps/brighton.ts`, `apps/schoolzy.ts`, `apps/ajial.ts`), chosen with
  `APP_VARIANT`. Each has its own name, colours, logo, store listing and API
  server. Brighton runs on its production server today; Schoolzy and Ajial
  point at the dev server. The student app follows the same rule as the rest,
  so turning it on per app is just a flag in `apps/features.ts` (`studentApp`).

| # | Track | Task |
|---|---|---|
| 2.8 | Backend | Homework submission attachments (table, multipart submit, teacher download) |
| 2.9 | Mobile | Attach photos to a homework answer (camera + gallery) |
| 2.10 | Mobile | Attach files (PDF) — adds `expo-document-picker`, next store build |
| 5.8 | Both | Newsletters for students (same screens as the parent app, student endpoint) |

## Safe Space module (student wellbeing cases)

A private channel where a student tells the school about something affecting
their wellbeing — bullying, harassment, abuse, feeling unsafe or down — and
chooses whether the school knows who they are.

It's separate from the parent app's **Wellness** screens, which are the
medical/health profile. Different module, different name.

### What the student can do (mobile)

1. **Open Safe Space:** a card on Home. Their own cases, plus a short "who
   reads this" note.
2. **New case:**
   - Pick a category: Bullying, Harassment, Feeling unsafe, Stress or anxiety,
     Family or home, Online safety, Something else.
   - Write what happened.
   - Add up to 3 photos (optional).
   - Mark it urgent: "I need help today".
3. **Choose who they are**, explicitly, for each case; there's no default:
   - **Share my name.** The school sees name and class.
   - **Hide my name.** The school sees the case but never who sent it.
4. **Follow up:** the case has a status (Sent, Seen, In progress, Closed) and a
   message thread with the school, which works for hidden-name cases too.
5. **Urgent cases** show who to contact right away (school number, child
   helpline 16000) on the confirmation screen, because a hidden-name case can't
   be acted on in person.

### Who can see cases (web)

- **Assigned people only, not a role.** A new `SafeSpaceHandlers` table
  (`UserId`, `SchoolId`, `AddedByUserId`, `AddedAt`).
  - A custom authorization requirement checks membership on every case
    endpoint and page.
  - Roles and screen permissions don't grant access. Being an admin or super
    admin is not enough; you have to be on the list.
- **Who manages the list:** one owner-level setting page.
  - Every add or remove is written to the system log.
  - The handlers already on the list get a notification, so nobody can add
    themselves quietly.
- **Every time a case is opened, it's logged** (who, when). Handlers can see
  that log for their school.
- **Handler web pages:**
  - Case inbox: urgent first, then new; filter by status and category.
  - Case detail: thread, status change, internal notes only handlers see.
  - Handler list (owner only).
- **Notifications to handlers** (web, plus e-mail if wanted) never include the
  case text or the student's name, only "New Safe Space case (urgent)".

### How "hide my name" is kept

- **The case row has no student id.** Ownership goes in a separate
  `SafeSpaceCaseOwners` table as `HMAC(userId, server secret)`. A
  handler's query never joins it.
  - The student's "my cases" query hashes their own id to find their cases.
  - Replies reach the student the same way.
- **Nothing else gives the student away:**
  - No class, grade or device info is stored on a hidden-name case.
  - Photos are re-encoded on the server to strip EXIF, since photos carry GPS
    location and phone model.
  - The created time is shown to handlers rounded to the hour.
- **Push notifications to the student** say only "You have a reply in Safe
  Space", with no case text, in case someone else sees the lock screen.
- **What this does not protect against:** someone with both the database and
  the server secret could match hashes to students. The note in the app says
  "the school can't see your name". It doesn't promise more than that.
- **Shared-name cases** store the student id normally, so handlers can act in
  person.

### API (mobile, `Student` policy)

| Method | Route | Notes |
|---|---|---|
| GET | `api/mobile/safe-space/categories` | `[{ id, name }]` |
| GET | `api/mobile/safe-space/cases` | the student's own cases, newest first |
| GET | `api/mobile/safe-space/cases/{id}` | detail + messages; 404 if not theirs |
| POST | `api/mobile/safe-space/cases` | multipart: `categoryId`, `description`, `shareIdentity`, `isUrgent`, `attachments[]` (≤3 images); `Idempotency-Key` |
| POST | `api/mobile/safe-space/cases/{id}/messages` | `{ text }`; refused when Closed |
| GET | `api/mobile/safe-space/cases/{id}/attachments/{attachmentId}` | binary |

Shapes are in `types/api/safeSpace.ts`; the mobile screens are built against
them.

### Tasks

| # | Track | Task | Status |
|---|---|---|---|
| S.1 | Backend | Entities: `SafeSpaceCase`, `SafeSpaceCaseOwner` (HMAC), `SafeSpaceMessage`, `SafeSpaceAttachment`, `SafeSpaceHandler`, `SafeSpaceAccessLog`, categories lookup; migration | todo |
| S.2 | Backend | `SafeSpaceHandlerRequirement` authorization handler (membership, not role) | todo |
| S.3 | Backend | Mobile student endpoints above; EXIF strip; idempotent create | todo |
| S.4 | Web | Handler inbox, case detail (thread, status, internal notes), access log | todo |
| S.5 | Web | Owner page to assign handlers; audit + notify existing handlers | todo |
| S.6 | Backend | Notifications without case content (handlers + student push) | todo |
| S.7 | Mobile | API types, service, hooks | done |
| S.8 | Mobile | Safe Space home (my cases), New case form, Case detail with thread | done |
| S.9 | Mobile | Push routing for "reply in Safe Space" | todo |

### Open questions for the school

- **Child protection.** If a hidden-name case says a child is in danger, what
  does the school's policy say? The design can't reveal the name, so the
  urgent screen points the student to people who can act right away. Someone
  at the school should approve that wording.
- **Who handles cases when the assigned people are away.** A second handler,
  or e-mail forwarding?
- **Should parents ever be told?** As designed, never automatically.
- **Arabic copy** for the whole module. The wording here matters more than
  anywhere else in the app.
