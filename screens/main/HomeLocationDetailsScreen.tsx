import type { InitialViewState } from "@maplibre/maplibre-react-native";
import { ArrowsClockwiseIcon, HouseLineIcon, XIcon } from "phosphor-react-native";
import React, { useCallback, useMemo } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { ErrorBanner, InfoHint, InfoNote, LockNote } from "@/components/form/FormParts";
import FormButton from "@/components/FormButton";
import {
  HomeLocationStateChip,
  HomeMap,
  HomePinMarker,
  PinLegend,
  homeLocationState,
  toLngLat,
  toMapBounds,
} from "@/components/homeLocation/HomeLocationParts";
import { S, formatHomeDate, writingDirection } from "@/components/homeLocation/strings";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { MAP_PIN_ZOOM } from "@/constants/map";
import { Palette, Radius, Spacing, Type } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useCancelHomeLocationRequest, useHomeLocation } from "@/hooks";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import type { RootStackScreenProps } from "@/navigation/types";
import { ApiError, HomeLocationRequestStatus } from "@/types/api";

type Props = RootStackScreenProps<"HomeLocationDetails">;

/** One child's home pin: read-only map, state, and the allowed action. */
export default function HomeLocationDetailsScreen({ navigation, route }: Props) {
  const { studentId } = route.params;
  const { colors } = useTheme();
  const { data, isLoading, error, refetch } = useHomeLocation();
  useRefetchOnRefocus(refetch);

  const student = data?.students.find((s) => s.studentId === studentId);
  const state = student ? homeLocationState(student) : null;
  const request = student?.latestRequest ?? null;
  const pending = request?.status === HomeLocationRequestStatus.Pending ? request : null;

  const cancel = useCancelHomeLocationRequest();

  const confirmCancel = useCallback(() => {
    if (!pending) return;
    Alert.alert(S.cancelRequestTitle, S.cancelRequestBody, [
      { text: S.keepRequest, style: "cancel" },
      { text: S.cancelRequest, style: "destructive", onPress: () => cancel.submit(pending.id) },
    ]);
  }, [cancel, pending]);

  const initialViewState = useMemo<InitialViewState | null>(() => {
    if (!data || !student) return null;
    const pin = student.location;
    if (pin && pending) {
      const lats = [pin.latitude, pending.latitude];
      const lngs = [pin.longitude, pending.longitude];
      // Pad a little so both pins sit inside the frame, not on its edge.
      const padLat = Math.max(0.002, (Math.max(...lats) - Math.min(...lats)) * 0.35);
      const padLng = Math.max(0.002, (Math.max(...lngs) - Math.min(...lngs)) * 0.35);
      return {
        bounds: [
          Math.min(...lngs) - padLng,
          Math.min(...lats) - padLat,
          Math.max(...lngs) + padLng,
          Math.max(...lats) + padLat,
        ],
      };
    }
    if (pin) return { center: toLngLat(pin), zoom: MAP_PIN_ZOOM };
    return {
      center: [data.map.centerLongitude, data.map.centerLatitude],
      zoom: data.map.defaultZoom,
    };
  }, [data, student, pending]);

  const goPicker = (mode: "set" | "change") =>
    navigation.navigate("HomeLocationPicker", { studentId, mode });

  const footer = !student ? undefined : student.canSetDirectly ? (
    <FormButton
      label={S.setLocation}
      Icon={HouseLineIcon}
      color={colors.primary}
      onPress={() => goPicker("set")}
    />
  ) : pending?.canCancel ? (
    <FormButton
      label={cancel.canRetry ? S.retry : S.cancelRequest}
      Icon={XIcon}
      variant="outline"
      color={Palette.status.danger.fg}
      loading={cancel.isPending}
      onPress={cancel.canRetry ? cancel.retry : confirmCancel}
    />
  ) : student.canRequestChange ? (
    <FormButton
      label={S.requestChange}
      Icon={ArrowsClockwiseIcon}
      color={colors.primary}
      onPress={() => goPicker("change")}
    />
  ) : undefined;

  return (
    <ScreenTemplate
      variant="form"
      title={student?.name ?? S.title}
      headerStyle={styles.header}
      bottomContent={footer}
    >
      <View style={styles.body}>
        <QueryState isLoading={isLoading} error={data ? null : error} onRetry={refetch}>
          {error && data ? <InfoHint text={S.refreshError} /> : null}
          {student && state && initialViewState ? (
            <>
              {student.location ? (
                <View style={styles.mapCard}>
                  <HomeMap
                    style={styles.map}
                    initialViewState={initialViewState}
                    maxBounds={data?.map.bounds ? toMapBounds(data.map.bounds) : undefined}
                  >
                    <HomePinMarker point={student.location} color={colors.primary} />
                    {pending ? (
                      <HomePinMarker point={pending} kind="requested" color={colors.primary} />
                    ) : null}
                  </HomeMap>
                  {pending ? (
                    <View style={styles.legendWrap}>
                      <PinLegend color={colors.primary} />
                    </View>
                  ) : null}
                </View>
              ) : null}

              <View style={styles.card}>
                <HomeLocationStateChip state={state} />
                {student.className ? (
                  <Text style={Type.meta} color={Palette.text.secondary}>
                    {student.className}
                  </Text>
                ) : null}
                {student.location ? (
                  <>
                    <Row
                      label={S.currentPin}
                      value={S.setOn(formatHomeDate(student.location.setAtUtc))}
                    />
                    {student.location.addressNote ? (
                      <Row label={S.addressNote} value={student.location.addressNote} />
                    ) : null}
                  </>
                ) : (
                  <Text style={[Type.body, { writingDirection }]} color={Palette.text.secondary}>
                    {S.intro}
                  </Text>
                )}
              </View>

              {pending ? (
                <View style={styles.card}>
                  <Text style={Type.cardHeading}>{S.requestedPin}</Text>
                  <Row label={S.requestedOn("").trim()} value={formatHomeDate(pending.requestedAtUtc)} />
                  {pending.addressNote ? <Row label={S.addressNote} value={pending.addressNote} /> : null}
                  {pending.reason ? <Row label={S.reason} value={pending.reason} /> : null}
                  <InfoNote text={S.pendingNote} />
                </View>
              ) : null}

              {state === "rejected" && request ? (
                <View style={[styles.card, styles.rejected]}>
                  <Text style={Type.cardHeading} color={Palette.status.danger.fg}>
                    {S.stateRejected}
                  </Text>
                  {request.decidedAtUtc ? (
                    <Row label={S.decidedOn("").trim()} value={formatHomeDate(request.decidedAtUtc)} />
                  ) : null}
                  {request.rejectReason ? (
                    <Row label={S.rejectReason} value={request.rejectReason} />
                  ) : null}
                </View>
              ) : null}

              {student.location && !pending ? <LockNote text={S.lockedNote} /> : null}

              {cancel.error ? (
                <ErrorBanner
                  title={S.errorTitle}
                  message={
                    cancel.error instanceof ApiError
                      ? cancel.canRetry
                        ? `${cancel.error.message} ${S.maybeSent}`
                        : cancel.error.message
                      : String(cancel.error)
                  }
                />
              ) : null}
            </>
          ) : data && !student ? (
            <Text style={Type.body} color={Palette.text.secondary}>
              {S.empty}
            </Text>
          ) : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={[Type.caption, { writingDirection }]} color={Palette.text.tertiary}>
        {label}
      </Text>
      <Text style={[Type.rowLabel, { writingDirection }]} color={Palette.text.primary}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingBottom: Spacing.form.headerPaddingBottom,
  },
  body: {
    width: "100%",
    padding: Spacing.form.bodyPadding,
    gap: Spacing.form.bodyGap.detail,
  },
  mapCard: {
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.card,
    overflow: "hidden",
  },
  map: {
    height: 280,
  },
  legendWrap: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  card: {
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.card,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 10,
  },
  rejected: {
    borderWidth: 1,
    borderColor: Palette.form.errorBannerBorder,
  },
  row: {
    gap: 2,
  },
});
