import assert from "node:assert/strict";
import test from "node:test";
import { editDraft, editErrors, editFormData, postChanges, preferredLanguage } from "../src/lib/editPost.js";
import { uploadError } from "../src/lib/createPost.js";

const translation = {
  title: "Farm", credits: null, output: "1/h", description_html: "<p>Build</p>",
  description_json: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Build" }] }] },
};
const post = {
  revision: "before", image_urls: ["123-cover.png", "456-side.png"], schem_urls: ["123-farm.litematic"],
  tags: [1, 2], subs: [3], versions: [1], designers: ["@builder", "Friend"], video_urls: ["https://youtu.be/abcdefghijk"],
  allow_changes: true, allow_translations: true, allow_addons: true, has_tutorial: true,
  translations: [{ ...translation, lang: "en" }, { ...translation, title: "Çiftlik", lang: "tr" }],
};
const original = editDraft(post);
const { shared, translations } = original;

test("editor prefers a linked translation then locale, English or any available translation", () => {
  assert.equal(preferredLanguage(translations, "tr", "en"), "tr");
  assert.equal(preferredLanguage(translations, "zh", "tr"), "tr");
  assert.equal(preferredLanguage(translations, null, "lt"), "en");
  assert.equal(preferredLanguage({ tr: translations.tr }, null, "zh"), "tr");
  assert.equal(preferredLanguage({}, null, "tr"), undefined);
  assert.equal(shared.images[0].name, "cover.png");
  assert.equal(shared.designers, "@builder, Friend");
});

test("unchanged fields are omitted and empty selections can be saved explicitly", () => {
  assert.deepEqual(postChanges(original, { ...shared, tags: [2, 1] }, translations), {});
  const next = { ...shared, subs: [], tags: [], versions: [], video_urls: [""], designers: "", allow_changes: false };
  const cleared = postChanges(original, next, translations);
  assert.deepEqual(cleared, {
    subs: [], tags: [], versions: [], video_urls: [], designers: "", allow_changes: false,
  });
  assert.deepEqual(editErrors(cleared, next), { languages: {}, errors: {} });
  const missing = editDraft({ ...post, translations: [] });
  const changes = postChanges(missing, { ...missing.shared, allow_changes: false }, {});
  assert.deepEqual(changes, { allow_changes: false });
  assert.deepEqual(editErrors(changes, missing.shared), { languages: {}, errors: {} });
});

test("only edited languages are sent and errors are associated with their own language", () => {
  const changed = { ...translations, tr: { ...translations.tr, title: " " } };
  const changes = postChanges(original, shared, changed);
  assert.deepEqual(changes.translations.map(tr => tr.lang), ["tr"]);
  assert.deepEqual(editErrors(changes, shared).languages, { tr: { title: "create_post.title_required" } });
  changed.en = { ...translations.en, credits: "Builder" };
  assert.deepEqual(postChanges(original, shared, changed).translations.map(tr => tr.lang), ["en", "tr"]);
});

test("new attachments can precede retained files without uploading stored objects", () => {
  const cover = new File(["content"], "new.png", { type: "image/png" });
  const next = { ...shared, images: [cover, shared.images[0]] };
  assert.equal(uploadError("images", next.images), undefined);
  const changes = postChanges(original, next, translations);
  const data = editFormData(original.revision, changes, next);
  assert.deepEqual(JSON.parse(data.get("changes")), { revision: "before", images: [null, "123-cover.png"] });
  assert.deepEqual(data.getAll("images").map(file => file.name), ["new.png"]);
  assert.equal(data.has("schems"), false);
  assert.ok(editErrors({ schems: [] }, { ...shared, schems: [] }).errors.downloads);
});

test("the editor displays original names but submits keys for reordered media", () => {
  const key = "images/cover.webp";
  const draft = editDraft({ ...post, image_urls: [key, "123-old.png"], file_names: { [key]: "小屋.png" } });
  assert.deepEqual(draft.shared.images.map(file => file.name), ["小屋.png", "old.png"]);
  const next = { ...draft.shared, images: draft.shared.images.toReversed() };
  assert.deepEqual(postChanges(draft, next, draft.translations), { images: ["123-old.png", key] });
});
