import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useSegments } from "expo-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { MapView, type PoiPressEvent } from "react-native-better-maps";
import { EaseView } from "react-native-ease";
import { StyleSheet } from "react-native-unistyles";
import type { MeetupFilter } from "@/@types";
import {
  MeetupCard,
  MeetupFilters,
  MeetupLegendSheet,
  MeetupMapEmpty,
  MeetupMapNotice,
  MeetupNew,
  MeetupNewButton,
  MeetupPinImages,
} from "@/components/meetups";
import { MeetSwitch } from "@/components/meet";
import { ProfileButton } from "@/components/profile";
import {
  useConnectionPreferences,
  useMeetup,
  useMeetupCamera,
  useMeetupInView,
  useMeetupMarkers,
  useMeetups,
  useMyProfile,
  useStudentGate,
} from "@/hooks";
import { showMeetup, useMeetupStore } from "@/store";
import { Icon, UICollapsingHeader, UIEmpty, UIIconButton, UIPage } from "@/ui";
import {
  isMeetupAge,
  isOfflineError,
  MEETUP_CELL_ID,
  MEETUP_MAP_REVEAL,
  MEETUP_MAP_STYLE,
  MEETUP_START_REGION,
  meetupBoxCenter,
  meetupFilterTo,
  meetupAreas,
  meetupMarks,
  meetupPinLabel,
  meetupToPin,
  openMeetupMarks,
} from "@/utils";

// the Meet tab's meetups map: pins of the meetups in view, clustered by the map; zoomed far out the API sends counts
// per area instead, shown as pins with the count that zoom in when tapped. Plus picks a place here first, then opens the form
export default function MapScreen() {
  const { t, i18n } = useTranslation();
  const studentGate = useStudentGate();
  const [filter, setFilter] = useState<MeetupFilter>("all");
  // a new meetup is being made: its place is picked, or its form is open
  const [isCreating, setIsCreating] = useState(false);
  const [poi, setPoi] = useState<PoiPressEvent | null>(null);
  const legendRef = useRef<BottomSheetModal>(null);
  const openId = useMeetupStore((state) => state.id);
  // the card floats over every tab, so it shows only on this one; under a screen over the tabs, as a chat, it stays
  const [group, tab]: string[] = useSegments();
  const isOtherTab = group === "(tabs)" && tab !== "meet";
  // a card opened by a push meanwhile goes first; closing it goes back to picking
  const isPicking = isCreating && !openId;
  const isBrowsing = !isCreating && !openId;

  const {
    mapRef,
    isMapReady,
    box,
    moveTo,
    getCenter,
    showAboveCard,
    zoomIntoCell,
    onMapReady,
    onRegionChangeComplete,
  } = useMeetupCamera(isBrowsing);
  const { data, isError, error, refetch } = useMeetups(
    box,
    meetupFilterTo(filter),
  );
  const { data: me } = useMyProfile();
  const { data: preferences } = useConnectionPreferences();
  const { data: openMeetup } = useMeetup(openId);
  const pins = data?.items ?? [];
  const cells = data?.cells ?? [];
  const openPin = pins.find(({ id }) => id === openId);
  const open = openMeetup ? meetupToPin(openMeetup, me?.id) : openPin;

  const locale = i18n.resolvedLanguage ?? "en";
  const { marks, circles } = open
    ? openMeetupMarks(open, meetupPinLabel(open.startsAt, locale, t))
    : {
        // the map is clear while a place is picked or the open meetup loads
        marks: isBrowsing ? meetupMarks(pins, cells, locale, t) : [],
        circles: isBrowsing ? meetupAreas(pins) : [],
      };
  const { markers, missingLooks, onDraw } = useMeetupMarkers(marks);
  // while a moved map loads, `data` is still the previous area's, so the panel or the plus stays until the answer
  const isEmpty = isBrowsing && !!data && !isError && !marks.length;

  useMeetupInView(isMapReady ? open : undefined, showAboveCard);

  const handleRetryPress = () => refetch();
  const handleShowAllPress = () => setFilter("all");
  const handleNewPress = () => {
    if (studentGate()) return;
    setPoi(null);
    setIsCreating(true);
  };
  const handleLegendPress = () => legendRef.current?.present();
  const handlePickClose = () => setIsCreating(false);
  const handleCreated = (id: string) => {
    setIsCreating(false);
    showMeetup(id);
  };
  // always passed: the map crashes when the prop goes from a function to undefined
  const handlePoiPress = (event: PoiPressEvent) => {
    if (!isPicking) return;
    setPoi(event);
    return moveTo(event.coordinate);
  };
  // the map was dragged away from the pressed place
  const handleRegionChange = () => setPoi(null);
  const handleMarkerPress = (id: string) => {
    const cell = id.startsWith(MEETUP_CELL_ID)
      ? cells[Number(id.slice(MEETUP_CELL_ID.length))]
      : undefined;
    return cell ? zoomIntoCell(cell) : showMeetup(id);
  };

  // younger students still have the People page
  if (preferences?.birthDate && !isMeetupAge(preferences.birthDate))
    return (
      <UIPage>
        <UICollapsingHeader
          title={<MeetSwitch page="map" />}
          isCompact={false}
          actions={<ProfileButton />}
        />
        <UIEmpty isScreenCentred message={t("meetups.adults")} />
      </UIPage>
    );
  return (
    <View style={styles.screen}>
      <MapView
        ref={mapRef}
        style={styles.map}
        customMapStyle={MEETUP_MAP_STYLE}
        region={MEETUP_START_REGION}
        markers={markers}
        circles={circles}
        clusteringEnabled
        onMapReady={onMapReady}
        onPoiPress={handlePoiPress}
        onRegionChange={handleRegionChange}
        onRegionChangeComplete={onRegionChangeComplete}
        onMarkerPress={handleMarkerPress}
      />
      {/* Apple's map draws its first frames light, whatever the theme */}
      <EaseView
        pointerEvents="none"
        animate={{ opacity: isMapReady ? 0 : 1 }}
        transition={MEETUP_MAP_REVEAL}
        style={styles.cover}
      />
      <View pointerEvents="none" style={styles.scrim} />
      <UICollapsingHeader
        title={isPicking ? t("meetups.pickPlace") : <MeetSwitch page="map" />}
        isCompact={false}
        actions={
          isPicking ? (
            <UIIconButton
              accessibilityRole="button"
              accessibilityLabel={t("app.close")}
              onPress={handlePickClose}
            >
              <Icon name="x" size={24} />
            </UIIconButton>
          ) : (
            <>
              <UIIconButton
                accessibilityRole="button"
                accessibilityLabel={t("meetups.legendTitle")}
                onPress={handleLegendPress}
              >
                <Icon name="info" size={20} />
              </UIIconButton>
              <ProfileButton />
            </>
          )
        }
      >
        {isPicking ? null : (
          <>
            <MeetupFilters filter={filter} onChange={setFilter} />
            {isError ? (
              <MeetupMapNotice
                // it speaks of the pins kept from before
                isOffline={!!data && isOfflineError(error)}
                onPress={handleRetryPress}
              />
            ) : null}
          </>
        )}
      </UICollapsingHeader>
      <MeetupPinImages looks={missingLooks} onDraw={onDraw} />
      {isEmpty ? (
        <MeetupMapEmpty
          filter={filter}
          onNewPress={handleNewPress}
          onShowAllPress={handleShowAllPress}
        />
      ) : isPicking ? null : (
        // stays under an open card, which slides over it
        <MeetupNewButton onPress={handleNewPress} />
      )}
      {isOtherTab ? null : (
        <MeetupCard pin={openPin} point={meetupBoxCenter(box)} />
      )}
      <MeetupLegendSheet ref={legendRef} />
      {isCreating ? (
        <MeetupNew
          isPicking={isPicking}
          poi={poi}
          getCenter={getCenter}
          onCreated={handleCreated}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.ink,
  },
  map: {
    flex: 1,
  },
  cover: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.ink,
  },
  // darkens the map under the header, so the title and the buttons read over any streets and labels
  scrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: rt.insets.top + theme.vs(130),
    experimental_backgroundImage: `linear-gradient(to bottom, ${theme.colors.ink90}, ${theme.colors.ink70} 55%, ${theme.colors.ink0})`,
  },
}));
