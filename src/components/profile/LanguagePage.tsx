import { useTranslation } from "react-i18next";
import { RowPicker } from "@/components/RowPicker";
import { useUpdateMyProfile } from "@/hooks";
import { LANGUAGE_OPTIONS, useLanguageStore } from "@/store/languageStore";

type LanguagePageProps = {
  /** picked and saved: back to the list */
  onDone: () => void;
};

// the app's language, saved at once: a page of the settings sheet
export const LanguagePage = ({ onDone }: LanguagePageProps) => {
  const { i18n } = useTranslation();
  const setLanguage = useLanguageStore((state) => state.setLanguage);
  const { mutate: updateProfile } = useUpdateMyProfile();
  const languageIndex = LANGUAGE_OPTIONS.findIndex(
    ({ code }) => code === i18n.resolvedLanguage,
  );

  const handleLanguagePress = (index: number) => {
    const code = LANGUAGE_OPTIONS[index]?.code;
    if (!code) return;
    setLanguage(code);
    // saved in the background so push notifications come in this language too
    updateProfile({ language: code });
    onDone();
  };

  return (
    <RowPicker
      appearance="inset"
      items={LANGUAGE_OPTIONS.map(({ flag, label }) => ({
        topText: `${flag} ${label}`,
      }))}
      selectedItem={languageIndex}
      onItemPress={handleLanguagePress}
    />
  );
};
