import { useTranslation } from "react-i18next";

import { StyleSheet } from "react-native-unistyles";
import { useFeedSave } from "@/hooks";
import { UIPressable, Icon } from "@/ui";

type SaveButtonProps = {
  id: string;
  saved: boolean;
};

export const SaveButton = ({ id, saved }: SaveButtonProps) => {
  const { t } = useTranslation();
  const { mutate: setSave } = useFeedSave(id);

  const handlePress = () => setSave(!saved);

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={t(saved ? "apiState.unsave" : "apiState.save")}
      accessibilityState={{ selected: saved }}
      hitSlop={8}
      onPress={handlePress}
      style={styles.button}
    >
      <Icon
        name={saved ? "bookmark-filled" : "bookmark"}
        size={16}
        uniProps={(theme) => ({
          color: saved ? theme.colors.lavender : theme.colors.white60,
        })}
      />
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(5),
  },
}));
