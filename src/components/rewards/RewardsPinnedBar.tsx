import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { EaseView } from "react-native-ease";
import { StyleSheet } from "react-native-unistyles";
import type { DailyQuests } from "@/@types";
import { Icon, UIButton, UIGlass, UIPressable, UIText } from "@/ui";
import { HEADER_TRANSITION, PINNED_LINE_SLIDE } from "@/utils";

type RewardsPinnedBarProps = {
  inviteCode?: string;
  onInvitePress: () => void;
  onCopyPress: () => void;
  /** once the invite card scrolls under the header */
  isInviteShown: boolean;
  quests?: DailyQuests;
  /** once the quests card scrolls under the header */
  areQuestsShown: boolean;
};

// the invite and today's quests in one line each, pinned under the tabs once their cards scroll away
export const RewardsPinnedBar = ({
  inviteCode,
  onInvitePress,
  onCopyPress,
  isInviteShown,
  quests,
  areQuestsShown,
}: RewardsPinnedBarProps) => {
  const { t } = useTranslation();
  const questList = quests?.quests ?? [];
  const doneCount = questList.filter(({ done }) => done).length;

  // both lines stay mounted, so each fades and slides on its own both ways
  return (
    <View style={styles.bar}>
      {inviteCode ? (
        // the whole line shares, as the card's button; amber, the coins' colour, as the call to earn them
        <EaseView
          animate={{
            opacity: isInviteShown ? 1 : 0,
            translateY: isInviteShown ? 0 : -PINNED_LINE_SLIDE,
          }}
          transition={HEADER_TRANSITION}
          style={styles.line(isInviteShown)}
        >
          <UIButton
            radius="sm"
            style={styles.invite}
            accessibilityRole="button"
            accessibilityLabel={`${t("rewards.inviteFriends")}: ${inviteCode}`}
            onPress={onInvitePress}
          >
            <UIText weight="semibold" color="black">
              {inviteCode}
            </UIText>
            {/* the icon copies just the code */}
            <UIPressable
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={`${t("chat.copy")}: ${inviteCode}`}
              onPress={onCopyPress}
            >
              <Icon
                name="copy"
                size={18}
                uniProps={(theme) => ({ color: theme.colors.ink })}
              />
            </UIPressable>
          </UIButton>
        </EaseView>
      ) : null}
      {quests ? (
        <EaseView
          animate={{
            opacity: areQuestsShown ? 1 : 0,
            translateY: areQuestsShown ? 0 : -PINNED_LINE_SLIDE,
          }}
          transition={HEADER_TRANSITION}
          style={styles.line(areQuestsShown)}
        >
          <UIGlass radius={16} style={styles.quests}>
            <UIText size="sm" weight="semibold">
              {t("rewards.questsTitle")}
            </UIText>
            <UIText size="sm" color="secondary">
              {doneCount}/{questList.length}
            </UIText>
            <View style={styles.track}>
              <View
                style={styles.fill(
                  questList.length ? doneCount / questList.length : 0,
                  quests.completed,
                )}
              />
            </View>
          </UIGlass>
        </EaseView>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  bar: {
    gap: theme.vs(8),
    pointerEvents: "box-none",
  },
  // a hidden line lets touches through to the list under it
  line: (isShown: boolean) => ({
    pointerEvents: isShown ? "auto" : "none",
  }),
  invite: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: theme.s(16),
    backgroundColor: theme.colors.amber,
  },
  quests: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(10),
    paddingHorizontal: theme.s(16),
    paddingVertical: theme.vs(14),
  },
  track: {
    flex: 1,
    height: theme.vs(6),
    borderRadius: theme.vs(3),
    overflow: "hidden",
    backgroundColor: theme.colors.white10,
  },
  fill: (ratio: number, isDone: boolean) => ({
    width: `${ratio * 100}%`,
    height: "100%",
    backgroundColor: isDone ? theme.colors.green : theme.colors.amber,
  }),
}));
