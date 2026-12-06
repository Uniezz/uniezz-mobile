import { useFlashListContext, useRecyclingState } from "@shopify/flash-list";
import { useTranslation } from "react-i18next";
import { LayoutAnimation, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { FaqEntry } from "@/@types";
import { UIPressable, Icon, UIGlass, UILinkText, UIText } from "@/ui";
import {
  FAQ_CLOSE_ANIMATION,
  FAQ_OPEN_ANIMATION,
  FAQ_STATUS_LABELS,
} from "@/utils";

type FaqItemProps = {
  entry: FaqEntry;
};

export function FaqItem({ entry }: FaqItemProps) {
  const { t } = useTranslation();
  // FlashList reuses rows for other entries; this resets the open state when the entry changes
  const [isOpen, setIsOpen] = useRecyclingState(false, [entry.id]);

  const list = useFlashListContext();

  const handlePress = () => {
    // FlashList stops recycling rows for this render, or the animation jumps
    list?.getRef()?.prepareForLayoutAnimationRender();
    LayoutAnimation.configureNext(
      isOpen ? FAQ_CLOSE_ANIMATION : FAQ_OPEN_ANIMATION,
    );
    setIsOpen(!isOpen);
  };

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityState={{ expanded: isOpen }}
      onPress={handlePress}
    >
      <UIGlass radius={16} style={styles.card}>
        {/* the student's own question: "waiting" until a moderator publishes it, then "mine" */}
        {entry.isMine ? (
          <UIText
            size="xs"
            weight="semibold"
            color="secondary"
            style={styles.status}
          >
            {t(FAQ_STATUS_LABELS[entry.status])}
          </UIText>
        ) : null}
        <View style={styles.question}>
          <UIText weight="semibold" style={styles.text}>
            {entry.question}
          </UIText>
          <Icon name={isOpen ? "chevron-up" : "chevron-down"} size={18} />
        </View>
        {isOpen ? (
          <UILinkText color="secondary">{entry.answer}</UILinkText>
        ) : null}
      </UIGlass>
    </UIPressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    gap: theme.vs(8),
    padding: theme.s(14),
  },
  question: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
  },
  text: { flex: 1 },
  status: {
    alignSelf: "flex-start",
    paddingHorizontal: theme.s(8),
    paddingVertical: theme.vs(3),
    borderRadius: theme.vs(12),
    borderWidth: 1,
    borderColor: theme.colors.white10,
    backgroundColor: theme.colors.white5,
    overflow: "hidden",
  },
}));
