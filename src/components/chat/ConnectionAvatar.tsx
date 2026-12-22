import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Connection } from "@/@types";
import {
  UIAvatar,
  UIPressable,
  UISpinner,
  UIStaffBadge,
  UIStudentName,
  UIText,
} from "@/ui";
import {
  atUsername,
  CONNECTION_MATCH_WIDTH,
  staffAccessibilityName,
} from "@/utils";

type ConnectionAvatarProps = {
  connection: Connection;
  /** a tap, e.g. to open the direct conversation */
  onOpen: (connection: Connection) => void;
  /** a long press, e.g. to remove the connection */
  onRemove: (connection: Connection) => void;
  /** its chat is opening or it is being removed: the avatar spins and takes no taps */
  isBusy?: boolean;
};

// one match in the chat tab's row: avatar, first name and how you connected
export const ConnectionAvatar = ({
  connection,
  onOpen,
  onRemove,
  isBusy = false,
}: ConnectionAvatarProps) => {
  const { t } = useTranslation();
  const { profile, mode } = connection;
  const name =
    profile.firstName || atUsername(profile) || t("apiState.student");
  const handlePress = () => onOpen(connection);
  const handleLongPress = () => onRemove(connection);

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={staffAccessibilityName(name, profile, t)}
      accessibilityHint={t("connections.removeHint")}
      accessibilityState={{ busy: isBusy }}
      disabled={isBusy}
      onPress={handlePress}
      onLongPress={handleLongPress}
      style={styles.match}
    >
      <View>
        <UIAvatar
          size="lg"
          imageSrc={profile.avatarUrl}
          frame={profile.style?.frame}
        />
        {isBusy ? (
          <View style={styles.busy}>
            <UISpinner cover />
          </View>
        ) : null}
        {/* no room beside the name here, so the role sits on the avatar's lower edge */}
        <View style={styles.staff}>
          <View style={styles.staffGround}>
            <UIStaffBadge staff={profile} size="sm" />
          </View>
        </View>
      </View>
      <View style={styles.name}>
        <UIStudentName
          name={name}
          look={profile.style}
          size="xs"
          numberOfLines={1}
          style={styles.shrink}
        />
      </View>
      <UIText size="xs" color="secondary" numberOfLines={1}>
        {t(`app.${mode}`)}
      </UIText>
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  // centred under the avatar and free to be wider than it
  staff: {
    position: "absolute",
    left: -theme.s(12),
    right: -theme.s(12),
    bottom: -theme.vs(4),
    alignItems: "center",
  },
  // the page colour under the see-through pill, so the photo does not show through it
  staffGround: {
    borderRadius: theme.vs(999),
    backgroundColor: theme.colors.ink,
  },
  match: {
    width: theme.s(CONNECTION_MATCH_WIDTH),
    // the list ignores gap, so each match keeps its own spacing
    marginRight: theme.s(14),
    alignItems: "center",
    gap: theme.vs(2),
  },
  // rounds the spinner's cover; around the avatar itself it would cut a bought frame
  busy: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: theme.vs(999),
    overflow: "hidden",
  },
  name: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(2),
  },
  shrink: { flexShrink: 1 },
}));
