import { type BottomSheetModal, BottomSheetView } from "@gorhom/bottom-sheet";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon, UIBottomSheet, UIButton, UIText } from "@/ui";

type VerificationDeclinedSheetProps = {
  ref: Ref<BottomSheetModal>;
  reason: string;
  note?: string | null;
  onPhotoPress: () => void;
};

// why the last student ID was declined: the reason, the moderator's own words, and the way to send a new photo
export const VerificationDeclinedSheet = ({
  ref,
  reason,
  note,
  onPhotoPress,
}: VerificationDeclinedSheetProps) => {
  const { t } = useTranslation();

  return (
    <UIBottomSheet ref={ref} title={t("verify.declinedTitle")}>
      <BottomSheetView style={styles.content}>
        <View style={styles.section}>
          <UIText size="xs" weight="semibold" color="gray">
            {t("verify.declinedReasonLabel")}
          </UIText>
          {/* the reasons are written to follow "declined:", so lower case */}
          <UIText size="md">
            {reason.charAt(0).toUpperCase() + reason.slice(1)}
          </UIText>
        </View>
        {note ? (
          <View style={styles.section}>
            <UIText size="xs" weight="semibold" color="gray">
              {t("verify.moderatorNote")}
            </UIText>
            <UIText size="md">{note}</UIText>
          </View>
        ) : null}
        <UIButton
          size="rg"
          radius="sm"
          onPress={onPhotoPress}
          style={styles.button}
        >
          <Icon
            name="camera"
            size={20}
            uniProps={(theme) => ({ color: theme.colors.ink })}
          />
          <UIText weight="semibold" size="md" color="black">
            {t("verify.takePhoto")}
          </UIText>
        </UIButton>
      </BottomSheetView>
    </UIBottomSheet>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  // the title's own inset, so the text lines up under it
  content: {
    gap: theme.vs(16),
    paddingTop: theme.vs(8),
    paddingHorizontal: theme.s(8),
    paddingBottom: rt.insets.bottom + theme.vs(8),
  },
  section: {
    gap: theme.vs(4),
  },
  button: {
    flexDirection: "row",
    gap: theme.s(8),
  },
}));
