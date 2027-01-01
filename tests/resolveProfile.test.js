import test from "node:test";
import assert from "node:assert/strict";
import { resolveProfile } from "../src/lib/resolveProfile.js";

const conflict = { response: { data: { code: "PROFILE_LINK_REQUIRED" } } };
const profile = { data: { success: true, data: { id: "original" } } };

test("a matched login connects without client identity data and reloads the original profile", async () => {
  const calls = [];
  const http = {
    async get(url) {
      calls.push(url);
      if (calls.length === 1) throw conflict;
      return profile;
    },
    async post(url, body) { calls.push(url); assert.deepEqual(body, {}); },
  };
  assert.equal(await resolveProfile(http, "", null), profile);
  assert.deepEqual(calls, ["/api/profiles/me", "/api/profiles/link/auto", "/api/profiles/me"]);
});

test("a protected match still asks for confirmation and never loops", async () => {
  let attempts = 0;
  const http = {
    async get() { throw conflict; },
    async post() { attempts++; throw conflict; },
  };
  await assert.rejects(resolveProfile(http, "", null), e => e === conflict);
  await assert.rejects(resolveProfile(http, "", { method: "google" }), e => e === conflict);
  assert.equal(attempts, 1);
});

test("existing profiles, new signups and unrelated errors never initiate a link", async () => {
  assert.equal(await resolveProfile({ get: async () => profile }, "", null), profile);
  for (const error of [new Error("offline"), { response: { data: { code: "PROFILE_NOT_FOUND" } } }]) {
    await assert.rejects(resolveProfile({ get: async () => { throw error; } }, "", null), e => e === error);
  }
});
