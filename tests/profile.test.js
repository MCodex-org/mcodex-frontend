import assert from "node:assert/strict";
import test from "node:test";
import { profileChanges, profileErrors, profileFields } from "../src/lib/profile.js";

const profile = { username: "tester", display_name: "Tester", about: null, avatar_url: "current.webp" };
const draft = profileFields(profile);

test("unchanged and reverted edits produce an empty profile update", () => {
  assert.equal(draft.about, "");
  assert.deepEqual(profileChanges(profile, draft), {});
  assert.deepEqual(profileChanges(profile, { ...draft, username: "new_name" }), { username: "new_name" });
  assert.deepEqual(profileChanges(profile, { ...draft, about: "" }), {});
});

test("clearing a bio and removing an avatar are explicit, reversible changes", () => {
  const saved = { ...profile, about: "Old bio" };
  assert.deepEqual(profileChanges(saved, draft, { remove: true }), { about: "", remove_avatar: "true" });
  assert.deepEqual(profileChanges(saved, profileFields(saved), null), {});
  assert.deepEqual(profileChanges({ ...profile, avatar_url: null }, draft, { remove: true }), {});
});

test("an avatar update includes the file and excludes its local preview URL", () => {
  const file = new Blob(["avatar"], { type: "image/png" });
  assert.deepEqual(profileChanges(profile, draft, { file, url: "blob:preview" }), { avatar: file });
});

test("profile validation identifies each invalid field and accepts valid handles", () => {
  assert.deepEqual(profileErrors({ username: "user_2-3", display_name: "测试者" }), {});
  for (const username of ["ab", "name with spaces", "invalid@", "x".repeat(31)]) {
    assert.ok(profileErrors({ ...draft, username }).username);
  }
  for (const display_name of ["  ", "x ", "x".repeat(31)]) {
    assert.ok(profileErrors({ ...draft, display_name }).display_name);
  }
});
