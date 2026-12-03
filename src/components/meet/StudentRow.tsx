import { useRecyclingState } from "@shopify/flash-list";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import {
  type NativeSyntheticEvent,
  type TextLayoutEventData,
  View,
} from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ProfileSummary } from "@/@types";
import { useMyProfile } from "@/hooks";
import {
  UIPressable,
  Icon,
  UIAvatar,
  UIStaffBadge,
  UIText,
  UIUniversityLogo,
} from "@/ui";
import {
  authorName,
  profileHref,
  shortAuthorName,
  staffRoleKey,
  UNIVERSITY_SHORT_NAMES,
} from "@/utils";

// a student in the directory; opens their profile, or your own
export const StudentRow = ({ student }: { student: ProfileSummary }) => {
  const { t } = useTranslation();
  const name = authorName(student) || t("apiState.student");
  // the short code fits beside the logo; a full name like "Uniwersytet Marii Curie-Skłodowskiej" truncates
  const university =
    UNIVERSITY_SHORT_NAMES[student.universityId] ??
    student.universityId.toUpperCase();
  const { data: me } = useMyProfile();
  const isStaff = Boolean(student.roles?.length);
  // a name too long to share its line with the role badge drops its last name to an initial; it is
  // first laid out unbounded, so a second line tells it does not fit
  const [isShortName, setIsShortName] = useRecyclingState(false, [student.id]);
  const handleNameLayout = ({
    nativeEvent,
  }: NativeSyntheticEvent<TextLayoutEventData>) => {
    if (nativeEvent.lines.length > 1) setIsShortName(true);
  };
  const isMeasuringName = isStaff && !isShortName;
  const handlePress = () => router.push(profileHref(student.id, me?.id));

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={
        student.roles?.length
          ? `${name}, ${t(staffRoleKey(student.roles))}`
          : name
      }
      onPress={handlePress}
      style={styles.row}
    >
      <UIAvatar imageSrc={student.avatarUrl} style={styles.avatar} />
      <View style={styles.text}>
        <View style={styles.name}>
          <UIText
            weight="semibold"
            numberOfLines={isMeasuringName ? undefined : 1}
            onTextLayout={isMeasuringName ? handleNameLayout : undefined}
            style={styles.shrink}
          >
            {isShortName ? shortAuthorName(student) || name : name}
          </UIText>
          <UIStaffBadge roles={student.roles} />
        </View>
        <View style={styles.university}>
          <UIUniversityLogo id={student.universityId} size="xxs" />
          <UIText
            size="sm"
            color="secondary"
            numberOfLines={1}
            style={styles.universityName}
          >
            {university}
          </UIText>
        </View>
      </View>
      <Icon
        name="chevron-right"
        size={16}
        uniProps={(theme) => ({ color: theme.colors.white40 })}
      />
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  avatar: { borderWidth: 0 },
  // a plain row like the chat list's, no card
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    paddingVertical: theme.vs(10),
  },
  text: {
    flex: 1,
    gap: theme.vs(4),
  },
  name: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
  },
  shrink: {
    flexShrink: 1,
  },
  university: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
  universityName: {
    flexShrink: 1,
  },
}));
