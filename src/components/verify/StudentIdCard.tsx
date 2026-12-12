import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Animated from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { UIText } from "@/ui";
import {
  STUDENT_ID_CARD_SIZE as SIZE,
  STUDENT_ID_SCAN_ANIMATION,
} from "@/utils";

type StudentIdCardProps = {
  /** which side to photograph next: the front has the photo and lines, the back the validity stickers */
  side: "front" | "back";
};

// a drawn student ID with a scanner line running over it, shown before the camera opens so the student
// knows what to photograph; plain shapes, no real document's layout
export const StudentIdCard = ({ side }: StudentIdCardProps) => {
  const { t } = useTranslation();
  return (
    <View
      style={styles.card}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {side === "front" ? (
        <>
          <View style={styles.top}>
            <View style={styles.logo} />
            <UIText weight="bold" style={styles.label}>
              {t("verify.cardLabel")}
            </UIText>
          </View>
          <View style={styles.middle}>
            <View style={styles.photo}>
              <View style={styles.head} />
              <View style={styles.body} />
            </View>
            <View style={styles.lines}>
              <View style={[styles.line, styles.w85]} />
              <View style={[styles.line, styles.w60]} />
              <View style={[styles.line, styles.faint, styles.w45]} />
              <View style={[styles.line, styles.faint, styles.w55]} />
            </View>
          </View>
          <View style={styles.chip} />
        </>
      ) : (
        <>
          <View style={styles.stripe} />
          <View style={[styles.line, styles.backLine, styles.w70]} />
          <View style={[styles.line, styles.backLine, styles.w50]} />
          <View style={styles.stickers}>
            <View style={styles.sticker} />
            <View style={styles.sticker} />
            <View style={styles.sticker} />
          </View>
        </>
      )}
      <Animated.View style={[styles.scan, STUDENT_ID_SCAN_ANIMATION]} />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  card: {
    width: theme.vs(SIZE.width),
    height: theme.vs(SIZE.height),
    alignSelf: "center",
    overflow: "hidden",
    borderRadius: theme.vs(16),
    borderWidth: 1,
    borderColor: theme.colors.lavender25,
    experimental_backgroundImage: `linear-gradient(135deg, ${theme.colors.purpleOnInk}, ${theme.colors.violetDark})`,
    boxShadow: `0 ${theme.vs(12)}px ${theme.vs(30)}px ${theme.colors.black45}`,
    paddingVertical: theme.vs(14),
    paddingHorizontal: theme.vs(16),
    gap: theme.vs(9),
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.vs(8),
  },
  logo: {
    width: theme.vs(16),
    height: theme.vs(16),
    borderRadius: theme.vs(8),
    backgroundColor: theme.colors.lavender,
  },
  label: {
    fontSize: theme.vs(9),
    letterSpacing: 1.2,
    color: theme.colors.lavender,
  },
  middle: {
    flexDirection: "row",
    gap: theme.vs(12),
    marginTop: theme.vs(5),
  },
  photo: {
    width: theme.vs(58),
    height: theme.vs(72),
    borderRadius: theme.vs(8),
    backgroundColor: theme.colors.ink50,
    alignItems: "center",
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  head: {
    width: theme.vs(21),
    height: theme.vs(21),
    borderRadius: theme.vs(11),
    marginBottom: theme.vs(5),
    backgroundColor: theme.colors.lavender55,
  },
  body: {
    width: theme.vs(39),
    height: theme.vs(19),
    borderTopLeftRadius: theme.vs(20),
    borderTopRightRadius: theme.vs(20),
    backgroundColor: theme.colors.lavender55,
  },
  lines: {
    flex: 1,
    gap: theme.vs(9),
    paddingTop: theme.vs(4),
  },
  line: {
    height: theme.vs(7),
    borderRadius: theme.vs(4),
    backgroundColor: theme.colors.white55,
  },
  faint: {
    backgroundColor: theme.colors.white25,
  },
  backLine: {
    backgroundColor: theme.colors.white35,
  },
  w45: { width: "45%" },
  w50: { width: "50%" },
  w55: { width: "55%" },
  w60: { width: "60%" },
  w70: { width: "70%" },
  w85: { width: "85%" },
  chip: {
    position: "absolute",
    right: theme.vs(16),
    bottom: theme.vs(14),
    width: theme.vs(30),
    height: theme.vs(22),
    borderRadius: theme.vs(5),
    experimental_backgroundImage: `linear-gradient(135deg, ${theme.colors.amber}, ${theme.colors.amberDeep})`,
  },
  stripe: {
    height: theme.vs(26),
    marginHorizontal: -theme.vs(16),
    marginBottom: theme.vs(5),
    backgroundColor: theme.colors.ink70,
  },
  stickers: {
    position: "absolute",
    right: theme.vs(16),
    bottom: theme.vs(14),
    flexDirection: "row",
    gap: theme.vs(4),
  },
  sticker: {
    width: theme.vs(20),
    height: theme.vs(24),
    borderRadius: theme.vs(4),
    experimental_backgroundImage: `linear-gradient(135deg, ${theme.colors.purple}, ${theme.colors.green}, ${theme.colors.amber})`,
  },
  // the scanner: a lavender line with a purple glow, running from the top edge to the bottom and back
  scan: {
    position: "absolute",
    left: 0,
    right: 0,
    height: theme.vs(3),
    backgroundColor: theme.colors.lavender,
    boxShadow: `0 0 ${theme.vs(14)}px ${theme.vs(4)}px ${theme.colors.purple80}`,
  },
}));
