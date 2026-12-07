import type {
  CameraRef,
  InitialViewState,
  ViewStateChangeEvent,
} from "@maplibre/maplibre-react-native";
import * as Location from "expo-location";
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  CheckSquareIcon,
  CrosshairIcon,
  SquareIcon,
} from "phosphor-react-native";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  I18nManager,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ErrorBanner, Field, InfoHint, TextField } from "@/components/form/FormParts";
import FormButton from "@/components/FormButton";
import {
  HomeMap,
  PIN_HEIGHT,
  PinGlyph,
  isInsideBounds,
  roundCoord,
  toLngLat,
  toMapBounds,
  type LatLng,
} from "@/components/homeLocation/HomeLocationParts";
import { S, joinNames, writingDirection } from "@/components/homeLocation/strings";
import { QueryState, Text } from "@/components/ui";
import { MAP_PIN_ZOOM } from "@/constants/map";
import { Palette, Radius, Shadow, Spacing, Type } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import {
  useHomeLocation,
  useRequestHomeLocationChange,
  useSetHomeLocation,
} from "@/hooks";
import type { RootStackScreenProps } from "@/navigation/types";
import {
  ApiError,
  HOME_LOCATION_NOTE_MAX,
  HOME_LOCATION_REASON_MAX,
  type HomeLocationOverviewDto,
} from "@/types/api";

type Props = RootStackScreenProps<"HomeLocationPicker">;

type LocateStatus = "idle" | "locating" | "denied" | "failed" | "outside";

/**
 * Full-screen pin picker. The pin stays fixed at the centre and the map moves
 * under it (drag), or jumps to a tapped point. "set" saves the first pin
 * (locked afterwards); "change" sends a change request for the school.
 */
export default function HomeLocationPickerScreen({ navigation, route }: Props) {
  const { studentId, mode } = route.params;
  const { data, isLoading, error, refetch } = useHomeLocation();

  return (
    <View style={styles.screen}>
      {data ? (
        <Picker
          key={`${studentId}-${mode}`}
          overview={data}
          studentId={studentId}
          mode={mode}
          onDone={() => navigation.goBack()}
          onBack={() => navigation.goBack()}
        />
      ) : (
        <View style={styles.loading}>
          <QueryState isLoading={isLoading} error={error} onRetry={refetch}>
            {null}
          </QueryState>
        </View>
      )}
    </View>
  );
}

function Picker({
  overview,
  studentId,
  mode,
  onDone,
  onBack,
}: {
  overview: HomeLocationOverviewDto;
  studentId: number;
  mode: "set" | "change";
  onDone: () => void;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const cameraRef = useRef<CameraRef>(null);
  const { map } = overview;
  const student = overview.students.find((s) => s.studentId === studentId);

  // Change starts on the current pin; a first pin on the school's default
  // view. Read once: the map keeps its own camera afterwards.
  const [start] = useState<LatLng>(() =>
    mode === "change" && student?.location
      ? student.location
      : { latitude: map.centerLatitude, longitude: map.centerLongitude },
  );
  const [initialViewState] = useState<InitialViewState>(() => ({
    center: toLngLat(start),
    zoom: mode === "change" && student?.location ? MAP_PIN_ZOOM : map.defaultZoom,
  }));

  const [center, setCenter] = useState<LatLng>(start);
  const [moving, setMoving] = useState(false);
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [locate, setLocate] = useState<LocateStatus>("idle");

  // Siblings that can take the same action, unchecked by default.
  const siblings = useMemo(
    () =>
      overview.students.filter(
        (s) =>
          s.studentId !== studentId &&
          (mode === "set" ? s.canSetDirectly : s.canRequestChange),
      ),
    [overview.students, studentId, mode],
  );
  const [extraIds, setExtraIds] = useState<number[]>([]);
  const toggleSibling = (id: number) =>
    setExtraIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const inside = isInsideBounds(center, map.bounds);

  // ── Camera helpers ──────────────────────────────────────────────────────
  const moveTo = useCallback((p: LatLng, zoom?: number) => {
    cameraRef.current?.easeTo({
      center: toLngLat(p),
      ...(zoom != null ? { zoom } : {}),
      duration: 400,
    });
    setCenter(p);
  }, []);

  const goToDevice = useCallback(
    async () => {
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status !== "granted") {
          setLocate("denied");
          return;
        }
        setLocate("locating");
        const pos =
          (await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          }).catch(() => null)) ?? (await Location.getLastKnownPositionAsync());
        if (!pos) {
          setLocate("failed");
          return;
        }
        const p = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        if (!isInsideBounds(p, map.bounds)) {
          setLocate("outside");
          return;
        }
        setLocate("idle");
        moveTo(p, MAP_PIN_ZOOM);
      } catch {
        setLocate("failed");
      }
    },
    [map.bounds, moveTo],
  );

  // A first pin opens on the phone's location when permission was already given.
  // Never prompts here: asking is left to the button.
  useEffect(() => {
    if (mode !== "set") return;
    let cancelled = false;
    (async () => {
      const perm = await Location.getForegroundPermissionsAsync();
      if (cancelled || perm.status !== "granted") return;
      const pos =
        (await Location.getLastKnownPositionAsync()) ??
        (await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        }));
      if (cancelled || !pos) return;
      const p = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      // Outside the school's area: keep its default view, say nothing.
      if (isInsideBounds(p, map.bounds)) moveTo(p, MAP_PIN_ZOOM);
    })().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [mode, map.bounds, moveTo]);

  const onRegionIsChanging = useCallback(() => setMoving(true), []);
  const onRegionDidChange = useCallback(
    (e: NativeSyntheticEvent<ViewStateChangeEvent>) => {
      const [longitude, latitude] = e.nativeEvent.center;
      setCenter({ latitude, longitude });
      setMoving(false);
    },
    [],
  );
  const onMapPress = useCallback(
    (e: NativeSyntheticEvent<{ lngLat: [number, number] }>) => {
      const [longitude, latitude] = e.nativeEvent.lngLat;
      moveTo({ latitude, longitude });
    },
    [moveTo],
  );

  // ── Submit ──────────────────────────────────────────────────────────────
  const finish = (title: string, body: string) =>
    Alert.alert(title, body, [{ text: "OK", onPress: onDone }]);
  const setPin = useSetHomeLocation(() => finish(S.savedTitle, S.savedBody));
  const change = useRequestHomeLocationChange(() =>
    finish(S.requestSentTitle, S.requestSentBody),
  );
  const mutation = mode === "set" ? setPin : change;

  const studentIds = [studentId, ...extraIds];
  const names = overview.students
    .filter((s) => studentIds.includes(s.studentId))
    .map((s) => s.name);

  const submit = () => {
    if (!inside || mutation.isPending) return;
    if (mutation.canRetry) {
      mutation.retry();
      return;
    }
    const body = {
      studentIds,
      latitude: roundCoord(center.latitude),
      longitude: roundCoord(center.longitude),
      addressNote: note.trim() || null,
    };
    if (mode === "set") {
      Alert.alert(S.confirmSetTitle, S.confirmSetBody(joinNames(names)), [
        { text: S.cancel, style: "cancel" },
        { text: S.confirmSave, onPress: () => setPin.submit(body) },
      ]);
    } else {
      change.submit({ ...body, reason: reason.trim() || null });
    }
  };

  const errorMessage =
    mutation.error instanceof ApiError
      ? mutation.canRetry
        ? `${mutation.error.message} ${S.maybeSent}`
        : mutation.error.message
      : mutation.error
        ? String(mutation.error)
        : null;

  const locateMessage =
    locate === "denied"
      ? S.locationDenied
      : locate === "failed"
        ? S.locationFailed
        : locate === "outside"
          ? S.myLocationOutside
          : null;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* ── Map with the fixed centre pin ─────────────────────────────── */}
      <View style={styles.flex}>
        <HomeMap
          style={StyleSheet.absoluteFill}
          cameraRef={cameraRef}
          initialViewState={initialViewState}
          maxBounds={map.bounds ? toMapBounds(map.bounds) : undefined}
          onRegionIsChanging={onRegionIsChanging}
          onRegionDidChange={onRegionDidChange}
          onPress={onMapPress}
        />
        <View style={styles.centerPin} pointerEvents="none">
          <View style={moving ? styles.lifted : undefined}>
            <PinGlyph color={colors.primary} />
          </View>
          <View style={styles.pinShadow} />
        </View>

        {/* Floating header */}
        <View style={[styles.topBar, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
          <Pressable
            onPress={onBack}
            hitSlop={12}
            style={styles.roundButton}
            accessibilityRole="button"
            accessibilityLabel={S.cancel}
          >
            <ArrowLeftIcon
              weight="bold"
              size={18}
              color={Palette.text.primary}
              style={I18nManager.isRTL ? styles.flip : undefined}
            />
          </Pressable>
          <View style={styles.titlePill}>
            <Text style={Type.headerTitle} numberOfLines={1}>
              {mode === "set" ? S.pickerSetTitle : S.pickerChangeTitle}
            </Text>
            {student ? (
              <Text style={Type.caption} color={Palette.text.secondary} numberOfLines={1}>
                {student.name}
              </Text>
            ) : null}
          </View>
        </View>

        <Pressable
          onPress={() => void goToDevice()}
          style={styles.locateButton}
          accessibilityRole="button"
          accessibilityLabel={S.myLocation}
        >
          {locate === "locating" ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <CrosshairIcon weight="bold" size={22} color={colors.primary} />
          )}
        </Pressable>
      </View>

      {/* ── Bottom panel ──────────────────────────────────────────────── */}
      <View style={[styles.panel, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <ScrollView
          style={styles.panelScroll}
          contentContainerStyle={styles.panelContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={[Type.meta, { writingDirection }]} color={Palette.text.secondary}>
            {locate === "locating" ? S.locating : S.pickerHint}
          </Text>
          {locateMessage ? <InfoHint text={locateMessage} /> : null}
          {!inside ? (
            <ErrorBanner title={S.outsideArea} />
          ) : null}

          <Field
            label={S.addressNoteLabel}
            hint={note ? S.counter(note.length, HOME_LOCATION_NOTE_MAX) : S.optional}
          >
            <TextField
              value={note}
              onChangeText={setNote}
              placeholder={S.addressNotePlaceholder}
              maxLength={HOME_LOCATION_NOTE_MAX}
              style={{ writingDirection, textAlign: I18nManager.isRTL ? "right" : "auto" }}
            />
          </Field>

          {mode === "change" ? (
            <Field
              label={S.reasonLabel}
              hint={reason ? S.counter(reason.length, HOME_LOCATION_REASON_MAX) : S.optional}
            >
              <TextField
                value={reason}
                onChangeText={setReason}
                placeholder={S.reasonPlaceholder}
                maxLength={HOME_LOCATION_REASON_MAX}
                multiline
                style={[styles.reason, { writingDirection }]}
              />
            </Field>
          ) : null}

          {siblings.length ? (
            <View style={styles.siblings}>
              <Text style={Type.fieldLabel}>{S.applyToSiblings}</Text>
              {siblings.map((s) => {
                const checked = extraIds.includes(s.studentId);
                return (
                  <Pressable
                    key={s.studentId}
                    onPress={() => toggleSibling(s.studentId)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked }}
                    style={[styles.sibling, checked && { borderColor: colors.primary }]}
                  >
                    {checked ? (
                      <CheckSquareIcon weight="fill" size={22} color={colors.primary} />
                    ) : (
                      <SquareIcon size={22} color={Palette.text.chevron} />
                    )}
                    <View style={styles.flex}>
                      <Text style={Type.itemTitle} numberOfLines={1}>
                        {s.name}
                      </Text>
                      {s.className ? (
                        <Text style={Type.caption} color={Palette.text.secondary} numberOfLines={1}>
                          {s.className}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {errorMessage ? <ErrorBanner title={S.errorTitle} message={errorMessage} /> : null}
        </ScrollView>

        <FormButton
          label={
            mutation.isPending
              ? S.saving
              : mutation.canRetry
                ? S.retry
                : mode === "set"
                  ? S.save
                  : S.sendRequest
          }
          Icon={CheckCircleIcon}
          color={colors.primary}
          loading={mutation.isPending}
          disabled={!inside || moving}
          onPress={submit}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Palette.surface.page,
  },
  flex: {
    flex: 1,
  },
  flip: {
    transform: [{ scaleX: -1 }],
  },
  loading: {
    flex: 1,
    justifyContent: "center",
    padding: Spacing.form.bodyPadding,
  },
  centerPin: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: 36,
    marginLeft: -18,
    // The pin's tip, not its middle, marks the point.
    marginTop: -PIN_HEIGHT,
    alignItems: "center",
  },
  lifted: {
    transform: [{ translateY: -8 }],
  },
  pinShadow: {
    marginTop: -4,
    width: 12,
    height: 4,
    borderRadius: 6,
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Palette.surface.card,
    alignItems: "center",
    justifyContent: "center",
    ...Shadow.card,
  },
  titlePill: {
    flexShrink: 1,
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.chip,
    paddingHorizontal: 14,
    paddingVertical: 6,
    ...Shadow.card,
  },
  locateButton: {
    position: "absolute",
    bottom: 28,
    end: 16,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Palette.surface.card,
    alignItems: "center",
    justifyContent: "center",
    ...Shadow.card,
  },
  panel: {
    backgroundColor: Palette.surface.card,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
    paddingTop: 16,
    paddingHorizontal: 16,
    gap: 12,
    ...Shadow.bottomNav,
  },
  panelScroll: {
    maxHeight: 320,
  },
  panelContent: {
    gap: 14,
  },
  reason: {
    height: 84,
    paddingTop: 12,
    textAlignVertical: "top",
  },
  siblings: {
    gap: 8,
  },
  sibling: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1.5,
    borderColor: Palette.form.inputBorder,
    borderRadius: Radius.option,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
