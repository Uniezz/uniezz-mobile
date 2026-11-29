import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon, UIIconButton, UIText } from "@/ui";

type ChatSearchBarProps = {
  query: string;
  /** the match shown, from the newest */
  index: number;
  count: number;
  /** more matches load on Older */
  hasMore: boolean;
  /** the matches are loading: the count waits */
  isBusy: boolean;
  /** a refused search, e.g. too broad or over the limit */
  errorMessage?: string;
  onOlder: () => void;
  onNewer: () => void;
  onClose: () => void;
};

// under the chat header after a search: the query, which match is shown, and arrows that step through
// the matches, wrapping around as in Telegram; each press scrolls back to the match
export function ChatSearchBar({
  query,
  index,
  count,
  hasMore,
  isBusy,
  errorMessage,
  onOlder,
  onNewer,
  onClose,
}: ChatSearchBarProps) {
  const { t } = useTranslation();
  const isStepDisabled = isBusy || count === 0;
  return (
    <View style={styles.bar}>
      <View style={styles.row}>
        <UIText
          size="sm"
          weight="semibold"
          numberOfLines={1}
          style={styles.query}
        >
          {query}
        </UIText>
        {isBusy ? null : (
          <UIText size="sm" color="secondary">
            {`${count ? index + 1 : 0}/${count}${hasMore ? "+" : ""}`}
          </UIText>
        )}
        <UIIconButton
          accessibilityRole="button"
          accessibilityLabel={t("chat.olderMatch")}
          disabled={isStepDisabled}
          onPress={onOlder}
        >
          <Icon name="chevron-up" size={18} />
        </UIIconButton>
        <UIIconButton
          accessibilityRole="button"
          accessibilityLabel={t("chat.newerMatch")}
          disabled={isStepDisabled}
          onPress={onNewer}
        >
          <Icon name="chevron-down" size={18} />
        </UIIconButton>
        <UIIconButton
          accessibilityRole="button"
          accessibilityLabel={t("app.close")}
          onPress={onClose}
        >
          <Icon name="x" size={18} />
        </UIIconButton>
      </View>
      {errorMessage ? (
        <UIText size="xs" color="secondary">
          {errorMessage}
        </UIText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  bar: {
    gap: theme.vs(4),
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  query: {
    flex: 1,
  },
}));
