import { type ReactNode, useState } from "react";
import { UIHueSlider } from "@/ui";

type HuePickerProps = {
  hue: number;
  /** the picked colour, once the finger lifts */
  onChange: (hue: number) => void;
  accessibilityLabel: string;
  renderPreview: (hue: number) => ReactNode;
};

// HueSheet's slider and preview. The colour under the finger stays in here: a state change outside the sheet
// goes through its portal, which updates in an effect, and a drag then trips React's update depth warning
export const HuePicker = ({
  hue,
  onChange,
  accessibilityLabel,
  renderPreview,
}: HuePickerProps) => {
  const [shown, setShown] = useState(hue);
  const [isSliding, setIsSliding] = useState(false);

  const handleSlidingStart = () => setIsSliding(true);
  const handleChange = (value: number) => {
    setShown(value);
    // a screen reader's step moves the slider without a slide, so no onSlidingComplete follows it
    if (!isSliding) onChange(value);
  };
  const handleSlidingComplete = (value: number) => {
    setIsSliding(false);
    setShown(value);
    onChange(value);
  };

  return (
    <>
      {renderPreview(shown)}
      <UIHueSlider
        hue={shown}
        onChange={handleChange}
        onSlidingStart={handleSlidingStart}
        onSlidingComplete={handleSlidingComplete}
        accessibilityLabel={accessibilityLabel}
      />
    </>
  );
};
