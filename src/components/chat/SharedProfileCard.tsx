import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiSharedProfile } from "@/@types";
import { UniversityCard } from "@/components/profile";
import { UIAvatar, UIStudentName, UIText } from "@/ui";

type SharedProfileCardProps = {
  profile: ApiSharedProfile;
  name: string | null;
};

// a student shared into a chat, as their profile shows them: the avatar, name and programme in the
// identity block, the university under it
export const SharedProfileCard = ({
  profile,
  name,
}: SharedProfileCardProps) => (
  <View style={styles.card}>
    <View style={styles.identity}>
      <UIAvatar
        size="xxl"
        color="borderless"
        imageSrc={profile.avatarUrl}
        frame={profile.style?.frame}
      />
      <View style={styles.text}>
        <View style={styles.name}>
          <UIStudentName
            name={name}
            look={profile.style}
            size="title1"
            weight="semibold"
            numberOfLines={2}
            style={styles.center}
          />
        </View>
        {profile.programme ? (
          <UIText
            size="body"
            weight="medium"
            color="soft"
            numberOfLines={2}
            style={styles.center}
          >
            {profile.programme}
          </UIText>
        ) : null}
      </View>
    </View>
    <UniversityCard universityId={profile.universityId} />
  </View>
);

const styles = StyleSheet.create((theme) => ({
  // the profile card's thin frame around its blocks
  card: {
    padding: theme.s(6),
    paddingBottom: 0,
    gap: theme.vs(6),
  },
  identity: {
    alignItems: "center",
    gap: theme.vs(16),
    paddingVertical: theme.vs(20),
    paddingHorizontal: theme.s(16),
    borderRadius: theme.vs(16),
    borderWidth: 1,
    borderColor: theme.colors.lavender15,
    backgroundColor: theme.colors.lavender5,
  },
  text: {
    alignItems: "center",
    gap: theme.vs(6),
  },
  name: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
  center: {
    flexShrink: 1,
    textAlign: "center",
  },
}));
