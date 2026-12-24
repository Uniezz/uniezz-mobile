import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { MapViewRef, Region } from "react-native-better-maps";
import type { MeetupBox, MeetupPin, MeetupPoint } from "@/@types";
import {
  isMeetupExact,
  MEETUP_CELL_ZOOM,
  MEETUP_PICK_ZOOM,
  MEETUP_START_REGION,
  meetupBoxOf,
  meetupBoxOfView,
  meetupCardCenter,
  meetupCardFrame,
} from "@/utils";

// where the meetups map looks: the area in view, for loading its pins, and the moves the app makes itself.
// isBrowsing: the pins are on the map, with no card open and no place being picked
export function useMeetupCamera(isBrowsing: boolean) {
  const mapRef = useRef<MapViewRef>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const [box, setBox] = useState<MeetupBox>(() =>
    meetupBoxOf(MEETUP_START_REGION),
  );

  // the map reports the area only when the student moves it, so after the app's own moves it is read
  useEffect(() => {
    if (!isMapReady || !isBrowsing) return;
    mapRef.current
      ?.getVisibleRegion()
      .then((view) => setBox(meetupBoxOfView(view)));
  }, [isMapReady, isBrowsing]);

  // with the whole camera: without a zoom iOS always goes down to 1 km
  const moveTo = async (center: MeetupPoint) => {
    const camera = await mapRef.current?.getCamera();
    if (camera) return mapRef.current?.animateCamera({ ...camera, center });
  };
  const getCenter = async () => (await mapRef.current?.getCamera())?.center;

  return {
    mapRef,
    isMapReady,
    box,
    moveTo,
    getCenter,
    // the open meetup sits above its card
    showAboveCard: (pin: MeetupPin) => {
      // an exact place has no big circle to fit, so a map already closer keeps its zoom
      const center = isMeetupExact(pin)
        ? meetupCardCenter(pin, box.maxLatitude - box.minLatitude)
        : undefined;
      if (center) return moveTo(center);
      return mapRef.current?.fitToCoordinates(
        meetupCardFrame(pin),
        undefined,
        true,
      );
    },
    // close enough for streets and labelled places
    zoomToPick: async () => {
      const camera = await mapRef.current?.getCamera();
      if (camera && (camera.zoom ?? 0) < MEETUP_PICK_ZOOM)
        return mapRef.current?.animateCamera({
          center: camera.center,
          zoom: MEETUP_PICK_ZOOM,
        });
    },
    zoomIntoCell: async ({ latitude, longitude }: MeetupPoint) => {
      const camera = await mapRef.current?.getCamera();
      if (!camera) return;
      await mapRef.current?.animateCamera({
        center: { latitude, longitude },
        zoom: (camera.zoom ?? 0) - Math.log2(MEETUP_CELL_ZOOM),
      });
      setBox(
        meetupBoxOf({
          latitude,
          longitude,
          latitudeDelta: (box.maxLatitude - box.minLatitude) * MEETUP_CELL_ZOOM,
          longitudeDelta:
            (box.maxLongitude - box.minLongitude) * MEETUP_CELL_ZOOM,
        }),
      );
    },
    onMapReady: () => setIsMapReady(true),
    onRegionChangeComplete: (region: Region) => setBox(meetupBoxOf(region)),
  };
}

// moves the map to a meetup when it opens, and again if its exact place comes later. Not when anything else about it
// changes: the student may have moved the map since
export function useMeetupInView(
  meetup: MeetupPin | undefined,
  show: (meetup: MeetupPin) => void,
) {
  const showMeetup = useEffectEvent(() => {
    if (meetup) show(meetup);
  });
  useEffect(() => {
    showMeetup();
  }, [meetup?.latitude, meetup?.longitude]);
}
