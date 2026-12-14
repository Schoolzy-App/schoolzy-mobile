import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { dailyBookApi } from "@/services/api/dailyBook";
import type { DailyBookDto, DailyNoteDto } from "@/types/api";

import { queryKeys } from "./queryKeys";

/**
 * GET …/daily-book for one child and month (`null` = the newest month). Pass
 * `enabled: false` while the module is off, so a switched-off school never
 * gets the request (it would answer 403 FeatureDisabled).
 */
export function useDailyBook(
  studentSeasonId: number | undefined,
  month: string | null = null,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery<DailyBookDto, Error>({
    queryKey: queryKeys.dailyBook.month(studentSeasonId ?? 0, month),
    queryFn: () => dailyBookApi.get(studentSeasonId as number, month),
    enabled: enabled && typeof studentSeasonId === "number" && studentSeasonId > 0,
  });
}

/**
 * One note. Loading it marks it read on the server, so the child's list (and
 * the tile's dot) is refreshed after the first successful load.
 */
export function useDailyNote(studentSeasonId: number, noteId: number) {
  const queryClient = useQueryClient();
  return useQuery<DailyNoteDto, Error>({
    queryKey: queryKeys.dailyBook.note(studentSeasonId, noteId),
    queryFn: async () => {
      const note = await dailyBookApi.note(studentSeasonId, noteId);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.dailyBook.child(studentSeasonId),
        predicate: (query) => query.queryKey[2] === "month",
      });
      return note;
    },
    enabled: studentSeasonId > 0 && noteId > 0,
  });
}

/** POST a reply, then reload the note (to show it) and the list (reply count). */
export function useDailyBookReply(studentSeasonId: number, noteId: number) {
  const queryClient = useQueryClient();
  return useMutation<number, Error, string>({
    mutationFn: (text) => dailyBookApi.reply(studentSeasonId, noteId, { text }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyBook.child(studentSeasonId) }),
  });
}
