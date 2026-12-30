import assert from "node:assert/strict";
import test from "node:test";
import { languages, resources } from "../src/i18n/resources.js";
import { policies } from "../src/i18n/policies.js";

const placeholders = text => (text.match(/{{[^}]+}}/g) ?? []).sort();

test("language menu lists all six languages in display order", () => {
  assert.deepEqual(Object.keys(languages), ["en", "zh", "ru", "es", "tr", "lt"]);
});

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

  test(`${lang} includes every policy section and paragraph`, () => {
    for (const [key, english] of Object.entries(policies.en)) {
      const { intro, sections } = policies[lang][key];
      assert.ok(intro.trim(), key);
      assert.equal(sections.length, english.sections.length, key);
      for (const [index, section] of sections.entries()) {
        assert.equal(section.length, english.sections[index].length, section[0]);
        assert.ok(section.every(text => text.trim()), section[0]);
      }
    }
  });
}
