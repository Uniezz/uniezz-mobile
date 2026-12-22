import { useState } from "react";
import { View } from "react-native";
import { LayoutAnimationConfig, useSharedValue } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import type { CandidateAction, DiscoverCard } from "@/@types";
import { DiscoverDeckCard } from "./DiscoverDeckCard";

type DiscoverDeckProps = {
  /** the deck's first cards: the top one, then the one under it */
  cards: DiscoverCard[];
  canSwipe: boolean;
  /** false once the daily likes are used up: a like springs back, a pass still goes */
  canLike: boolean;
  /** false once the daily superlikes, or the likes they also take, are used up */
  canSuperLike: boolean;
  /** what a superlike costs; without it there is no button */
  superLikePrice?: number;
  onBlocked: (action: CandidateAction) => void;
  onSwipe: (action: CandidateAction) => void;
  onReportPress: () => void;
};

// the top card over the next one, each keyed by its student: when the top one goes, the next one is
// the same mounted card, so its photos are already there and it only uncovers
export function DiscoverDeck({
  cards,
  onSwipe,
  ...cardProps
}: DiscoverDeckProps) {
  // the last throw: if its card shows up again, the API refused it, and it flies back from that side
  const [lastThrow, setLastThrow] = useState<{
    id: string;
    action: CandidateAction;
  }>();
  const uncoveredId = useSharedValue("");
  const handleSwipe = (action: CandidateAction, id: string) => {
    setLastThrow({ id, action });
    onSwipe(action);
  };
  return (
    <View style={styles.deck}>
      {/* the cards shown as the tab opens are there at once; only a card coming up after a swipe fades in */}
      <LayoutAnimationConfig skipEntering>
        {cards
          .slice(0, 2)
          .reverse()
          .map((card, index, shown) => (
            <DiscoverDeckCard
              key={card.candidateId}
              card={card}
              isTop={index === shown.length - 1}
              nextId={cards[1]?.candidateId}
              uncoveredId={uncoveredId}
              returnFrom={
                lastThrow?.id === card.candidateId
                  ? lastThrow.action
                  : undefined
              }
              onSwipe={handleSwipe}
              {...cardProps}
            />
          ))}
      </LayoutAnimationConfig>
    </View>
  );
}

const styles = StyleSheet.create({
  deck: { flex: 1 },
});
