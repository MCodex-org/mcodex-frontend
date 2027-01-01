import { emailAuth } from "./emailAuth.js";
import { auth } from "./auth.js";
import { browser, home } from "./browser.js";
import { calc } from "./calculators.js";
import { compose, createPost, editPost } from "./compose.js";
import { dashboard } from "./dashboard.js";
import { extra } from "./extra.js";
import { filter } from "./filter.js";
import { forum } from "./forum.js";
import { gen } from "./general.js";
import { post } from "./post.js";
import { createProfile, profile } from "./profile.js";
import { footer, site } from "./site.js";
import { staff } from "./staff.js";
import { thread } from "./thread.js";

export const languages = {
  en: "English",
  zh: "简体中文",
  ru: "Русский",
  es: "Español",
  tr: "Türkçe",
  lt: "Lietuvių",
};

const sections = {
  auth, emailAuth, browser, calc, compose, dashboard, extra, filter, footer, forum, gen, home, post, profile, site, staff, thread,
  create_post: createPost,
  create_profile: createProfile,
  edit_post: editPost,
};

export const resources = Object.fromEntries(Object.keys(languages).map(lang => {
  const translation = Object.fromEntries(
    Object.entries(sections).map(([key, labels]) => [key, labels[lang]])
  );
  return [lang, { translation }];
}));
