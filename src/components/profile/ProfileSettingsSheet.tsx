import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { type ReactNode, type Ref, useState } from "react";
import { useTranslation } from "react-i18next";
import Animated, { FadeIn } from "react-native-reanimated";
import type {
  Profile,
  ProfileSettingsAction,
  ProfileSettingsPage,
  ProgrammeSelection,
} from "@/@types";
import { UIFormSheet } from "@/ui";
import { AccountPage } from "./AccountPage";
import { LanguagePage } from "./LanguagePage";
import { LinkAccountsPage } from "./LinkAccountsPage";
import { NotificationSettingsPage } from "./NotificationSettingsPage";
import { PersonalDetailsPage } from "./PersonalDetailsPage";
import { PrivacyPage } from "./PrivacyPage";
import { ProgrammeForm } from "./ProgrammeForm";
import { ProgrammeList } from "./ProgrammeList";
import { SettingsRootPage } from "./SettingsRootPage";

type ProfileSettingsSheetProps = {
  ref: Ref<BottomSheetModal>;
  profile: Profile;
  /** the route's own actions (banner, photo, logout…), which close the sheet and run; red ones go last */
  actions: ProfileSettingsAction[];
  onActionPress: (id: string) => void;
};

// the profile's settings in one sheet whose pages open in place, each with a back chevron to the list; the
// sheet sizes to each page
export const ProfileSettingsSheet = ({
  ref,
  profile,
  actions,
  onActionPress,
}: ProfileSettingsSheetProps) => {
  const { t } = useTranslation();
  const [page, setPage] = useState<ProfileSettingsPage>("root");
  // the programmes page: the list, or one programme's form
  const [programme, setProgramme] = useState<ProgrammeSelection>(null);
  // a form page with unsaved edits: going back or closing asks first
  const [isDirty, setIsDirty] = useState(false);

  const openPage = (next: ProfileSettingsPage) => {
    setIsDirty(false);
    setProgramme(null);
    setPage(next);
  };
  const handleRootPress = () => openPage("root");
  const handleProgrammeListPress = () => {
    setIsDirty(false);
    setProgramme(null);
  };
  const handleBackPress =
    page === "root"
      ? undefined
      : page === "programmes" && programme !== null
        ? handleProgrammeListPress
        : handleRootPress;

  const titles: Record<ProfileSettingsPage, string> = {
    root: t("sidebar.settings"),
    language: t("language.title"),
    details: t("app.personalDetails"),
    programmes: t("app.studyProgrammes"),
    privacy: t("app.profileVisibility"),
    notifications: t("topbar.notifications"),
    link: t("auth.linkAccounts"),
    account: t("app.account"),
  };
  const pages: Record<ProfileSettingsPage, ReactNode> = {
    root: (
      <SettingsRootPage
        profile={profile}
        actions={actions}
        onActionPress={onActionPress}
        onPagePress={openPage}
      />
    ),
    language: <LanguagePage onDone={handleRootPress} />,
    details: (
      <PersonalDetailsPage
        profile={profile}
        onSaved={handleRootPress}
        onDirtyChange={setIsDirty}
      />
    ),
    programmes:
      programme === null ? (
        <ProgrammeList
          programmes={profile.programmes ?? []}
          universityId={profile.universityId}
          onSelect={setProgramme}
        />
      ) : (
        <ProgrammeForm
          programmes={profile.programmes ?? []}
          selection={programme}
          universityId={profile.universityId}
          onDone={handleProgrammeListPress}
          onDirtyChange={setIsDirty}
        />
      ),
    privacy: (
      <PrivacyPage privacy={profile.privacy} onSaved={handleRootPress} />
    ),
    notifications: <NotificationSettingsPage />,
    link: <LinkAccountsPage />,
    account: (
      <AccountPage
        actions={actions.filter(({ isDestructive }) => isDestructive)}
        onActionPress={onActionPress}
      />
    ),
  };

  return (
    <UIFormSheet
      ref={ref}
      title={titles[page]}
      onBackPress={handleBackPress}
      backLabel={t("app.back")}
      // a closed sheet opens on the list next time
      onDismiss={handleRootPress}
      isDirty={isDirty}
      // its pages change the sheet's height, which made the dim flash
      isDimmed={false}
    >
      {/* the new page fades in while the sheet springs to its height */}
      <Animated.View key={`${page}:${programme}`} entering={FadeIn}>
        {pages[page]}
      </Animated.View>
    </UIFormSheet>
  );
};
