import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker/index.js";

const html = "<head><!--seo--><title>Default</title><!--/seo--></head>";
function get(path, method = "GET") {
  return worker.fetch(new Request("https://mcodex.org" + path, {
    method, headers: { cookie: "session=PRIVATE", authorization: "Bearer PRIVATE" },
  }), {
    ASSETS: { fetch: async url => {
      assert.equal(url.href, "https://mcodex.org/");
      return new Response(html);
    } },
  });
}

test("direct links get per-route metadata, no-store and the proper status", async () => {
  const forums = await get("/forums?search=PRIVATE");
  assert.equal(forums.status, 200);
  assert.equal(forums.headers.get("cache-control"), "private, no-store");
  assert.match(forums.headers.get("content-security-policy"), /frame-ancestors 'none'/);
  assert.match(await forums.text(), /rel="canonical" href="https:\/\/mcodex.org\/forums"/);
  assert.match(await (await get("/login")).text(), /noindex/);
  assert.equal((await get("/missing")).status, 404);
  assert.equal((await get("/assets/broken.js")).status, 404);
  assert.equal(await (await get("/posts", "HEAD")).text(), "");
  assert.equal((await get("/", "POST")).status, 405);
});

test("public post previews use only the public ID", async t => {
  const calls = t.mock.method(globalThis, "fetch", async () => Response.json({ data: { title: "Sample" } }));
  const response = await get("/posts/build1?token=PRIVATE");
  assert.match(await response.text(), /<title data-seo>Sample · MCodex/);
  const [target, init] = calls.mock.calls[0].arguments;
  assert.equal(target.href, "https://api.mcodex.org/api/seo/posts/build1");
  assert.equal(init.headers, undefined);
  assert.equal(init.redirect, "error");
});

test("sitemap streams XML and forwards only a validated page number", async t => {
  const calls = t.mock.method(globalThis, "fetch", async () =>
    new Response("<urlset/>", { headers: { "Content-Type": "application/xml; charset=utf-8" } }));
  const response = await get("/sitemap.xml?page=2&tracking=PRIVATE");
  assert.equal(await response.text(), "<urlset/>");
  assert.match(response.headers.get("content-type"), /^application\/xml/);
  const [target, init] = calls.mock.calls[0].arguments;
  assert.equal(target.href, "https://api.mcodex.org/sitemap.xml?page=2");
  assert.equal(init.headers, undefined);
  assert.equal(init.redirect, "error");
  for (const query of ["?page=-1", "?page=2&page=4", "?page="]) {
    assert.equal((await get("/sitemap.xml" + query)).status, 404);
  }
  assert.equal(calls.mock.callCount(), 1);
});

test("unexpected upstream HTML never becomes a successful sitemap", async t => {
  t.mock.method(globalThis, "fetch", async () => new Response(html, { headers: { "Content-Type": "text/html" } }));
  assert.equal((await get("/sitemap.xml")).status, 503);
});

test("verification and recovery links load private pages without reflecting tokens", async () => {
  for (const path of ["verify-email", "reset-password"]) {
    const response = await get("/auth/" + path + "?tenantId=public&token=PRIVATE");
    assert.equal(response.status, 200);
    const page = await response.text();
    assert.match(page, /noindex/);
    assert.doesNotMatch(page, /PRIVATE/);
  }
});
