import assert from "node:assert/strict";
import test from "node:test";
import { readProfileLink, saveProfileLink, clearProfileLink } from "../src/lib/profileLink.js";

test("the link proof survives an OAuth redirect in this tab and is cleared on cancellation or expiry", ctx => {
  const storage = new Map();
  globalThis.sessionStorage = {
    getItem: key => storage.get(key),
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key),
  };
  ctx.after(() => { delete globalThis.sessionStorage; });
  const proof = { token: "a".repeat(64), method: "github" };
  const first = saveProfileLink(proof);
  assert.deepEqual(readProfileLink(), first);
  clearProfileLink();
  assert.equal(readProfileLink(), null);
  const second = saveProfileLink(proof);
  ctx.mock.method(Date, "now", () => second.expires);
  assert.equal(readProfileLink(), null);
  assert.equal(storage.size, 0);
});
