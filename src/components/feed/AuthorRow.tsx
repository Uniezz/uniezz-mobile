import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleProp, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Author } from "@/@types";
import { useMyProfile } from "@/hooks";
import {
  UIPressable,
  type UIPressableProps,
  UIAvatar,
  UIStaffBadge,
  UIStudentName,
  UIText,
  UIUniversityLogo,
} from "@/ui";
import { authorName, profileHref, staffAccessibilityName } from "@/utils";
// the file, not the @/components/profile barrel: profile imports this feature back
import { VerifiedTick } from "@/components/profile/VerifiedTick";

type AuthorRowProps = {
  author: Author;
  /** shown after the university, e.g. the post date */
  meta?: string;
  /** e.g. inside the author's own posts, where their profile is the screen behind */
  disabled?: boolean;
  /** a smaller avatar and the meta on the name line, e.g. on a post card without a photo */
  inline?: boolean;
  /** the avatar and name alone, where a university and a role don't fit, e.g. the chip over a shared
   *  post's photo in a chat */
  nameOnly?: boolean;
  style?: StyleProp<ViewStyle>;
} & Pick<UIPressableProps, "accessibilityActions" | "onAccessibilityAction">;

// avatar, name, university and a staff member's role badge, the meta under them; the whole row opens the
// author's profile
export const AuthorRow = ({
  author,
  meta,
  disabled,
  inline,
  nameOnly,
  style,
  ...accessibilityProps
}: AuthorRowProps) => {
  const { t } = useTranslation();
  const { data: me } = useMyProfile();
  const name = authorName(author) || t("apiState.student");
  const handlePress = () => router.push(profileHref(author.id, me?.id));

  return (
    <UIPressable
      accessibilityRole="link"
      accessibilityLabel={staffAccessibilityName(name, author, t)}
      onPress={handlePress}
      disabled={disabled}
      hitSlop={6}
      style={[styles.row, style]}
      {...accessibilityProps}
    >
      <UIAvatar
        size={inline ? "xs" : "sm"}
        imageSrc={author.avatarUrl}
        frame={author.style?.frame}
      />
      <View style={styles.text}>
        <View style={styles.nameLine}>
          <UIStudentName
            name={name}
            look={author.style}
            size="sm"
            weight="medium"
            numberOfLines={1}
            style={styles.name}
          />
          {nameOnly ? null : (
            <>
              <UIUniversityLogo id={author.universityId} size="xxs" />
              <UIStaffBadge staff={author} size="sm" />
              <VerifiedTick />
            </>
          )}
          {inline && meta ? (
            <UIText size="xs" color="secondary" numberOfLines={1}>
              · {meta}
            </UIText>
          ) : null}
        </View>
        {!inline && meta ? (
          <UIText size="xs" color="secondary" numberOfLines={1}>
            {meta}
          </UIText>
        ) : null}
      </View>
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  // the date under the name, so a long name with a staff badge keeps the university in view
  text: {
    flexShrink: 1,
    gap: theme.vs(1),
  },
  nameLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
  // the name gives way first, so the university stays visible
  name: {
    flexShrink: 1,
  },
}));
