import { useBottomSheetModal } from "@gorhom/bottom-sheet";
import { View } from "react-native";
import type { ProfileSettingsAction } from "@/@types";
import { SettingsRow } from "./SettingsRow";

type AccountPageProps = {
  /** the route's red actions (remove photo, log out, delete…), which close the sheet and run */
  actions: ProfileSettingsAction[];
  onActionPress: (id: string) => void;
};

// the rare and destructive actions, a page of the settings sheet so the list fits and they sit a tap further away
export const AccountPage = ({ actions, onActionPress }: AccountPageProps) => {
  const { dismiss } = useBottomSheetModal();

  return (
    <View>
      {actions.map(({ id, ...action }) => {
        const handleActionPress = () => {
          dismiss();
          onActionPress(id);
        };
        return <SettingsRow key={id} {...action} onPress={handleActionPress} />;
      })}
    </View>
  );
};
