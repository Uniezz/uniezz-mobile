import type { ComponentProps } from "react";
import type { StudentStyle } from "@/@types";
import { nameColor } from "@/utils";
import { UIText } from "./UIText";

type UIStudentNameProps = Omit<ComponentProps<typeof UIText>, "children"> & {
  name: string | null | undefined;
  /** the name's colour and badge the student bought */
  look: StudentStyle | null | undefined;
};

// a student's name in the colour they bought, their badge after it. Two texts for the caller's row, so a
// long name ends in an ellipsis and the badge stays whole
export const UIStudentName = ({
  name,
  look,
  style,
  ...props
}: UIStudentNameProps) => (
  <>
    <UIText {...props} style={[style, nameColor(look)]}>
      {name}
    </UIText>
    {look?.badge ? (
      <UIText size={props.size} emoji>
        {look.badge}
      </UIText>
    ) : null}
  </>
);
