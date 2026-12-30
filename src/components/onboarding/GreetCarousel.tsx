import { useTranslation } from "react-i18next";
import { useWindowDimensions } from "react-native";
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import type { Author } from "@/@types";
import { useChatConversations } from "@/hooks";
import { GREET_CARD_WIDTH } from "@/utils";
import { GreetCard } from "./GreetCard";

type GreetCarouselProps = {
  students: Author[];
  hasProfileLinks: boolean;
};

// the students side by side, one in the middle and the edges of the next ones; opens on the middle one, so
// both neighbours show. The tick comes from the chat list, so it stays after going a step back
export const GreetCarousel = ({
  students,
  hasProfileLinks,
}: GreetCarouselProps) => {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const cardWidth = width * GREET_CARD_WIDTH;
  const firstOffset = Math.floor(students.length / 2) * cardWidth;
  const offset = useSharedValue(firstOffset);
  const { data: chats } = useChatConversations("", "direct");
  const writtenIds = chats?.pages.flatMap((item) =>
    (item.items ?? []).map(({ peer }) => peer?.id),
  );

  const handleScroll = useAnimatedScrollHandler((event) => {
    offset.value = event.contentOffset.x;
  });

  return (
    <Animated.ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={cardWidth}
      // one swipe, one student
      disableIntervalMomentum
      contentOffset={{ x: firstOffset, y: 0 }}
      onScroll={handleScroll}
      style={styles.list}
      contentContainerStyle={styles.cards((width - cardWidth) / 2)}
    >
      {students.map((student, index) => (
        <GreetCard
          key={student.id}
          student={student}
          message={t(`onboarding.greet.messages.${index}`)}
          index={index}
          width={cardWidth}
          offset={offset}
          hasProfileLink={hasProfileLinks}
          isWritten={writtenIds?.includes(student.id) ?? false}
        />
      ))}
    </Animated.ScrollView>
  );
};

const styles = StyleSheet.create((theme) => ({
  // edge to edge past the page's side padding
  list: { flexGrow: 1, marginHorizontal: -theme.s(20) },
  // centres the first and the last card too
  cards: (side: number) => ({ paddingHorizontal: side }),
}));
