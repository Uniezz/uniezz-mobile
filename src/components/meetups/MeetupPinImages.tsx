import { File, Paths } from "expo-file-system";
import { useRef } from "react";
import { View } from "react-native";
import type Svg from "react-native-svg";
import { StyleSheet } from "react-native-unistyles";
import type { MeetupPinLook } from "@/@types";
import { meetupPinKey } from "@/utils";
import { MeetupPinIcon } from "./MeetupPinIcon";

type MeetupPinImageProps = {
  look: MeetupPinLook;
  /** the picture is saved under this uri */
  onDraw: (key: string, uri: string) => void;
};

const MeetupPinImage = ({ look, onDraw }: MeetupPinImageProps) => {
  const svgRef = useRef<Svg>(null);

  const handleLayout = () =>
    svgRef.current?.toDataURL((base64) => {
      const key = meetupPinKey(look);
      // letters and digits only: the map caches a picture by its path, and Android reads the path undecoded
      const name = Array.from(key, (char) =>
        char.charCodeAt(0).toString(36),
      ).join("-");
      const file = new File(Paths.cache, `pin-${name}.png`);
      file.create({ overwrite: true });
      file.write(base64, { encoding: "base64" });
      onDraw(key, file.uri);
    });

  return <MeetupPinIcon ref={svgRef} look={look} onLayout={handleLayout} />;
};

type MeetupPinImagesProps = {
  /** the pins without a picture yet */
  looks: MeetupPinLook[];
  onDraw: MeetupPinImageProps["onDraw"];
};

// the map takes only pictures for pins, and the text under a pin is known only here, so each look is drawn once
// off the screen and saved as a picture
export const MeetupPinImages = ({ looks, onDraw }: MeetupPinImagesProps) => (
  <View
    pointerEvents="none"
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
    style={styles.offscreen}
  >
    {looks.map((look) => (
      <MeetupPinImage key={meetupPinKey(look)} look={look} onDraw={onDraw} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  offscreen: {
    position: "absolute",
    left: -1000,
    top: 0,
    alignItems: "flex-start",
  },
});
