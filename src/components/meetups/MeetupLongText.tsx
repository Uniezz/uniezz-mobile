import { type ComponentProps, useState } from "react";
import { UIText } from "@/ui";
import { MEETUP_TEXT_LINES } from "@/utils";

// what a student wrote, cut to a few lines so the card stays low; a tap shows it whole
export const MeetupLongText = (props: ComponentProps<typeof UIText>) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const handlePress = () => setIsExpanded((expanded) => !expanded);

  return (
    <UIText
      numberOfLines={isExpanded ? undefined : MEETUP_TEXT_LINES}
      suppressHighlighting
      onPress={handlePress}
      {...props}
    />
  );
};
