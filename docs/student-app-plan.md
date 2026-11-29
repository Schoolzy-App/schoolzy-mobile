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

## Status (2026-11-29)

| Phase | Mobile | Backend |
|---|---|---|
| 0 — login and routing | done | built (PR 266, not merged) |
| 1 — classroom + new Home | done; Home redesign in review | built (PR 274 for Home, not merged) |
| 2 — homework | in review (needs a store build for PDFs) | built (PR 276, not merged) |
| 3 — exams | in review | built (PR 276, not merged) |
| 4 — self-tests | in review | built (PR 276, not merged) |
| 5 — timetable, attendance, calendar, meetings, materials, newsletters, behaviour, notifications | in review | built (PR 275, not merged) |
| 6 — release | todo | — |
| Safe Space | done in the app; on/off per app (S.5) todo | built (PR 266, not merged) |

The mobile PRs into `feature/student-app` are stacked: merge them in order
(each PR description links its own diff).

## Demo mode (see the screens without a server)

Run the student app in a browser with made-up data. No login, nothing is sent
to any server:

```
$env:EXPO_WEB_PREVIEW="1"; $env:EXPO_PUBLIC_DEMO_MODE="student"; $env:EXPO_PUBLIC_ENABLE_STUDENT_APP="1"; $env:EXPO_PUBLIC_ENABLE_SAFE_SPACE="1"; npx expo start --web --port 19006
```

- `EXPO_WEB_PREVIEW` turns on web and stubs the native-only libraries
  (`app.config.ts`, `metro.config.js`). Store builds never set it.
- Demo mode only works in a development bundle (`__DEV__`), so a release
  build can't start in it. The data is in `services/demo/demoAdapter.ts`.
- Screenshots and a recording of the flow are in `docs/demo/student-app/`.
- Home edge cases from the browser console, then switch tab and back:
  `__schoolzyDemoDashboard = { behaviour: null, today: null, failedSections: ["today"] }`.
- `process.env.APP_VARIANT` isn't inlined into the web bundle, so the browser
  demo is always Brighton unless you change the fallback in `apps/index.ts`
  locally (the `home-*.jpg` screenshots were taken that way, in Schoolzy purple).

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
| 0.1 | Backend | Allow `Student` in `ResolveMobileProfileAsync`; `ProfileId` = `Student.Id`, `ProfileName` = student name | done (Schoolzy-LMS branch `feature/wellbeing-safe-space`) |
| 0.2 | Backend | `Student` / `Parent` authorization policies; apply `Parent` to all existing parent controllers | done (Schoolzy-LMS branch `feature/wellbeing-safe-space`) |
| 0.3 | Backend | `StudentSelfResolver`: token → current `StudentSeason` (shared by all student endpoints) | done (Schoolzy-LMS branch `feature/wellbeing-safe-space`) |
| 0.4 | Mobile | Read `UserType`/`ProfileName` from login; store with the session | done |
| 0.5 | Mobile | `role` in `AuthContext`; refuse unknown types; old stored sessions count as parent | done |
| 0.6 | Mobile | `RootNavigator` switches between parent app and student app | done |
| 0.7 | Mobile | Student shell: tabs (Home, To-do, Timetable, Account) with placeholder screens | done (Calendar tab renamed Timetable on 2026-11-29) |
| 0.8 | Mobile | Push notifications: student notification routing (homework/exam/grade) | done: Homework (4) opens the homework, Exam (3) the exam (phases 2–3), Meeting (1), Timetable (2) and Wellbeing (30) added with 5.6; the server sends no grade notification yet |
| 0.9 | Backend | Student tokens can register a push device (Notifications is open to both account types) | done (Schoolzy-LMS branch `feature/wellbeing-safe-space`) |
| 0.10 | Backend | `GET api/mobile/student/me` (name, code, class, year) + end-to-end login tests | done (merged into `feature/wellbeing-safe-space`) |
| 0.11 | Mobile | Account screen reads `student/me` | done |

Phase 0 on the backend ships with the Wellbeing branch:
[Bennu-Tech/Schoolzy-LMS PR 266](https://github.com/Bennu-Tech/Schoolzy-LMS/pull/266),
which needs PR 264 (shared booking picker) merged first. Nothing is merged
to `Dev` or deployed yet, so no student can sign in on a real server until
then. A student with no active season is refused at login ("This student
account is not active.").

### Phase 1 — classroom (read-only)

| # | Track | Task | Status |
|---|---|---|---|
| 1.1 | Backend | `GET api/mobile/student/home` — subject cards, due soon, counters (from `StudentClassroomService`) | done |
| 1.2 | Backend | `GET api/mobile/student/subjects/{id}` and `…/{id}/people` — classwork / people / grades tabs | done; People sends names and initials only, no classmate photos |
| 1.3 | Backend | `GET api/mobile/student/todo?subjectId=` — Assigned / Missing / Done in one call | done |
| 1.4 | Backend | `GET api/mobile/student/grades` | done |
| 1.5 | Mobile | Student Home (subject cards in our card style, due-soon list, counters) | done |
| 1.6 | Mobile | Subject screen with Classwork / People / Grades segmented tabs | done |
| 1.7 | Mobile | To-do screen (Assigned / Missing / Done) | done |
| 1.8 | Mobile | Grades screen (from a "My grades" card on Home) | done |
| 1.9 | Backend | `GET api/mobile/student/dashboard` + `GET student/me/photo` (header, today, attendance, behaviour, bell count, due soon, latest results, average, subjects; `failedSections`) | done (Schoolzy-LMS PR 274, branch `feat/student-dashboard-api`) |
| 1.10 | Mobile | Home redesign approved by the owner on 2026-11-29: header with photo, full name, Year/Class/code chips and bell; Today; 4 stat tiles (behaviour hidden when off); Due soon; Latest results; subject strip; Safe Space. Bell opens the notifications inbox. Calendar tab renamed Timetable | in review (PR into `feature/student-app`); screenshots `docs/demo/student-app/home-*.jpg` |

Phase 1 on the backend is on Schoolzy-LMS branch `feature/student-classroom` (from
`feature/wellbeing-safe-space`, because it needs the student login and
`StudentSelfResolver`). Not pushed yet. It's the same data as the web portal
(`IStudentClassroomService`), and the student and class come from the token.
Enums are lowercase strings. Homework and exam dates are school-local with no
time zone, and the app shows them as they come. Rows don't open anything yet;
homework and exam screens come with phases 2 and 3.

### Phase 2 — homework

| # | Track | Task | Status |
|---|---|---|---|
| 2.1 | Backend | `GET student/homeworks` (paged), `GET student/homeworks/{id}` (instructions, attachments, questions without answers) | done (Schoolzy-LMS PR 276) |
| 2.2 | Backend | `POST student/homeworks/{id}/submit` — same DTO as the web (`StudentHomeworkSubmitDto`), idempotent, one submission | done (PR 276; plus `submit-with-files`) |
| 2.3 | Backend | `GET student/homeworks/submissions/{id}/grade` | done (PR 276) |
| 2.4 | Mobile | Question components for all 7 types: MCQ, True/False, Short answer, Essay, True/False with correction, Multiple answers, Sentence matching | in review: `components/questions/QuestionView.tsx` + `ReviewQuestionView.tsx`, model `types/questions.ts` (the PR 276 shape) |
| 2.5 | Mobile | Homework list + details + attachments (reuse `PdfScreen`) | in review; teacher files are API paths with the bearer token (PR 276 doc update pending) |
| 2.6 | Mobile | Answer and submit flow (draft kept locally until submit, confirm dialog, `useIdempotentMutation`) | in review |
| 2.7 | Mobile | My grade screen (score, feedback, answer vs correct) | in review |

### Phase 3 — exams

| # | Track | Task | Status |
|---|---|---|---|
| 3.1 | Backend | `GET student/exams`, `GET student/exams/{id}` (header only until started) | done (PR 276) |
| 3.2 | Backend | `POST student/exams/{id}/start` → questions + server `StartedAt`/`EndsAt` | done (PR 276) |
| 3.3 | Backend | `POST student/exams/{id}/submit` — **reject after the deadline** (server-side timer) | done (PR 276; 60 s grace) |
| 3.4 | Backend | `GET student/exams/submissions/{id}/grade` | done (PR 276) |
| 3.5 | Mobile | Exam list, start screen, "not open yet" / closed states | in review |
| 3.6 | Mobile | Exam taking screen: server-based countdown, auto-submit at zero, survives app background/kill (resume from `StartedAt`), answers saved locally | in review (`components/questions/TimedAnswering.tsx`) |
| 3.7 | Mobile | Exam result screen | in review |

### Phase 4 — self-tests (practice)

| # | Track | Task | Status |
|---|---|---|---|
| 4.1 | Backend | Endpoints for SelfTest Index / Create / AvailableCount / Take / Submit / Result | done (PR 276) |
| 4.2 | Mobile | Build a practice test (subject, difficulty, count, timer), take it (reuses phase 2/3 question components), result | in review; progress + history, same timer as exams |

### Phase 5 — the rest

The backend for 5.1–5.6, 5.8 and 5.9 is Schoolzy-LMS PR 275
(`docs/mobile-api/student-portal-endpoints.md`).

| # | Track | Task | Status |
|---|---|---|---|
| 5.1 | Both | Materials (`student/materials`): list with subject chips (Account), detail; PDFs and images open in the viewer; material rows on the Subject page open it | in review. Video/audio/other files need `expo-file-system` + `expo-sharing` (or `expo-video`): a store build, not done |
| 5.2 | Both | Calendar (`student/calendar`): month grid with dots, the day's homework/exams/meetings | in review |
| 5.3 | Both | Timetable tab: the week (`student/timetable/week`), substitutes, holidays, previous/next week | in review |
| 5.4 | Both | Class meetings (`student/class-meetings`): upcoming/past, detail with Join online, cancelled banner | in review; membership check done on the server |
| 5.5 | Both | Attendance (`student/attendance`): range + status chips, totals, paged; from the Timetable tab and the Home tile | in review |
| 5.6 | Both | Notifications: inbox from the Home bell and Account (unread badge); taps and pushes open the student screen | in review |
| 5.7 | Both | Profile (read-only) + change password + biometric | done (Account: `student/me`, change password; biometrics shared with the parent app) |
| 5.8 | Both | Newsletters: the parent screens pick `student/newsletters` by role; no read state (no Unread chip or dots); from Account | in review |
| 5.9 | Both | Behaviour points (`student/behaviour`): totals, house rank, next certificate, certificates, history; from Home's tile and Account; only when the school has Behaviour on | in review |

### Phase 6 — release

| # | Task | Status |
|---|---|---|
| 6.1 | Test with real student accounts on dev (one per school variant) | todo: needs PRs 266, 274, 275, 276 on a server |
| 6.2 | Check a parent and a student on the same phone (sign out → sign in, biometrics, push) | todo (device) |
| 6.3 | Update the user manual and store listing text | todo |
| 6.4 | New store build: `expo-document-picker` (homework PDFs, 2.10); add `expo-file-system` + `expo-sharing` for material videos (5.1) in the same build if wanted | todo |
| 6.5 | Set each app's `webUrl` (teacher homework/exam files are web-site paths) | waiting for the web addresses |

## Decisions (2026-11-27)

- **Newsletters:** students see them (5.8).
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

| # | Track | Task | Status |
|---|---|---|---|
| 2.8 | Backend | Homework submission attachments (table, multipart submit, teacher download) | done (PR 276) |
| 2.9 | Mobile | Attach photos to a homework answer (camera + gallery) | in review |
| 2.10 | Mobile | Attach files (PDF) — adds `expo-document-picker`, next store build | in review; **needs a store build** |

## Safe Space (student side of the Wellbeing task)

A private channel where a student tells the school about something affecting
their wellbeing — bullying, harassment, abuse, feeling unsafe or down — and
chooses whether the school knows who they are.

It's separate from the parent app's **Wellness** screens, which are the
medical/health profile. Different module, different name.

**Where it lives.** Safe Space has no web backend of its own. It's the
student-facing source of **one Wellbeing task**: A4 in
`Schoolzy-LMS/WebApp/docs/product/2026-11-27-uae-gap-tasks.md`. That task
builds everything once:
- one handler list
- one case inbox with two sources: staff concerns, and student Safe Space
  reports
- case file (sessions, referral, closing)
- mood check-in and surveys
- counsellor booking
- an aggregate report

The student app only consumes that task's API. (Decided 2026-11-27 with the
owner, so the base isn't built twice.)

### What the student can do (mobile)

1. **Open Safe Space:** a card on Home. Their own reports, plus a short "who
   reads this" note.
2. **New report:**
   - Pick a category: Bullying, Harassment, Feeling unsafe, Stress or anxiety,
     Family or home, Online safety, Something else.
   - Write what happened.
   - Add up to 3 photos (optional).
   - Mark it urgent: "I need help today".
3. **Choose who they are**, explicitly, for each report; there's no default:
   - **Share my name.** The school sees name and class.
   - **Hide my name.** The school sees the report but never who sent it.
4. **Follow up:** the report has a status (Sent, Seen, In progress, Closed)
   and a message thread with the school, which works for hidden-name reports
   too.
5. **Urgent reports** show who to contact right away (school number, child
   helpline 16000) on the confirmation screen, because a hidden-name report
   can't be acted on in person.

### Requirements on the shared Wellbeing backend

These student-side rules are requirements of the Wellbeing task. They aren't
built separately here.

**Who can see reports (built once under Wellbeing)**
- **Named people only, not a role.** One handler list for all of Wellbeing.
  This plan's earlier `SafeSpaceHandlers` table is now the shared list, for
  example `WellbeingHandlers` (`UserId`, `SchoolId`, `AddedByUserId`,
  `AddedAt`).
  - A membership check runs on every case endpoint and page.
  - Admins and super admins don't get in by role; they have to be on the list.
- **The list** is managed on one owner-level page.
  - Every add or remove is written to the system log.
  - The handlers already on the list are notified.
- **Opening a case is logged** (who, when), and handlers can see that log.
- **Safe Space reports land in the Wellbeing inbox.** Their source is
  `SafeSpace`, next to the staff-concern source. They follow the same inbox
  rules: urgent first, status and category filters, a thread, internal notes.
- **Handler notifications never carry report text or a student's name.**
- **Naming of tables, policies and the source value** is decided in the
  Wellbeing task. The names here are suggestions.

**How "hide my name" is kept**
- **A hidden-name report has no student id on its row.** Ownership goes in a
  separate owner table as `HMAC(userId, server secret)`, which handler queries
  never join.
  - The student's "my reports" query hashes their own id to find them.
  - Replies reach the student the same way.
- **Nothing else gives the student away:**
  - No class, grade or device info is stored on a hidden-name report.
  - Photos are re-encoded on the server to strip EXIF, since photos carry GPS
    location and phone model.
  - The created time is shown to handlers rounded to the hour.
- **Push notifications to the student** say only "You have a reply in Safe
  Space", with no report text, in case someone else sees the lock screen.
- **What this does not protect against:** someone with both the database and
  the server secret could match hashes to students. The app says "the school
  can't see your name" and promises nothing more.
- **Shared-name reports** store the student id normally. A handler can
  attach one to that student's Wellbeing case file.
- **Hidden-name reports are never attached to a case file.**

### API the student app expects (mobile, `Student` policy)

> **Built (2026-11-27):** the final contract is in [`wellbeing-api-spec.md`](wellbeing-api-spec.md)
> (Schoolzy-LMS branch `feature/wellbeing-safe-space`). Routes below are unchanged; shapes differ
> slightly (`canReply`, `caseId` only in the route). Mood, surveys and counsellor booking are under
> `api/mobile/wellbeing`; push types 30/31 are listed there.

Served by the Wellbeing backend. The routes below are what the mobile screens
are built against; if the Wellbeing task picks other routes, only
`services/api/safeSpace.ts` and `types/api/safeSpace.ts` change.

| Method | Route | Notes |
|---|---|---|
| GET | `api/mobile/safe-space/categories` | `[{ id, name }]` |
| GET | `api/mobile/safe-space/cases` | the student's own reports, newest first |
| GET | `api/mobile/safe-space/cases/{id}` | detail + messages; 404 if not theirs |
| POST | `api/mobile/safe-space/cases` | multipart: `categoryId`, `description`, `shareIdentity`, `isUrgent`, `attachments[]` (≤3 images); `Idempotency-Key` |
| POST | `api/mobile/safe-space/cases/{id}/messages` | `{ text }`; refused when Closed |
| GET | `api/mobile/safe-space/cases/{id}/attachments/{attachmentId}` | binary |

### Tasks

The handler list, inbox, case detail, access log, handler-list page, and
the backend for reports, threads and notifications are all **Wellbeing task
(A4) work**, so they aren't listed here. What stays here is the student app.

| # | Track | Task | Depends on | Status |
|---|---|---|---|---|
| S.1 | Mobile | API types, service, hooks | — | done |
| S.2 | Mobile | Safe Space home (my reports), New report form, Report detail with thread | — | done |
| S.3 | Mobile | Switch to the final Wellbeing routes and shapes (see `wellbeing-api-spec.md`); test end to end | Wellbeing mobile API (built, PR to Dev) | done in the app (`canReply`, `data: true` on reply, JPEG/PNG ≤ 8 MB, 4000-char limit, server category ids). End-to-end test waits for PR 266 on a server |
| S.4 | Mobile | Push routing for "reply in Safe Space" | Wellbeing student push | done (type 31 → the case; not tested on a device) |
| S.5 | Mobile | Turn on `safeSpace` per app | S.3 | todo |

### Open questions for the school

- **Child protection.** If a hidden-name report says a child is in danger,
  what does the school's policy say? The design can't reveal the name, so the
  urgent screen points the student to people who can act right away. Someone
  at the school should approve that wording.
- **Who handles reports when the assigned people are away.** A second handler,
  or e-mail forwarding? (Shared with the Wellbeing task.)
- **Should parents ever be told?** As designed, never automatically.
- **Arabic copy** for the whole module. The wording here matters more than
  anywhere else in the app.
