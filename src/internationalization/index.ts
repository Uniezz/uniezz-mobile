// Hermes has no Intl.PluralRules (nor the Intl.Locale it needs), so i18next would pick the _other form
// everywhere: "5 komentarze" for "5 komentarzy". The polyfills install only where they are missing
import "@formatjs/intl-locale/polyfill.js";
import "@formatjs/intl-pluralrules/polyfill.js";
import "@formatjs/intl-pluralrules/locale-data/be.js";
import "@formatjs/intl-pluralrules/locale-data/de.js";
import "@formatjs/intl-pluralrules/locale-data/en.js";
import "@formatjs/intl-pluralrules/locale-data/es.js";
import "@formatjs/intl-pluralrules/locale-data/pl.js";
import "@formatjs/intl-pluralrules/locale-data/ru.js";
import "@formatjs/intl-pluralrules/locale-data/uk.js";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import * as Localization from "expo-localization";
import {
  LANGUAGES,
  useLanguageStore,
  type Language,
} from "@/store/languageStore";

const resources = {
  en: { translation: require("./translations/en.json") },
  be: { translation: require("./translations/be.json") },
  de: { translation: require("./translations/de.json") },
  es: { translation: require("./translations/es.json") },
  pl: { translation: require("./translations/pl.json") },
  ru: { translation: require("./translations/ru.json") },
  uk: { translation: require("./translations/uk.json") },
};

function isLanguage(language: unknown): language is Language {
  return (
    typeof language === "string" &&
    (LANGUAGES as readonly string[]).includes(language)
  );
}

const storedLanguage = useLanguageStore.getState().language;
const deviceLanguage = Localization.getLocales()[0]?.languageCode;
const initialLanguage = isLanguage(storedLanguage)
  ? storedLanguage
  : isLanguage(deviceLanguage)
    ? deviceLanguage
    : "en";

// eslint-disable-next-line import/no-named-as-default-member
i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage,
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
});

useLanguageStore.subscribe((state) => {
  if (isLanguage(state.language) && i18n.language !== state.language) {
    // eslint-disable-next-line import/no-named-as-default-member
    i18n.changeLanguage(state.language);
  }
});

if (storedLanguage && !isLanguage(storedLanguage)) {
  useLanguageStore.getState().setLanguage(initialLanguage);
}

export default i18n;
