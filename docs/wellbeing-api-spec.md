# Wellbeing / Safe Space — Mobile API spec

Built in Schoolzy-LMS branch `feature/wellbeing-safe-space` (PR to `Dev`), project
`MobileApp/Schoolzy.Mobile.Api`. This is the contract the student app (task S.3)
and the parent app use. Written 2026-11-27.

## Basics

- **Envelope:** every JSON endpoint returns the usual
  `{ success, message, errors[], data }` (`ApiResponse<T>`).
  - On failure, `errors[0]` is a stable key such as `SafeSpaceChooseIdentity`.
    `message` is already translated.
- **Language:** send `Accept-Language: ar` or `en`. Category names, survey text
  and `message` come back in that language.
- **Who can call what:**
  - The `Student` policy needs claim `UserType == "Student"`. Students can now log
    in (plan tasks 0.1–0.3 are done in the same PR).
  - Parent endpoints need `Parent` or `Relative`.
  - A token of the wrong kind gets **403**.
  - A record that isn't the caller's gets **404**, never 403.
- **No student id from the client** on student endpoints. The server uses the
  token's user.
- **Dates:** UTC ISO-8601. Exceptions:
  - `preferredDate` is a date only (`yyyy-MM-dd`).
  - `confirmedAt` is local school time.
- **Status codes:**

  | Code | Meaning |
  |---|---|
  | 200 | OK |
  | 400 | Validation; see `errors[0]` |
  | 401 | No token or token expired |
  | 403 | Wrong account type |
  | 404 | Not found, or not yours |

## Safe Space (student) — `api/mobile/safe-space`

Same routes as the plan; only the shapes below changed a little (marked ✱).

### GET `categories`
`data: [{ id: number, name: string }]`, in display order:

| id | English name |
|---|---|
| 3 | Bullying |
| 7 | Harassment |
| 8 | Feeling unsafe |
| 9 | Stress or anxiety |
| 2 | Family or home |
| 10 | Online safety |
| 99 | Something else |

Don't hard-code the ids. Use what the endpoint returns.

### GET `cases`
The student's reports, newest first. This includes hidden-name ones (found by the owner hash).

```ts
{
  id: number;
  categoryId: number;
  categoryName: string;
  preview: string;          // first 140 chars of the description
  status: 1 | 2 | 3 | 4;    // 1 Sent, 2 Seen, 3 In progress, 4 Closed
  shareIdentity: boolean;
  isUrgent: boolean;
  createdAt: string;        // hidden-name reports: rounded down to the hour
  lastActivityAt: string;
  unreadCount: number;      // school replies since the student last opened the case
}[]
```

### GET `cases/{id}`
Opening this marks the replies as read (`unreadCount` goes to 0). Returns 404 if the case isn't the caller's.

```ts
{
  id; categoryId; categoryName; description; status; shareIdentity; isUrgent; createdAt;
  canReply: boolean;                                    // ✱ false when Closed
  attachments: { id: number; fileName: string; contentType: string }[];   // fileName is "photo-1.jpg" etc.
  messages: {
    id: number;
    fromStudent: boolean;
    senderLabel: string | null;  // "School wellbeing team" / "فريق الرعاية بالمدرسة"; null on the student's own
    text: string;
    sentAt: string;
  }[];                           // oldest first
}
```

### POST `cases` (multipart/form-data)

| field | type | rules |
|---|---|---|
| `categoryId` | int | must be one of `categories` |
| `description` | string | 3–4000 chars |
| `shareIdentity` | `"true"` / `"false"` | **required**, no default. If missing: 400 `SafeSpaceChooseIdentity` |
| `isUrgent` | `"true"` / `"false"` | "I need help today" |
| `attachments` | file[] | 0–3 files, **JPEG or PNG only** (checked by content), ≤ 8 MB each, 30 MB per request |

- Header `Idempotency-Key: <uuid>`. A retry with the same key returns the same id and creates no duplicate.
- `data: { id: number }`. `message` is a translated "thank you".
- The server removes EXIF, GPS and phone data from the photos.
  - Set `expo-image-picker` to output JPEG (`quality < 1` does this).
  - HEIC is refused with 400 `SafeSpaceInvalidPhoto`.
- **Hidden name:** the server stores no student id, class, device or exact time.
  - The report can never be linked to a student.
  - Still show the urgent contacts screen after an urgent report. The school can't come and find the student.
- Errors (`errors[0]`):

  | Key | When |
  |---|---|
  | `SafeSpaceChooseIdentity` | `shareIdentity` is missing |
  | `WellbeingInvalidCategory` | `categoryId` isn't one of `categories` |
  | `WellbeingDescriptionRequired` | description is too short |
  | `WellbeingDescriptionTooLong` | description is over 4000 chars |
  | `SafeSpaceTooManyPhotos` | more than 3 files |
  | `SafeSpaceInvalidPhoto` | a file isn't a JPEG or PNG, or is over 8 MB |
  | `WellbeingStudentOnly` | 403: the account has no student record |

### POST `cases/{id}/messages`
- Body: `{ "text": "..." }` (1–4000 chars). Returns `data: true`.
- Closed case: 400 `WellbeingCaseClosed`. Not the caller's: 404.
- ✱ The case id is in the route only. A `caseId` in the body is ignored.

### GET `cases/{id}/attachments/{attachmentId}`
- Returns binary (`image/jpeg` or `image/png`) with `Cache-Control: no-store`.
- Not the caller's: 404.
- Load it with the auth header. Use `Image` with `headers` or download it to the cache. Don't put the token in a URL.

## Mood, surveys, booking (student) — `api/mobile/wellbeing`  (new)

| Method | Route | Body / result |
|---|---|---|
| GET | `mood` | `data: { todayMood: 1..5 \| null, last14Days: { date, mood }[] }` |
| POST | `mood` | `{ "mood": 1..5 }`. Calling again the same day replaces the value. 400 `WellbeingMoodRange` |
| GET | `surveys` | `data: { id, title, closesOn, answered, questionCount }[]`: open surveys for the student's grade |
| GET | `surveys/{id}` | `data: { id, title, intro, answered, questions: { id, text }[] }`. Every question uses a 1–5 scale |
| POST | `surveys/{id}` | `{ "answers": [{ "questionId": n, "value": 1..5 }] }`. Answer every question, once per survey. Errors: `WellbeingSurveyAnswerAll`, `WellbeingSurveyAlreadyAnswered` |
| GET | `appointments` | `data: CounsellorAppointment[]`, including the ones a parent made |
| POST | `appointments/{id}/cancel` | Returns `data: true` |

### Counsellor booking, Calendly-style (student) — updated 2026-11-27

Counsellors publish weekly hours on the web. The student picks a free slot, and the booking is **confirmed straight away**. Nobody else can take that slot: the server enforces this with a unique index. Build the screens like Calendly:

1. Counsellor list
2. Month calendar with the bookable days highlighted, plus the time list for the chosen day; tapping a time shows `time | Next`
3. Details (optional reason)
4. "You are scheduled" screen

| Method | Route | Body / result |
|---|---|---|
| GET | `counsellors` | `data: { id, name, slotMinutes, location }[]`. If there's only one, skip step 1 |
| GET | `counsellors/{id}/slots?from=yyyy-MM-dd` | `data: { counsellor, from, to, days: [{ date: "yyyy-MM-dd", times: ["09:20", ...] }] }`, for the next 28 days. Only days with a free time are listed. Free = within the weekly hours, at least 1 hour from now, not a day off, not booked |
| POST | `appointments` | `{ "counsellorId": n, "start": "yyyy-MM-ddTHH:mm", "reason": "optional ≤500" }` returns `data: { id }`. Errors: `WellbeingSlotTaken` (someone just took it: reload the slots and keep the user on the time list), `WellbeingSlotClash` (they already have a meeting then), `WellbeingAppointmentTooMany` |
| GET | `appointments/{id}` | `data: { id, counsellorName, studentName, start, end, durationMinutes, location, status, canCancel }`, the confirmation card |
| GET | `appointments/{id}/ics` | `text/calendar` file. The title is just "<School> – counsellor meeting", with no names or reason |

**Statuses:** 1 Requested (old requests only), 2 Confirmed, 3 Declined (the counsellor cancelled), 4 Done, 5 Cancelled.

**Times:** `start` / `end` are school-local. Show them as they come, with "School time" under the calendar, like Calendly's timezone line.

```ts
type CounsellorAppointment = {
  id: number; studentId: number; studentName: string | null;
  preferredDate: string; preferredPeriod: 0 | 1 | 2 | 3; reason: string | null;
  status: 1 | 2 | 3 | 4 | 5;
  confirmedAt: string | null;    // slot start (school-local) for slot bookings
  location: string | null; responseNote: string | null; createdAt: string;
};
```

## Counsellor booking (parent app) — `api/mobile/students/{studentId}/counsellor-appointments`

`studentId` is the **Student.Id** (not the StudentSeason id). It's checked against the parent's children: if the parent can't see that child, the server returns 404. These are the same screens as for the student, with the child chosen first.

| Method | Route | |
|---|---|---|
| GET | `` | requests **this parent** made for the child |
| GET | `counsellors` | same as the student version |
| GET | `counsellors/{counsellorId}/slots?from=` | same as the student version |
| POST | `` | `{ counsellorId, start, reason }`, confirmed straight away. Returns `data: { id }` |
| GET | `{id}` | confirmation card |
| GET | `{id}/ics` | calendar file |
| POST | `{id}/cancel` | |

## Push notifications

The texts never contain report text or a name.

| `NotificationType` | Who gets it | Title |
|---|---|---|
| **31 SafeSpaceReply** | the student | "You have a reply in Safe Space" / "لديك رد في المساحة الآمنة". `referenceId` = case id. Route to the Safe Space case screen (task S.4) |
| **30 Wellbeing** | student or parent | "Your counsellor appointment is confirmed: yyyy-MM-dd HH:mm" on booking, or "…was answered" if the counsellor cancels. `referenceId` = appointment id. Route to the confirmation screen |

Handlers get type 30 too. That only happens on the web, because there's no handler app.

## Notes for the student-app session

- `types/api/safeSpace.ts` matches this spec, with these changes:
  - Add `canReply`.
  - `SendSafeSpaceMessageInput.caseId` is sent in the route only.
  - Everything else is unchanged.
- The **who reads this** note on Safe Space home should say only the school's named
  wellbeing team reads reports. With a hidden name, nobody at school can see who sent it.
  Don't promise more than that (see the plan's "What this does not protect against").
- The web student portal has the same features at `/Student/SafeSpace`. A student can use either.
