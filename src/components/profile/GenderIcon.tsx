import { Icon } from "@/ui";

type GenderIconProps = {
  gender: "male" | "female";
  size?: number;
};

// the Mars or Venus sign beside a gender, in the web's purple or pink, wherever a gender is picked or shown
export const GenderIcon = ({ gender, size = 16 }: GenderIconProps) => (
  <Icon
    name={gender === "male" ? "mars" : "venus"}
    size={size}
    uniProps={(theme) => ({
      color: gender === "male" ? theme.colors.purple : theme.colors.pink,
    })}
  />
);
