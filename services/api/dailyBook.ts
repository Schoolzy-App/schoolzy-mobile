import type { DailyBookDto, DailyBookReplyInput, DailyNoteDto } from "@/types/api";
import { acceptLanguageHeader } from "@/utils/language";

import { request } from "./client";
import { ROUTES } from "./config";

/** The longest reply the server takes. */
export const DAILY_BOOK_MAX_REPLY_LENGTH = 1000;

/**
 * People of Determination — the daily communication book for one child.
 * The note previews come back cut in the language of `Accept-Language`.
 */
export const dailyBookApi = {
  /** GET …/daily-book?month=yyyy-MM — the newest month when `month` is left out. */
  get(studentSeasonId: number, month?: string | null): Promise<DailyBookDto> {
    return request<DailyBookDto>({
      method: "GET",
      url: ROUTES.dailyBook.get(studentSeasonId),
      params: month ? { month } : undefined,
      headers: acceptLanguageHeader(),
    });
  },

  /** GET …/daily-book/{noteId} — also marks the note read for the school. */
  note(studentSeasonId: number, noteId: number): Promise<DailyNoteDto> {
    return request<DailyNoteDto>({
      method: "GET",
      url: ROUTES.dailyBook.note(studentSeasonId, noteId),
      headers: acceptLanguageHeader(),
    });
  },

  /** POST …/replies — the teacher who sent the note is notified. Returns the reply id. */
  reply(studentSeasonId: number, noteId: number, input: DailyBookReplyInput): Promise<number> {
    return request<number>({
      method: "POST",
      url: ROUTES.dailyBook.replies(studentSeasonId, noteId),
      data: input,
      headers: acceptLanguageHeader(),
    });
  },
};
