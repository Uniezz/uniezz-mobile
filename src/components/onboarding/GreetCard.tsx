import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { Author } from "@/@types";
import { useCreateChatRequest } from "@/hooks";
import { s, vs } from "@/theme/scale";
import {
  UIButton,
  UIImage,
  UIPressable,
  UIStaffBadge,
  UIStudentName,
  UIText,
  UIUniversityLogo,
} from "@/ui";
import {
  apiErrorKey,
  authorName,
  PROFILE_CAT,
  profileHref,
  staffAccessibilityName,
} from "@/utils";

type GreetCardProps = {
  student: Author;
  message: string;
  index: number;
  /** the card's place in the list, its gaps included */
  width: number;
  /** how far the list is scrolled */
  offset: SharedValue<number>;
  /** a tap opens the student's profile */
  hasProfileLink: boolean;
  isWritten: boolean;
};

// a student and a ready message to them; beside the middle one the cards are smaller and lower, and the
// photo moves slower than its card
export const GreetCard = ({
  student,
  message,
  index,
  width,
  offset,
  hasProfileLink,
  isWritten,
}: GreetCardProps) => {
  const { t } = useTranslation();
  // each card sends on its own, so the others stay as they are meanwhile
  const { createRequest, isPending } = useCreateChatRequest();
  const name = authorName(student) || t("apiState.student");
  const sendLabel = t(isWritten ? "chat.sent" : "app.send");
  const handleProfilePress = () => router.push(profileHref(student.id));
  const handleSendPress = async () => {
    try {
      await createRequest(student.id, message);
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  };

  // worked out here: an animated style cannot call the scale functions
  const drop = vs(16);
  const slide = s(20);
  const cardStyle = useAnimatedStyle(() => {
    const distance = Math.abs(offset.value / width - index);
    return {
      transform: [
        {
          translateY: interpolate(
            distance,
            [0, 1],
            [0, drop],
            Extrapolation.CLAMP,
          ),
        },
        {
          scale: interpolate(distance, [0, 1], [1, 0.9], Extrapolation.CLAMP),
        },
      ],
    };
  });
  const photoStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: interpolate(
          offset.value / width - index,
          [-1, 1],
          [-slide, slide],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  return (
    <View style={styles.slot(width)}>
      <Animated.View style={[styles.card(width), cardStyle]}>
        {/* without a link the card is only a picture: the button reads the name out */}
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={staffAccessibilityName(name, student, t)}
          disabled={!hasProfileLink}
          accessibilityElementsHidden={!hasProfileLink}
          importantForAccessibility={
            hasProfileLink ? "auto" : "no-hide-descendants"
          }
          onPress={handleProfilePress}
          style={styles.student}
        >
          <View style={styles.cover}>
            <Animated.View style={[styles.photo, photoStyle]}>
              <UIImage
                source={student.avatarUrl ? { uri: student.avatarUrl } : null}
                fallback={PROFILE_CAT}
                contentFit={student.avatarUrl ? "cover" : "contain"}
                contentPosition={student.avatarUrl ? "center" : "bottom"}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          </View>
          <View style={styles.text}>
            <View style={styles.line}>
              <UIStudentName
                name={name}
                look={student.style}
                weight="medium"
                numberOfLines={1}
                style={styles.shrink}
              />
              <UIUniversityLogo id={student.universityId} size="xxs" />
              <UIStaffBadge staff={student} size="sm" />
            </View>
            <UIText size="title2" weight="bold" style={styles.message}>
              {message}
            </UIText>
          </View>
        </UIPressable>
        <UIButton
          type={isWritten ? "secondary" : undefined}
          accessibilityRole="button"
          accessibilityLabel={`${sendLabel}, ${name}: ${message}`}
          loading={isPending}
          disabled={isWritten}
          onPress={handleSendPress}
          style={styles.send}
        >
          <UIText weight="semibold" color={isWritten ? "white" : "black"}>
            {sendLabel}
          </UIText>
        </UIButton>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  slot: (width: number) => ({
    width,
    paddingHorizontal: theme.s(8),
    justifyContent: "center",
  }),
  card: (width: number) => ({
    flex: 1,
    minHeight: theme.vs(340),
    maxHeight: width * 1.95,
    overflow: "hidden",
    borderRadius: theme.vs(24),
    backgroundColor: theme.colors.surface,
  }),
  student: { flex: 1 },
  // the cat's own purple, seen behind it and while a photo loads
  cover: {
    flex: 1,
    overflow: "hidden",
    backgroundColor: theme.colors.purple,
  },
  // wider than its frame by as much as it moves
  photo: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: -theme.s(20),
    right: -theme.s(20),
  },
  text: {
    gap: theme.vs(6),
    paddingTop: theme.vs(16),
    paddingHorizontal: theme.s(18),
  },
  line: { flexDirection: "row", alignItems: "center", gap: theme.s(6) },
  shrink: { flexShrink: 1 },
  // two lines, so the photos are equally tall
  message: { lineHeight: theme.vs(26), minHeight: theme.vs(52) },
  // the button is as wide as its parent, so the side gaps are on its box
  send: {
    width: "auto",
    marginTop: theme.vs(14),
    marginHorizontal: theme.s(16),
    marginBottom: theme.vs(16),
  },
}));
