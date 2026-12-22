import * as Haptics from "expo-haptics";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
  useWindowDimensions,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { scheduleOnRN } from "react-native-worklets";
import type {
  CandidateAction,
  DiscoverCard as DiscoverCardData,
} from "@/@types";
import { hasSeenSwipeHint, markSwipeHintSeen, useHapticsStore } from "@/store";
import { UIAlert } from "@/ui";
import { DISCOVER_CARD_REVEAL, DISCOVER_SWIPE } from "@/utils";
import { DiscoverCard } from "./DiscoverCard";
import { SwipeRing } from "./SwipeRing";

type DiscoverDeckCardProps = {
  card: DiscoverCardData;
  /** the card on top takes the finger; the one under it waits, covered */
  isTop: boolean;
  /** false (a guest or an unverified student): a released card springs back and onBlocked runs */
  canSwipe: boolean;
  /** the card under this one, uncovered the moment this one is thrown */
  nextId?: string;
  /** the card the deck shows uncovered under the top one, shared by the deck's cards */
  uncoveredId: SharedValue<string>;
  /** set when this card was thrown this way and the API refused it: it flies back in from there */
  returnFrom?: CandidateAction;
  /** false once the daily likes are used up: a like springs back, a pass still goes */
  canLike: boolean;
  /** false once the daily superlikes, or the likes they also take, are used up */
  canSuperLike: boolean;
  /** what a superlike costs; without it there is no button */
  superLikePrice?: number;
  /** a throw was refused, e.g. to show why */
  onBlocked: (action: CandidateAction) => void;
  /** the card has flown off */
  onSwipe: (action: CandidateAction, candidateId: string) => void;
  onReportPress: () => void;
};

// one discover card as on Tinder: on top it follows the finger, tilts away from where it was held,
// fills a heart or cross ring toward the throw, and a long or fast enough release throws it off.
// Under the top one it waits covered, mounted so its photos are ready, and uncovers when the top one
// is thrown
export function DiscoverDeckCard({
  card,
  isTop,
  canSwipe,
  canLike,
  canSuperLike,
  superLikePrice,
  nextId,
  uncoveredId,
  returnFrom,
  onBlocked,
  onSwipe,
  onReportPress,
}: DiscoverDeckCardProps) {
  const { t } = useTranslation();
  const { candidateId } = card;
  const { width } = useWindowDimensions();
  const x = useSharedValue(
    returnFrom ? (returnFrom === "pass" ? -1 : 1) * width * 1.5 : 0,
  );
  const y = useSharedValue(0);
  const [isSuperLiking, setIsSuperLiking] = useState(false);
  // held in the top half, the card tilts as if hinged below it; in the bottom half, above it
  const tilt = useSharedValue(1);
  const height = useSharedValue(0);

  // decided on the UI thread, so a busy JS thread never holds the card where it was let go
  const throwCard = (action: CandidateAction, velocityX = 0, velocityY = 0) => {
    "worklet";
    if (
      !canSwipe ||
      (action === "like" && !canLike) ||
      (action === "superLike" && !canSuperLike)
    ) {
      x.value = withSpring(0, { velocity: velocityX });
      y.value = withSpring(0, { velocity: velocityY });
      scheduleOnRN(onBlocked, action);
      return;
    }
    uncoveredId.set(nextId ?? "");
    const direction = action === "pass" ? -1 : 1;
    x.value = withTiming(direction * width * 1.5, {
      duration: DISCOVER_SWIPE.flyMs,
    });
    y.value = withTiming(
      y.value + velocityY * (DISCOVER_SWIPE.flyMs / 1000),
      { duration: DISCOVER_SWIPE.flyMs },
      (finished) => {
        if (finished) scheduleOnRN(onSwipe, action, candidateId);
      },
    );
  };

  const pan = Gesture.Pan()
    // a paid superlike on its way is not caught by a finger
    .enabled(isTop && !isSuperLiking)
    // a tap still flips the photo; a sideways drag takes the card
    .activeOffsetX([-10, 10])
    .onBegin((event) => {
      tilt.value = event.y < height.value / 2 ? 1 : -1;
    })
    .onUpdate((event) => {
      x.value = event.translationX;
      y.value = event.translationY;
    })
    .onEnd((event) => {
      const isFar =
        Math.abs(event.translationX) > width * DISCOVER_SWIPE.distance;
      const isFast =
        Math.abs(event.velocityX) > DISCOVER_SWIPE.velocity &&
        Math.sign(event.velocityX) === Math.sign(event.translationX);
      if (!isFar && !isFast) {
        x.value = withSpring(0, { velocity: event.velocityX });
        y.value = withSpring(0, { velocity: event.velocityY });
        return;
      }
      throwCard(
        event.translationX > 0 ? "like" : "pass",
        event.velocityX,
        event.velocityY,
      );
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      {
        rotate: `${(x.value / width) * DISCOVER_SWIPE.rotation * tilt.value}deg`,
      },
    ],
  }));
  // how far toward the throw the card has gone, 1 at the threshold
  const likeProgress = useDerivedValue(() =>
    Math.max(x.value / (width * DISCOVER_SWIPE.distance), 0),
  );
  const passProgress = useDerivedValue(() =>
    Math.max(-x.value / (width * DISCOVER_SWIPE.distance), 0),
  );
  // a light tap each time the ring closes, so the finger feels where letting go throws the card
  const tapThreshold = () => {
    if (useHapticsStore.getState().enabled)
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };
  useAnimatedReaction(
    () => Math.abs(x.value) >= width * DISCOVER_SWIPE.distance,
    (isPast, wasPast) => {
      if (isPast && wasPast === false) scheduleOnRN(tapThreshold);
    },
  );

  // the first card a student ever sees nudges left and right, once
  const handleLayout = (event: LayoutChangeEvent) => {
    height.value = event.nativeEvent.layout.height;
    if (returnFrom) {
      // the card under it is covered again
      uncoveredId.set("");
      x.set(withSpring(0));
      return;
    }
    if (!isTop || hasSeenSwipeHint()) return;
    markSwipeHintSeen();
    x.set(
      withDelay(
        DISCOVER_SWIPE.hintDelayMs,
        withSequence(
          withTiming(-DISCOVER_SWIPE.hintX, { duration: 500 }),
          withTiming(DISCOVER_SWIPE.hintX, { duration: 500 }),
          withSpring(0),
        ),
      ),
    );
  };
  // the cover fades while the card above flies off, so the next student shows as soon as it is gone
  const coverStyle = useAnimatedStyle(() => ({
    opacity: withTiming(uncoveredId.value === candidateId ? 0 : 1, {
      duration: DISCOVER_SWIPE.flyMs,
    }),
  }));
  const handleSuperLikeConfirm = () => {
    setIsSuperLiking(true);
    x.set(
      withTiming(
        width * DISCOVER_SWIPE.distance,
        { duration: DISCOVER_SWIPE.superLikeMs },
        (finished) => {
          if (finished) throwCard("superLike");
        },
      ),
    );
  };
  // it costs coins, so it asks first; one that would be refused says why without asking
  const handleSuperLikePress = () => {
    if (!canSwipe || !canSuperLike) return onBlocked("superLike");
    UIAlert.show(
      t("connections.superLike"),
      t("connections.superLikeMessage", { price: superLikePrice }),
      [
        { text: t("postComposer.cancel"), style: "cancel" },
        {
          text: t("connections.superLikeSend"),
          onPress: handleSuperLikeConfirm,
        },
      ],
    );
  };
  // VoiceOver and TalkBack cannot drag: the card offers both as actions
  const accessibilityActions = [
    { name: "like", label: t("app.connect") },
    { name: "pass", label: t("app.pass") },
  ];
  const handleAccessibilityAction = ({
    nativeEvent,
  }: AccessibilityActionEvent) => {
    if (nativeEvent.actionName === "like" || nativeEvent.actionName === "pass")
      throwCard(nativeEvent.actionName);
  };

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[styles.layer, cardStyle]}
        entering={returnFrom ? undefined : DISCOVER_CARD_REVEAL}
        onLayout={handleLayout}
        pointerEvents={isTop ? "auto" : "none"}
        importantForAccessibility={isTop ? "auto" : "no-hide-descendants"}
        accessibilityElementsHidden={!isTop}
      >
        <DiscoverCard
          card={card}
          onReportPress={onReportPress}
          onSuperLikePress={
            superLikePrice === undefined ? undefined : handleSuperLikePress
          }
          accessibilityActions={accessibilityActions}
          onAccessibilityAction={handleAccessibilityAction}
        />
        {isTop ? (
          <>
            <SwipeRing
              action={isSuperLiking ? "superLike" : "like"}
              progress={likeProgress}
            />
            <SwipeRing action="pass" progress={passProgress} />
          </>
        ) : (
          // who is next shows only once the card over it is thrown
          <Animated.View style={[styles.cover, coverStyle]} />
        )}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create((theme) => ({
  layer: { ...StyleSheet.absoluteFillObject },
  cover: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: theme.vs(16),
    backgroundColor: theme.colors.surface,
  },
}));
