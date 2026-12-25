import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import en from "./locales/en.json";
import zh from "./locales/zh.json";
import tr from "./locales/tr.json";
import lt from "./locales/lt.json";

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    supportedLngs: ["en", "zh", "tr", "lt"],
    resources: {
      en: { translation: en },
      zh: { translation: zh },
      tr: { translation: tr },
      lt: { translation: lt }
    },
    fallbackLng: "en",
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;