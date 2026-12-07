import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import { useKeepAwake } from "expo-keep-awake";
import {
  BusIcon,
  GpsFixIcon,
  GpsSlashIcon,
  KeyIcon,
  MoonIcon,
  PaperPlaneTiltIcon,
  SignOutIcon,
  StopIcon,
  SunHorizonIcon,
  UsersIcon,
  type Icon,
} from "phosphor-react-native";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Linking, Pressable, StyleSheet, View } from "react-native";

import { B, ago, busLabel, formatElapsed, writingDirection } from "@/components/busTracking/strings";
import TripStops from "@/components/busTracking/TripStops";
import { ErrorBanner, InfoNote } from "@/components/form/FormParts";
import FormButton from "@/components/FormButton";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Spacing, Type } from "@/constants/tokens";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { queryKeys, useBusTracker, useBusTripOverview, useNow } from "@/hooks";
import type { RootStackScreenProps } from "@/navigation/types";
import { busTripApi } from "@/services/api";
import {
  endTrip,
  startTracking,
  stopTracking,
  type ActiveTrip,
  type TrackerState,
} from "@/services/busTrip/tracker";
import {
  ApiError,
  BusTrackingErrorCode,
  BusTripDirection,
  BusTripStatus,
  type BusTripOverviewDto,
} from "@/types/api";

type Props = RootStackScreenProps<"BusTrip">;

/**
 * The only screen of a "Bus" login: pick the morning or afternoon trip, then
 * a running screen that sends the bus position until the trip is ended.
 */
export default function BusTripScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { logout } = useAuth();
  const queryClient = useQueryClient();
  const { data, isLoading, error, refetch } = useBusTripOverview();
  const tracker = useBusTracker();
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const serverTrip =
    data?.activeTrip?.status === BusTripStatus.Active ? data.activeTrip : null;

  // Keep the phone's sender in step with the server: resume a trip that is
  // running (app restarted), drop one that was ended elsewhere.
  useEffect(() => {
    if (!data) return;
    // No mode yet: after a restart the OS may have resumed the location task
    // (and set the trip) before this screen; register it again from here.
    if (serverTrip && (tracker.trip?.tripId !== serverTrip.tripId || !tracker.mode)) {
      void startTracking(serverTrip, data.sendIntervalSeconds);
    } else if (!serverTrip && tracker.trip) {
      void stopTracking("notActive");
    }
  }, [data, serverTrip, tracker.trip, tracker.mode]);

  // The sender stopped on its own (409 trip not active): back to the start.
  useEffect(() => {
    if (tracker.stopped !== "notActive") return;
    void queryClient.invalidateQueries({ queryKey: queryKeys.busTracking.trip() });
  }, [tracker.stopped, queryClient]);

  const start = useMutation({
    mutationFn: async (direction: BusTripDirection) => {
      // Ask before the trip exists, so a refusal doesn't leave one running.
      const fg = await Location.requestForegroundPermissionsAsync();
      if (fg.status !== "granted") throw new Error(B.locationDenied);
      const trip = await busTripApi.start(direction);
      await startTracking(trip, data?.sendIntervalSeconds ?? 15);
      return trip;
    },
    onMutate: () => {
      setFailure(null);
      setNotice(null);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.busTracking.trip() }),
    onError: (e) => {
      if (e instanceof ApiError && e.errors[0] === BusTrackingErrorCode.OtherTripActive) {
        setFailure(B.otherTripActive);
        void refetch();
      } else {
        setFailure(e instanceof Error ? e.message : String(e));
      }
    },
  });

  const end = useMutation({
    mutationFn: (tripId: number) => endTrip(tripId),
    onMutate: () => setFailure(null),
    onSuccess: () => {
      setNotice(B.tripEnded);
      return queryClient.invalidateQueries({ queryKey: queryKeys.busTracking.trip() });
    },
    onError: async (e) => {
      const code = e instanceof ApiError ? e.errors[0] : undefined;
      if (code === BusTrackingErrorCode.TripNotActive || code === BusTrackingErrorCode.TripNotFound) {
        await stopTracking("notActive");
        return;
      }
      setFailure(e instanceof Error ? e.message : String(e));
    },
  });

  const running = useMemo<ActiveTrip | null>(
    () =>
      tracker.trip ??
      (serverTrip && data
        ? {
            tripId: serverTrip.tripId,
            direction: serverTrip.direction,
            startedAtUtc: serverTrip.startedAtUtc,
            intervalSeconds: data.sendIntervalSeconds,
          }
        : null),
    [tracker.trip, serverTrip, data],
  );

  const confirmEnd = useCallback(() => {
    if (!running) return;
    Alert.alert(B.endTripTitle, B.endTripBody, [
      { text: B.keepGoing, style: "cancel" },
      { text: B.endTrip, style: "destructive", onPress: () => end.mutate(running.tripId) },
    ]);
  }, [end, running]);

  const confirmLogout = useCallback(() => {
    if (running) {
      Alert.alert(B.logout, B.logoutBlocked);
      return;
    }
    Alert.alert(B.logoutTitle, undefined, [
      { text: B.cancel, style: "cancel" },
      { text: B.logout, style: "destructive", onPress: () => void logout() },
    ]);
  }, [logout, running]);

  const header = (
    <View style={styles.headerRow}>
      <HeaderButton Icon={KeyIcon} label={B.changePassword} onPress={() => navigation.navigate("ChangePassword")} />
      <Text style={[Type.headerTitle, styles.flex, styles.center]} color={colors.buttonText} numberOfLines={1}>
        {B.busModeTitle}
      </Text>
      <HeaderButton Icon={SignOutIcon} label={B.logout} onPress={confirmLogout} />
    </View>
  );

  const stopNotice =
    tracker.stopped === "notActive" ? B.tripEndedElsewhere : tracker.stopped === "denied" ? B.locationDenied : null;

  return (
    <ScreenTemplate
      variant="form"
      headerContent={header}
      headerStyle={styles.header}
      bottomContent={
        running ? (
          <FormButton
            label={end.isPending ? B.ending : B.endTrip}
            Icon={StopIcon}
            color={Palette.status.danger.solid}
            height={58}
            loading={end.isPending}
            onPress={confirmEnd}
          />
        ) : undefined
      }
    >
      <View style={styles.body}>
        <QueryState isLoading={isLoading} error={data ? null : error} onRetry={refetch}>
          {data ? <BusCard bus={data} color={colors.primary} /> : null}

          {notice && !running ? <InfoNote text={notice} /> : null}
          {stopNotice && !running && !notice ? <InfoNote text={stopNotice} /> : null}
          {failure ? (
            <ErrorBanner title={failure} />
          ) : null}
          {failure === B.locationDenied || tracker.stopped === "denied" ? (
            <FormButton label={B.openSettings} variant="outline" color={colors.primary} onPress={() => void Linking.openSettings()} />
          ) : null}

          {data && running ? (
            <RunningView trip={running} tracker={tracker} color={colors.primary} />
          ) : data ? (
            <View style={styles.startWrap}>
              <Text style={Type.cardHeading}>{B.chooseTrip}</Text>
              <Text style={[Type.meta, { writingDirection }]} color={Palette.text.secondary}>
                {B.chooseTripHint}
              </Text>
              <TripButton
                Icon={SunHorizonIcon}
                title={B.morningTrip}
                hint={B.morningTripHint}
                color={colors.primary}
                busy={start.isPending && start.variables === BusTripDirection.Morning}
                disabled={start.isPending}
                onPress={() => start.mutate(BusTripDirection.Morning)}
              />
              <TripButton
                Icon={MoonIcon}
                title={B.afternoonTrip}
                hint={B.afternoonTripHint}
                color={colors.primary}
                busy={start.isPending && start.variables === BusTripDirection.Afternoon}
                disabled={start.isPending}
                onPress={() => start.mutate(BusTripDirection.Afternoon)}
              />
            </View>
          ) : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function HeaderButton({ Icon, label, onPress }: { Icon: Icon; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
    >
      <Icon size={20} weight="bold" color={Palette.text.primary} />
    </Pressable>
  );
}

function BusCard({ bus, color }: { bus: BusTripOverviewDto; color: string }) {
  return (
    <View style={styles.card}>
      <View style={styles.rowCenter}>
        <View style={[styles.busIcon, { backgroundColor: `${color}14` }]}>
          <BusIcon size={28} weight="fill" color={color} />
        </View>
        <View style={styles.flex}>
          <Text style={[Type.cardTitle, { writingDirection }]} numberOfLines={1}>
            {busLabel(bus)}
          </Text>
          {bus.plateNumber ? (
            <Text style={Type.meta} color={Palette.text.secondary}>
              {B.plate}: {bus.plateNumber}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={styles.rowCenter}>
        <UsersIcon size={16} color={Palette.text.tertiary} />
        <Text style={Type.meta} color={Palette.text.secondary}>
          {B.riders(bus.ridersCount)} · {B.ridersWithHome(bus.ridersWithHomeCount, bus.ridersCount)}
        </Text>
      </View>
    </View>
  );
}

function TripButton({
  Icon,
  title,
  hint,
  color,
  busy,
  disabled,
  onPress,
}: {
  Icon: Icon;
  title: string;
  hint: string;
  color: string;
  busy: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${hint}`}
      style={({ pressed }) => [
        styles.tripButton,
        { backgroundColor: color },
        pressed && styles.pressed,
        disabled && !busy && styles.dimmed,
      ]}
    >
      <Icon size={34} weight="fill" color={Palette.text.onBrand} />
      <View style={styles.flex}>
        <Text style={styles.tripTitle} color={Palette.text.onBrand}>
          {busy ? B.starting : title}
        </Text>
        <Text style={Type.meta} color={Palette.text.onBrand}>
          {hint}
        </Text>
      </View>
    </Pressable>
  );
}

function RunningView({ trip, tracker, color }: { trip: ActiveTrip; tracker: TrackerState; color: string }) {
  // The phone sits on the dashboard during the trip.
  useKeepAwake();
  const now = useNow(1000);
  const [servicesOn, setServicesOn] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const check = () =>
      Location.hasServicesEnabledAsync()
        .then((on) => !cancelled && setServicesOn(on))
        .catch(() => undefined);
    void check();
    const id = setInterval(check, 10_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const fresh =
    tracker.lastFixAt != null && now - tracker.lastFixAt < trip.intervalSeconds * 2000 + 10_000;
  const gps = !servicesOn ? B.gpsOff : fresh ? B.gpsOk(tracker.lastAccuracy) : B.gpsWaiting;
  const gpsGood = servicesOn && fresh;
  const started = Date.parse(trip.startedAtUtc);

  return (
    <>
      <View style={[styles.card, styles.runningCard]}>
        <View style={styles.rowCenter}>
          <View style={[styles.liveDot, { backgroundColor: Palette.status.success.solid }]} />
          <Text style={Type.cardHeading} color={Palette.status.success.fg}>
            {B.tripRunning}
          </Text>
        </View>
        <Text style={[Type.meta, { writingDirection }]} color={Palette.text.secondary}>
          {trip.direction === BusTripDirection.Morning ? B.morningRunning : B.afternoonRunning}
        </Text>
        <Text style={[Type.display, styles.timer]} color={color}>
          {formatElapsed(Number.isNaN(started) ? 0 : now - started)}
        </Text>
        <StatRow Icon={PaperPlaneTiltIcon} label={B.lastSent} value={ago(tracker.lastSentAt, now)} />
        <StatRow
          Icon={gpsGood ? GpsFixIcon : GpsSlashIcon}
          label={B.gps}
          value={gps}
          tone={gpsGood ? Palette.status.success.fg : Palette.status.warning.fg}
        />
        {tracker.queued > 0 ? (
          <Text style={Type.caption} color={Palette.text.tertiary}>
            {B.queued(tracker.queued)}
          </Text>
        ) : null}
      </View>

      {tracker.offline ? <InfoNote text={B.offline} /> : null}
      {tracker.mode === "foreground" ? (
        <>
          <InfoNote text={B.foregroundOnly} />
          <FormButton label={B.openSettings} variant="outline" color={color} onPress={() => void Linking.openSettings()} />
        </>
      ) : null}

      <TripStops tripId={trip.tripId} direction={trip.direction} color={color} />
    </>
  );
}

function StatRow({ Icon, label, value, tone }: { Icon: Icon; label: string; value: string; tone?: string }) {
  return (
    <View style={styles.statRow}>
      <Icon size={18} color={tone ?? Palette.text.tertiary} />
      <Text style={[Type.rowLabel, styles.flex, { writingDirection }]} color={Palette.text.secondary}>
        {label}
      </Text>
      {/* Keyed by value: Android keeps the old width when the text changes
          in place, cutting "just now" to "just". */}
      <Text key={value} style={Type.rowLabel} color={tone ?? Palette.text.primary} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: "center" },
  pressed: { opacity: 0.85 },
  dimmed: { opacity: 0.5 },
  header: {
    paddingBottom: Spacing.form.headerPaddingBottom,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    // Same inset as ScreenTemplate's own title row.
    paddingHorizontal: 16,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Palette.surface.card,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    width: "100%",
    padding: Spacing.form.bodyPadding,
    gap: Spacing.form.bodyGap.detail,
  },
  card: {
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.card,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 10,
  },
  runningCard: {
    alignItems: "stretch",
  },
  rowCenter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  busIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  startWrap: {
    gap: 12,
    marginTop: 4,
  },
  tripButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    borderRadius: Radius.card,
    paddingVertical: 22,
    paddingHorizontal: 20,
    minHeight: 96,
  },
  tripTitle: {
    fontSize: 20,
    fontWeight: "700",
    lineHeight: 26,
  },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  timer: {
    textAlign: "center",
    marginVertical: 6,
    fontVariant: ["tabular-nums"],
  },
  statRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 4,
  },
});
