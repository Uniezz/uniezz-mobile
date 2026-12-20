import * as Haptics from "expo-haptics";
import { useFeatureFlag } from "posthog-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { toast } from "sonner-native";
import type {
  Profile,
  ProfileSettingsAction,
  ProfileSettingsPage,
} from "@/@types";
import { useUpdateMyProfile } from "@/hooks";
import { useHapticsStore } from "@/store/hapticsStore";
import { LANGUAGE_OPTIONS } from "@/store/languageStore";
import {
  PROFILE_SETTINGS_SECTIONS,
  isAppleSignInAvailable,
  isGoogleSignInConfigured,
} from "@/utils";
import { SettingsRow } from "./SettingsRow";

type SettingsRootPageProps = {
  profile: Profile;
  /** the route's own actions (banner…), which close the sheet and run; the red ones live on the account page */
  actions: ProfileSettingsAction[];
  onActionPress: (id: string) => void;
  onPagePress: (page: ProfileSettingsPage) => void;
};

// the settings list: the language, translation and haptics, the sections that open in place, the route's actions, then the
// account page with the red ones
export const SettingsRootPage = ({
  profile,
  actions,
  onActionPress,
  onPagePress,
}: SettingsRootPageProps) => {
  const { t, i18n } = useTranslation();
  const { enabled: hapticEnabled, toggleEnabled: toggleHaptics } =
    useHapticsStore();
  // a verified student can also log in with Google or Apple once linked here
  const canLinkAccounts =
    useFeatureFlag("social_login") === true &&
    profile.verified &&
    (isAppleSignInAvailable || isGoogleSignInConfigured);
  const {
    mutate: updateProfile,
    isPending: isTranslationSaving,
    variables,
  } = useUpdateMyProfile();
  // the switch moves at once: while the change is on its way it shows the value sent
  const translateContent =
    isTranslationSaving && variables.translateContent !== undefined
      ? variables.translateContent
      : profile.translateContent;
  const language = LANGUAGE_OPTIONS.find(
    ({ code }) => code === i18n.resolvedLanguage,
  );

  const handleLanguagePress = () => onPagePress("language");
  const handleLinkPress = () => onPagePress("link");
  const handleAccountPress = () => onPagePress("account");
  const handleTranslationChange = () =>
    updateProfile(
      { translateContent: !translateContent },
      { onError: () => toast.error(t("apiState.profileSaveError")) },
    );
  const handleHapticsChange = () => {
    toggleHaptics();
    if (useHapticsStore.getState().enabled) void Haptics.selectionAsync();
  };
  // the sheet stays open under the picker an action opens (the banner), like the rows that open a page
  const renderAction = ({ id, ...action }: ProfileSettingsAction) => {
    const handleActionPress = () => onActionPress(id);
    return <SettingsRow key={id} {...action} onPress={handleActionPress} />;
  };

  return (
    <View>
      <SettingsRow
        icon="globe"
        label={t("language.title")}
        detail={language ? `${language.flag} ${language.label}` : undefined}
        onPress={handleLanguagePress}
      />
      {/* an API without the setting yet leaves it out of the profile */}
      {"translateContent" in profile ? (
        <SettingsRow
          icon="message-square"
          label={t("app.translateContent")}
          switchValue={translateContent}
          onPress={handleTranslationChange}
        />
      ) : null}
      <SettingsRow
        icon="sparkles"
        label={t("app.haptics")}
        switchValue={hapticEnabled}
        onPress={handleHapticsChange}
      />
      {PROFILE_SETTINGS_SECTIONS.map(([id, label, icon]) => {
        const handleSectionPress = () => onPagePress(id);
        return (
          <SettingsRow
            key={id}
            icon={icon}
            label={t(label)}
            onPress={handleSectionPress}
          />
        );
      })}
      {canLinkAccounts ? (
        <SettingsRow
          icon="user-plus"
          label={t("auth.linkAccounts")}
          onPress={handleLinkPress}
        />
      ) : null}
      {actions.filter(({ isDestructive }) => !isDestructive).map(renderAction)}
      {actions.some(({ isDestructive }) => isDestructive) ? (
        <SettingsRow
          icon="settings"
          label={t("app.account")}
          onPress={handleAccountPress}
        />
      ) : null}
    </View>
  );
};
