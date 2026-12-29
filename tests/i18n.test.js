import assert from "node:assert/strict";
import test from "node:test";
import { languages, resources } from "../src/i18n/resources.js";
import { policies } from "../src/i18n/policies.js";

const placeholders = text => (text.match(/{{[^}]+}}/g) ?? []).sort();

for (const lang of Object.keys(languages)) {
  test(`${lang} provides every interface label with matching placeholders`, () => {
    const translations = resources[lang].translation;
    for (const [section, labels] of Object.entries(resources.en.translation)) {
      const current = translations[section];
      assert.deepEqual(Object.keys(current).sort(), Object.keys(labels).sort(), section);
      for (const [key, text] of Object.entries(labels)) {
        const path = `${section}.${key}`;
        assert.ok(current[key].trim(), path);
        assert.deepEqual(placeholders(current[key]), placeholders(text), path);
      }
    }
  });

  test(`${lang} includes each policy page`, () => {
    for (const key of Object.keys(policies.en)) {
      assert.ok(policies[lang][key].intro.trim(), key);
      assert.ok(policies[lang][key].sections.length, key);
    }
  });
}
