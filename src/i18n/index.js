import { site } from "./site";
import { extra } from "./extra";
import { thread } from "./thread";
import { forum } from "./forum";
import { compose } from "./compose";
import { browser } from "./browser";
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
      en: { translation: { ...en, browser: browser.en, compose: compose.en, forum: forum.en, thread: thread.en, extra: extra.en, site: site.en } },
      zh: { translation: { ...zh, browser: browser.zh, compose: compose.zh, forum: forum.zh, thread: thread.zh, extra: extra.zh, site: site.zh } },
      tr: { translation: { ...tr, browser: browser.tr, compose: compose.tr, forum: forum.tr, thread: thread.tr, extra: extra.tr, site: site.tr } },
      lt: { translation: { ...lt, browser: browser.lt, compose: compose.lt, forum: forum.lt, thread: thread.lt, extra: extra.lt, site: site.lt } }
    },
    fallbackLng: "en",
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;