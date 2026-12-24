import { useState } from "react";
import type { MarkerDescriptor } from "react-native-better-maps";
import type { MeetupMark } from "@/@types";
import {
  MEETUP_PIN,
  MEETUP_PIN_BATCH,
  meetupPinKey,
  meetupPinWidth,
} from "@/utils";

// the map takes only pictures for pins: gives it the marks whose look is drawn already, and the next few
// looks to draw, for MeetupPinImages
export function useMeetupMarkers(marks: MeetupMark[]) {
  // the pictures drawn so far, by how a pin looks
  const [images, setImages] = useState<Record<string, string>>({});
  const onDraw = (key: string, uri: string) =>
    setImages((current) => ({ ...current, [key]: uri }));

  // a mark waits for its picture: without one the map would draw its own red pin
  const markers = marks.flatMap(({ id, point, look }): MarkerDescriptor[] => {
    const uri = images[meetupPinKey(look)];
    if (!uri) return [];
    const height = look.label ? MEETUP_PIN.height : MEETUP_PIN.labelTop;
    return [
      {
        id,
        coordinate: { latitude: point.latitude, longitude: point.longitude },
        image: { uri, width: meetupPinWidth(look.label), height },
        anchor: { x: 0.5, y: MEETUP_PIN.centerY / height },
        clusterable: look.kind !== "count",
      },
    ];
  });
  const looks = new Map(marks.map(({ look }) => [meetupPinKey(look), look]));
  const missingLooks = [...looks]
    .filter(([key]) => !images[key])
    .map(([, look]) => look)
    .slice(0, MEETUP_PIN_BATCH);
  return { markers, missingLooks, onDraw };
}
