import assert from "node:assert/strict";
import test from "node:test";
import { authRedirect, returnPath } from "../src/lib/authRedirect.js";

const target = "/forums/new?post=8&title=Rail%20farm#editor";
const user = "test-user";
const profile = { username: "builder" };

test("protected links survive authentication and first-time profile creation", () => {
  const login = authRedirect("protected", null, null, target);
  assert.deepEqual(login, { to: "/login", state: { returnTo: target } });
  assert.equal(authRedirect("guest", null, null, login.state.returnTo), null);
  const setup = authRedirect("guest", user, null, login.state.returnTo);
  assert.deepEqual(setup, { to: "/createprofile", state: { returnTo: target } });
  assert.equal(authRedirect("setup", user, null, setup.state.returnTo), null);
  assert.deepEqual(authRedirect("setup", user, profile, setup.state.returnTo), { to: target });
  assert.equal(authRedirect("protected", user, profile, target), null);
});

test("returning users skip login, registration and completed setup", () => {
  for (const mode of ["guest", "setup"]) {
    assert.deepEqual(authRedirect(mode, user, profile, target), { to: target });
    assert.deepEqual(authRedirect(mode, user, profile), { to: "/dashboard" });
  }
});

test("profile setup requires a session and incomplete users only need setup", () => {
  assert.deepEqual(authRedirect("setup", null, null), { to: "/login", state: { returnTo: "/dashboard" } });
  assert.deepEqual(authRedirect("protected", user, null, target), {
    to: "/createprofile", state: { returnTo: target },
  });
});

test("return paths exclude external URLs, malformed paths and authentication loops", () => {
  for (const value of [
    null, {}, "", "https://example.org", "//example.org", "/\\example.org", "/x/..//example.org",
    "/%2fexample.org", "/%5cexample.org", "/bad%ZZ", "/login?next=/posts", "/REGISTER/",
    "/createprofile#details", "/auth/callback/google", "/%6cogin", "/posts/../login",
  ]) {
    assert.equal(returnPath(value), "/dashboard", String(value));
  }
  assert.equal(returnPath("/posts?q=login#register"), "/posts?q=login#register");
});
