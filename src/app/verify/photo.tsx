import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native-unistyles";
import type { PickedImage } from "@/@types";
import { AuthPage, AuthTerms } from "@/components";
import { StudentIdCamera, StudentIdCard } from "@/components/verify";
import { useRequestVerification } from "@/hooks";
import { Icon, UIButton, UIText } from "@/ui";
import { askCameraPermission } from "@/utils";

// the student ID photos for a moderator: the drawn card shows which side comes next, then the camera opens;
// the front is kept here while the back is taken, and both go in one request
export default function VerifyPhotoScreen() {
  const { t } = useTranslation();
  const [front, setFront] = useState<PickedImage | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const { mutate: requestVerification, isPending } = useRequestVerification();

  const handleBackPress = () => router.back();
  const handlePhotoPress = async () => {
    if (await askCameraPermission()) setIsCameraOpen(true);
  };
  const handleCameraClose = () => setIsCameraOpen(false);
  // the front waits here for the back; the back sends both, and the verify screen shows the request
  // under review
  const handleCapture = (image: PickedImage) => {
    setIsCameraOpen(false);
    if (!front) return setFront(image);
    requestVerification({ front, back: image }, { onSuccess: handleBackPress });
  };

  return (
    <AuthPage
      topText={t(front ? "verify.backTitle" : "verify.frontTitle")}
      bottomText={t(front ? "verify.photoFrontDone" : "verify.photoTips")}
      illustration={<StudentIdCard side={front ? "back" : "front"} />}
    >
      <UIButton
        size="rg"
        radius="sm"
        onPress={handlePhotoPress}
        loading={isPending}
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
      <UIButton
        type="ghost"
        size="rg"
        radius="sm"
        onPress={handleBackPress}
        style={styles.button}
      >
        <Icon
          name="arrow-left"
          size={18}
          uniProps={(theme) => ({ color: theme.colors.white60 })}
        />
        <UIText weight="semibold" color="secondary">
          {t("app.back")}
        </UIText>
      </UIButton>
      <UIText size="sm" color="secondary" style={styles.note}>
        {t("verify.photoNote")}
      </UIText>
      <AuthTerms />
      <StudentIdCamera
        side={front ? "back" : "front"}
        isVisible={isCameraOpen}
        onCapture={handleCapture}
        onClose={handleCameraClose}
      />
    </AuthPage>
  );
}

const styles = StyleSheet.create((theme) => ({
  button: {
    flexDirection: "row",
    gap: theme.s(8),
    marginTop: theme.vs(10),
  },
  note: {
    textAlign: "center",
    paddingTop: theme.vs(12),
    paddingBottom: theme.vs(8),
  },
}));
