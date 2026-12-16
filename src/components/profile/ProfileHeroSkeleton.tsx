import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UIGlass, UISkeleton, UISkeletonText } from "@/ui";

type ProfileHeroSkeletonProps = {
  /** another student's profile: a Follow button beside the counts */
  hasFollowButton?: boolean;
};

// a placeholder profile in the loaded profile's shape, so little moves when it arrives: the card with the
// avatar, name and one detail line over the university, then the counts, bio, interests and one study
// programme
export const ProfileHeroSkeleton = ({
  hasFollowButton = false,
}: ProfileHeroSkeletonProps) => (
  <View style={styles.page}>
    <UIGlass radius={24} style={styles.card}>
      <View style={styles.identity}>
        <UISkeleton width={112} height={112} borderRadius={56} />
        <View style={styles.text}>
          <UISkeleton width="60%" height={34} borderRadius={10} />
          <UISkeleton width="30%" height={14} borderRadius={6} />
        </View>
      </View>
      <View style={styles.university}>
        <UISkeleton width={28} height={28} borderRadius={8} />
        <View style={styles.universityText}>
          <UISkeleton width="25%" height={11} borderRadius={5} />
          <UISkeleton width="80%" height={15} borderRadius={6} />
        </View>
      </View>
    </UIGlass>
    <View style={styles.details}>
      <View style={styles.follows}>
        <View style={styles.counts}>
          <UISkeleton width={90} height={16} borderRadius={6} />
          <UISkeleton width={90} height={16} borderRadius={6} />
        </View>
        {hasFollowButton ? (
          <UISkeleton width={42} height={31} borderRadius={999} />
        ) : null}
      </View>
      <UISkeletonText lines={2} />
      <View style={styles.chips}>
        <UISkeleton width={72} height={30} borderRadius={999} />
        <UISkeleton width={88} height={30} borderRadius={999} />
        <UISkeleton width={64} height={30} borderRadius={999} />
      </View>
    </View>
    <View style={styles.section}>
      <UISkeleton
        width="40%"
        height={18}
        borderRadius={6}
        style={styles.heading}
      />
      <UISkeleton width="100%" height={120} borderRadius={20} />
    </View>
  </View>
);

// spacing follows ProfileHero and the profile pages
const styles = StyleSheet.create((theme) => ({
  page: {
    gap: theme.vs(20),
  },
  card: {
    padding: theme.s(6),
    gap: theme.vs(8),
    borderColor: theme.colors.white20,
    backgroundColor: theme.colors.white3,
  },
  // the two inner boxes keep ProfileHero's borders, so the card reads the same before and after
  identity: {
    alignItems: "center",
    gap: theme.vs(20),
    paddingVertical: theme.vs(24),
    paddingHorizontal: theme.s(20),
    borderRadius: theme.vs(16),
    borderWidth: 1,
    borderColor: theme.colors.lavender15,
    backgroundColor: theme.colors.lavender5,
  },
  university: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    paddingVertical: theme.vs(16),
    paddingHorizontal: theme.s(12),
    borderRadius: theme.vs(16),
    borderWidth: 1,
    borderColor: theme.colors.lavender15,
    backgroundColor: theme.colors.lavender5,
  },
  universityText: {
    flex: 1,
    gap: theme.vs(6),
  },
  text: {
    width: "100%",
    alignItems: "center",
    gap: theme.vs(8),
  },
  details: {
    gap: theme.vs(20),
    paddingHorizontal: theme.s(12),
  },
  follows: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.s(16),
  },
  counts: {
    flexDirection: "row",
    gap: theme.s(16),
  },
  chips: {
    flexDirection: "row",
    gap: theme.s(8),
  },
  section: {
    gap: theme.vs(12),
  },
  heading: {
    marginHorizontal: theme.s(16),
  },
}));
