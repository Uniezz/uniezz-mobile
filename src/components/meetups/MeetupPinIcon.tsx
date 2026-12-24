import type { Ref } from "react";
import type { LayoutChangeEvent } from "react-native";
import Svg, { Circle, G, Path, Rect, Text } from "react-native-svg";
import type { MeetupPinLook } from "@/@types";
import { fonts } from "@/theme";
import {
  MEETUP_PIN,
  MEETUP_PIN_COLORS,
  MEETUP_PIN_INK,
  MEETUP_PIN_RED,
  MEETUP_PIN_WHITE,
  meetupPinWidth,
  SPLASH_LOGO_BOX as LOGO,
  SPLASH_LOGO_PATH,
} from "@/utils";

type MeetupPinIconProps = {
  ref?: Ref<Svg>;
  look: MeetupPinLook;
  onLayout?: (event: LayoutChangeEvent) => void;
};

// a meetup's pin: the uniezz "U" in its colour, a badge for what the student has to do with it, and when it is.
// All in SVG, as the map takes only pictures (MeetupPinImage) and the legend shows the same pins
export const MeetupPinIcon = ({ ref, look, onLayout }: MeetupPinIconProps) => {
  const { kind, label, count = 0 } = look;
  const { fill, ink } = MEETUP_PIN_COLORS[kind];
  const width = meetupPinWidth(label);
  const center = width / 2;
  const scale = MEETUP_PIN.logo / LOGO.height;

  return (
    <Svg
      ref={ref}
      width={width}
      height={label ? MEETUP_PIN.height : MEETUP_PIN.labelTop}
      onLayout={onLayout}
    >
      <Circle
        cx={center}
        cy={MEETUP_PIN.centerY}
        r={MEETUP_PIN.radius}
        fill={fill}
        stroke={MEETUP_PIN_WHITE}
        strokeWidth={3}
      />
      {kind === "count" ? (
        <Text
          x={center}
          y={MEETUP_PIN.centerY + 6}
          fill={ink}
          fontFamily={fonts.Geist}
          fontSize={16}
          fontWeight="700"
          textAnchor="middle"
        >
          {label}
        </Text>
      ) : (
        <G
          transform={`translate(${center - (LOGO.width * scale) / 2} ${
            MEETUP_PIN.centerY - MEETUP_PIN.logo / 2
          }) scale(${scale}) translate(${-LOGO.x} ${-LOGO.y})`}
        >
          <Path d={SPLASH_LOGO_PATH} fill={ink} />
        </G>
      )}
      {kind === "requested" || kind === "joined" ? (
        <G transform={`translate(${center + 17} ${MEETUP_PIN.centerY - 17})`}>
          <Circle r={10.5} fill={MEETUP_PIN_WHITE} />
          <G transform="translate(-6.5 -6.5) scale(0.54)">
            {/* lucide's timer and check */}
            <Path
              d={
                kind === "joined"
                  ? "M20 6 9 17l-5-5"
                  : "M10 2h4M12 14l3-3M4 14a8 8 0 1 0 16 0a8 8 0 1 0-16 0"
              }
              fill="none"
              stroke={MEETUP_PIN_INK}
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>
        </G>
      ) : null}
      {kind === "mine" && count > 0 ? (
        <G transform={`translate(${center + 17} ${MEETUP_PIN.centerY - 17})`}>
          <Circle
            r={11}
            fill={MEETUP_PIN_RED}
            stroke={MEETUP_PIN_INK}
            strokeWidth={2}
          />
          <Text
            y={4.2}
            fill={MEETUP_PIN_WHITE}
            fontFamily={fonts.Geist}
            fontSize={count > 9 ? 10 : 12}
            fontWeight="700"
            textAnchor="middle"
          >
            {count > 99 ? "99" : count}
          </Text>
        </G>
      ) : null}
      {label && kind !== "count" ? (
        <>
          <Rect
            x={1}
            y={MEETUP_PIN.labelTop}
            width={width - 2}
            height={MEETUP_PIN.labelHeight}
            rx={MEETUP_PIN.labelHeight / 2}
            fill={MEETUP_PIN_INK}
            fillOpacity={0.88}
          />
          <Text
            x={center}
            y={MEETUP_PIN.labelTop + 15.5}
            fill={MEETUP_PIN_WHITE}
            fontFamily={fonts.Geist}
            fontSize={12}
            fontWeight="600"
            textAnchor="middle"
          >
            {label}
          </Text>
        </>
      ) : null}
    </Svg>
  );
};
