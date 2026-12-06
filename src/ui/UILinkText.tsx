import type { ComponentProps } from "react";
import { splitChatText } from "@/utils";
import { UILink } from "./UILink";
import { UIText } from "./UIText";

type UILinkTextProps = Omit<ComponentProps<typeof UIText>, "children"> & {
  children: string;
  /** white on the student's own purple chat bubble; purple elsewhere */
  linkTone?: ComponentProps<typeof UILink>["tone"];
};

// text someone wrote, such as a post or a bio, with its http(s) links tappable
export const UILinkText = ({
  children,
  linkTone,
  ...props
}: UILinkTextProps) => (
  <UIText {...props}>
    {splitChatText(children).map((part, index) =>
      part.kind === "link" ? (
        <UILink key={index} link={part.value} tone={linkTone} />
      ) : (
        part.value
      ),
    )}
  </UIText>
);
