import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiSharedCourse } from "@/@types";
import {
  StudyDifficulty,
  StudyRating,
  StudyUniversity,
} from "@/components/study";
import { UIText } from "@/ui";

type SharedCourseCardProps = {
  course: ApiSharedCourse;
  title: string | null;
};

// a course shared into a chat: its difficulty and rating across the top, then the name, the university
// and faculty
export const SharedCourseCard = ({ course, title }: SharedCourseCardProps) => (
  <>
    <View style={styles.band}>
      <StudyDifficulty difficulty={course.difficulty} stacked />
      <StudyRating
        rating={course.ratingAverage}
        ratingCount={course.ratingCount}
        // the card does not carry the reader's own rating
        isRatedByMe={false}
      />
    </View>
    <View style={styles.body}>
      <UIText weight="semibold" numberOfLines={2}>
        {title}
      </UIText>
      <StudyUniversity
        universityId={course.universityId}
        detail={course.faculty}
      />
    </View>
  </>
);

const styles = StyleSheet.create((theme) => ({
  band: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: theme.vs(14),
    paddingHorizontal: theme.s(14),
    backgroundColor: theme.colors.ink40,
  },
  // at a text bubble's insets
  body: {
    paddingTop: theme.vs(2),
    paddingHorizontal: theme.s(14),
    gap: theme.vs(6),
  },
}));
