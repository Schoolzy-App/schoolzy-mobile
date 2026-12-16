import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ArrowCounterClockwiseIcon,
  CheckIcon,
  HeartIcon,
  PhoneIcon,
  UserMinusIcon,
} from "phosphor-react-native";
import React, { useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from "react-native";

import { B, formatClock, isArabic, writingDirection } from "@/components/busTracking/strings";
import { ErrorBanner } from "@/components/form/FormParts";
import FormButton from "@/components/FormButton";
import { Text } from "@/components/ui";
import { Palette, Radius, Type } from "@/constants/tokens";
import { queryKeys, useBusTripStops } from "@/hooks";
import { busTripApi } from "@/services/api";
import {
  ApiError,
  BusStopStatus,
  BusTripDirection,
  type BusTripStopDto,
  type BusTripStopsDto,
} from "@/types/api";

/**
 * Today's riders on the running trip, in order. The bus user ticks each one
 * off (picked up / dropped off, or absent) and may change the order for this
 * trip only; the school's order (Bus Time) stays as it is.
 */
export default function TripStops({
  tripId,
  direction,
  color,
}: {
  tripId: number;
  direction: BusTripDirection;
  color: string;
}) {
  const queryClient = useQueryClient();
  const { data, isLoading, error, refetch } = useBusTripStops(tripId);
  const [draft, setDraft] = useState<BusTripStopDto[] | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  const put = (next: BusTripStopsDto) =>
    queryClient.setQueryData(queryKeys.busTracking.stops(tripId), next);

  const mark = useMutation({
    mutationFn: ({ studentId, status }: { studentId: number; status: BusStopStatus }) =>
      busTripApi.markStop(tripId, studentId, status),
    onMutate: ({ studentId }) => setBusy(studentId),
    onSuccess: put,
    onSettled: () => setBusy(null),
  });

  const save = useMutation({
    mutationFn: (ids: number[]) => busTripApi.reorderStops(tripId, ids),
    onSuccess: (next) => {
      put(next);
      setDraft(null);
    },
  });

  const doneLabel = direction === BusTripDirection.Morning ? B.pickedUp : B.droppedOff;
  const stops = draft ?? data?.stops ?? [];
  const done = stops.filter((s) => s.status !== BusStopStatus.Waiting).length;
  const nextId = stops.find((s) => s.status === BusStopStatus.Waiting)?.studentId;
  const moved = movedToday(stops);
  // Riders with a note for the bus supervisor (from the school's inclusion file).
  const support = stops.filter((s) => !!s.supportNote?.trim()).length;

  const move = (i: number, by: -1 | 1) => {
    const list = [...stops];
    const j = i + by;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    setDraft(list.map((s, k) => ({ ...s, order: k + 1 })));
  };

  const failure = mark.error ?? save.error;

  return (
    <View style={styles.wrap}>
      <View style={styles.headRow}>
        <View style={styles.flex}>
          <Text style={Type.cardHeading}>{B.stopsTitle}</Text>
          {stops.length ? (
            <Text style={Type.meta} color={Palette.text.secondary}>
              {B.stopsProgress(done, stops.length)}
            </Text>
          ) : null}
          {support ? (
            <View style={styles.supportChip}>
              <HeartIcon size={13} weight="fill" color={Palette.status.info.fg} />
              <Text style={Type.statusChipText} color={Palette.status.info.fg}>
                {B.supportCount(support)}
              </Text>
            </View>
          ) : null}
        </View>
        {stops.length > 1 && !draft ? (
          <Pressable onPress={() => setDraft(stops)} hitSlop={8} accessibilityRole="button">
            <Text style={Type.rowLabel} color={color}>
              {B.changeOrder}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {stops.length ? <ProgressBar value={done / stops.length} color={color} /> : null}

      {draft ? (
        <Text style={[Type.caption, { writingDirection }]} color={Palette.text.tertiary}>
          {B.orderHint}
        </Text>
      ) : null}

      {isLoading ? <ActivityIndicator color={color} /> : null}
      {error && !data ? <ErrorBanner title={B.stopsError} onRetry={() => void refetch()} /> : null}
      {data && stops.length === 0 ? (
        <Text style={Type.body} color={Palette.text.secondary}>
          {B.noStops}
        </Text>
      ) : null}

      {stops.map((s, i) => (
        <StopRow
          key={s.studentId}
          stop={s}
          isNext={!draft && s.studentId === nextId}
          color={color}
          doneLabel={doneLabel}
          busy={busy === s.studentId}
          reordering={!!draft}
          moved={moved.has(s.studentId)}
          canUp={i > 0}
          canDown={i < stops.length - 1}
          onUp={() => move(i, -1)}
          onDown={() => move(i, 1)}
          onMark={(status) => mark.mutate({ studentId: s.studentId, status })}
        />
      ))}

      {draft ? (
        <View style={styles.draftButtons}>
          <View style={styles.flex}>
            <FormButton label={B.cancel} variant="outline" color={color} height={44} onPress={() => setDraft(null)} />
          </View>
          <View style={styles.flex}>
            <FormButton
              label={B.saveOrder}
              color={color}
              height={44}
              loading={save.isPending}
              onPress={() => save.mutate(draft.map((s) => s.studentId))}
            />
          </View>
        </View>
      ) : null}

      {failure ? (
        <ErrorBanner title={failure instanceof ApiError ? failure.message : String(failure)} />
      ) : null}
    </View>
  );
}

function ProgressBar({ value, color }: { value: number; color: string }) {
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${Math.round(value * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

/**
 * Riders whose place differs from the school's order: one that now comes
 * before a rider the school put ahead of it, or after one it put behind.
 * Riders the school gave the same number (a tie) never count as moved.
 */
function movedToday(stops: BusTripStopDto[]): Set<number> {
  const moved = new Set<number>();
  stops.forEach((a, i) => {
    const pa = a.plannedOrder;
    if (pa == null) return;
    stops.forEach((b, j) => {
      const pb = b.plannedOrder;
      if (pb == null || i === j) return;
      if ((j < i && pb > pa) || (j > i && pb < pa)) {
        moved.add(a.studentId);
      }
    });
  });
  return moved;
}

/** Full name in the app's language; the server never shortens it. */
const stopName = (s: BusTripStopDto) => (isArabic && s.nameAr ? s.nameAr : s.name);

/** "Year 1 · B" in the app's language, falling back to the class alone. */
const stopClass = (s: BusTripStopDto) =>
  (isArabic ? (s.classLabelAr ?? s.classNameAr) : s.classLabel) ?? s.className ?? null;

function StopRow({
  stop,
  isNext,
  color,
  doneLabel,
  busy,
  reordering,
  moved,
  canUp,
  canDown,
  onUp,
  onDown,
  onMark,
}: {
  stop: BusTripStopDto;
  isNext: boolean;
  color: string;
  doneLabel: string;
  busy: boolean;
  reordering: boolean;
  moved: boolean;
  canUp: boolean;
  canDown: boolean;
  onUp: () => void;
  onDown: () => void;
  onMark: (status: BusStopStatus) => void;
}) {
  const waiting = stop.status === BusStopStatus.Waiting;
  const chip =
    stop.status === BusStopStatus.Done
      ? { label: `${doneLabel} · ${formatClock(stop.atUtc)}`, fg: Palette.status.success.fg, bg: Palette.status.success.tint }
      : stop.status === BusStopStatus.Absent
        ? { label: B.absent, fg: Palette.status.danger.fg, bg: Palette.status.danger.tint }
        : null;

  return (
    <View style={[styles.row, isNext && { borderColor: color, borderWidth: 1.5 }, !waiting && styles.rowDone]}>
      <View style={styles.rowTop}>
        <View style={[styles.num, { backgroundColor: waiting ? `${color}14` : Palette.surface.skeleton }]}>
          <Text style={styles.numText} color={waiting ? color : Palette.text.tertiary}>
            {stop.order}
          </Text>
        </View>
        <View style={styles.flex}>
          <View style={styles.nameRow}>
            <Text style={[Type.cardTitle, styles.flexShrink, { writingDirection }]}>
              {stopName(stop)}
            </Text>
            {isNext ? (
              <View style={[styles.badge, { backgroundColor: color }]}>
                <Text style={Type.statusChipText} color={Palette.text.onBrand}>
                  {B.nextStop}
                </Text>
              </View>
            ) : null}
          </View>
          {stopClass(stop) ? (
            <Text style={[Type.rowLabel, { writingDirection }]} color={Palette.text.secondary}>
              {stopClass(stop)}
            </Text>
          ) : null}
          {stop.supportNote?.trim() ? (
            <View style={styles.supportNote} accessibilityLabel={`${B.supportNote}: ${stop.supportNote.trim()}`}>
              <HeartIcon size={14} weight="fill" color={Palette.status.info.fg} />
              <Text style={[Type.meta, styles.flexShrink, { writingDirection }]} color={Palette.status.info.fg}>
                {stop.supportNote.trim()}
              </Text>
            </View>
          ) : null}
          {stop.addressNote || stop.homeLatitude == null ? (
            <Text style={[Type.meta, { writingDirection }]} color={Palette.text.tertiary} numberOfLines={2}>
              {stop.addressNote ?? B.noHomePin}
            </Text>
          ) : null}
          {moved && reordering ? (
            <Text style={Type.caption} color={Palette.feedback.waiting}>
              {B.changedToday}
            </Text>
          ) : null}
        </View>
        {reordering ? (
          <View style={styles.arrows}>
            <IconButton label="up" disabled={!canUp} onPress={onUp}>
              <ArrowUpIcon size={18} weight="bold" color={canUp ? Palette.text.primary : Palette.text.tertiary} />
            </IconButton>
            <IconButton label="down" disabled={!canDown} onPress={onDown}>
              <ArrowDownIcon size={18} weight="bold" color={canDown ? Palette.text.primary : Palette.text.tertiary} />
            </IconButton>
          </View>
        ) : stop.guardianPhone ? (
          <IconButton label={B.call} onPress={() => void Linking.openURL(`tel:${stop.guardianPhone}`)}>
            <PhoneIcon size={18} weight="fill" color={color} />
          </IconButton>
        ) : null}
      </View>

      {reordering ? null : waiting ? (
        <View style={styles.actions}>
          <Pressable
            onPress={() => onMark(BusStopStatus.Done)}
            disabled={busy}
            accessibilityRole="button"
            style={({ pressed }) => [styles.doneBtn, { backgroundColor: color }, pressed && styles.pressed]}
          >
            {busy ? <ActivityIndicator color={Palette.text.onBrand} /> : <CheckIcon size={18} weight="bold" color={Palette.text.onBrand} />}
            <Text style={styles.btnText} color={Palette.text.onBrand}>
              {doneLabel}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => onMark(BusStopStatus.Absent)}
            disabled={busy}
            accessibilityRole="button"
            style={({ pressed }) => [styles.absentBtn, pressed && styles.pressed]}
          >
            <UserMinusIcon size={18} color={Palette.status.danger.fg} />
            <Text style={styles.btnText} color={Palette.status.danger.fg}>
              {B.absent}
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.doneRow}>
          {chip ? (
            <View style={[styles.chip, { backgroundColor: chip.bg }]}>
              <Text style={Type.statusChipText} color={chip.fg}>
                {chip.label}
              </Text>
            </View>
          ) : null}
          <Pressable onPress={() => onMark(BusStopStatus.Waiting)} hitSlop={8} accessibilityRole="button" style={styles.undo}>
            <ArrowCounterClockwiseIcon size={14} color={Palette.text.tertiary} />
            <Text style={Type.caption} color={Palette.text.tertiary}>
              {B.undo}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function IconButton({
  label,
  disabled,
  onPress,
  children,
}: {
  label: string;
  disabled?: boolean;
  onPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexShrink: { flexShrink: 1 },
  pressed: { opacity: 0.8 },
  wrap: { gap: 10 },
  headRow: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  track: { height: 6, borderRadius: 3, backgroundColor: Palette.surface.skeleton, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3 },
  row: {
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: "transparent",
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 10,
  },
  rowDone: { opacity: 0.85 },
  rowTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  num: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  numText: { fontSize: 15, fontWeight: "700", lineHeight: 20 },
  nameRow: { flexDirection: "row", alignItems: "flex-start", gap: 8, flexWrap: "wrap" },
  badge: { borderRadius: Radius.statusChip, paddingHorizontal: 8, paddingVertical: 3 },
  arrows: { flexDirection: "row", gap: 6 },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Palette.surface.skeleton,
    alignItems: "center",
    justifyContent: "center",
  },
  actions: { flexDirection: "row", gap: 10 },
  doneBtn: {
    flex: 2,
    height: 46,
    borderRadius: 23,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  absentBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: Palette.status.danger.fg,
  },
  btnText: { fontSize: 15, fontWeight: "600", lineHeight: 20 },
  doneRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  chip: { borderRadius: Radius.statusChip, paddingHorizontal: 10, paddingVertical: 4 },
  supportChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    marginTop: 4,
    borderRadius: Radius.statusChip,
    paddingHorizontal: 9,
    paddingVertical: 3,
    backgroundColor: Palette.status.info.tint,
  },
  supportNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    marginTop: 4,
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 6,
    backgroundColor: Palette.status.info.tint,
  },
  undo: { flexDirection: "row", alignItems: "center", gap: 4 },
  draftButtons: { flexDirection: "row", gap: 10 },
});
