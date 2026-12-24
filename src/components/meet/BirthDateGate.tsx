import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
// the file, not the @/components/profile barrel: profile imports this feature back
import { ProfileButton } from "@/components/profile/ProfileButton";
import { UIButton, UICollapsingHeader, UIEmpty, UIPage, UIText } from "@/ui";
import { BirthDateSheet } from "./BirthDateSheet";

// in place of the whole Meet tab until the birth date is known: the cards and the meetups both need an age
export const BirthDateGate = () => {
  const { t } = useTranslation();
  const birthDateRef = useRef<BottomSheetModal>(null);
  const handlePress = () => birthDateRef.current?.present();

  return (
    <UIPage>
      <UICollapsingHeader
        title={t("tabs.connections")}
        isCompact={false}
        actions={<ProfileButton />}
      />
      <UIEmpty isScreenCentred>
        <View style={styles.texts}>
          <UIText size="title3" weight="semibold" style={styles.centered}>
            {t("connections.birthDateAsk")}
          </UIText>
          <UIText size="sm" color="secondary" style={styles.centered}>
            {t("connections.birthDateHint")}
          </UIText>
        </View>
        <UIButton
          accessibilityRole="button"
          onPress={handlePress}
          style={styles.button}
        >
          <UIText weight="semibold" color="black">
            {t("connections.pickBirthDate")}
          </UIText>
        </UIButton>
      </UIEmpty>
      <BirthDateSheet ref={birthDateRef} />
    </UIPage>
  );
};

const styles = StyleSheet.create((theme) => ({
  texts: { gap: theme.vs(6) },
  centered: { textAlign: "center" },
  // as wide as its label: across the whole empty page it outweighs the question
  button: {
    width: "auto",
    marginTop: theme.vs(8),
    paddingHorizontal: theme.s(28),
  },
}));
