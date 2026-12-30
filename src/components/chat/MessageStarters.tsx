import { type Control, useController } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { MessageFormValues } from "@/@types";
import { UIGlass, UIPressable, UIText } from "@/ui";

type MessageStartersProps = {
  control: Control<MessageFormValues>;
  starters: string[];
  /** while one is on its way, so a second tap sends nothing */
  isDisabled: boolean;
  onSend: (text: string) => void;
};

// ready first messages in a row over an empty field; a tap sends one
export const MessageStarters = ({
  control,
  starters,
  isDisabled,
  onSend,
}: MessageStartersProps) => {
  const { t } = useTranslation();
  const { field } = useController({ control, name: "text" });
  if (field.value) return null;
  return (
    <ScrollView
      horizontal
      // a tap on a message keeps the keyboard open
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.row}
    >
      {starters.map((text) => (
        <UIPressable
          key={text}
          accessibilityRole="button"
          accessibilityHint={t("app.send")}
          disabled={isDisabled}
          onPress={() => onSend(text)}
        >
          <UIGlass radius={18} style={styles.starter}>
            <UIText size="sm">{text}</UIText>
          </UIGlass>
        </UIPressable>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create((theme) => ({
  // edge to edge past the composer's side padding
  scroll: {
    marginHorizontal: -theme.s(12),
    marginBottom: theme.vs(8),
  },
  row: {
    paddingHorizontal: theme.s(12),
    gap: theme.s(8),
  },
  // a set height: an emoji makes its line taller
  starter: {
    height: theme.vs(36),
    justifyContent: "center",
    paddingHorizontal: theme.s(14),
  },
}));
