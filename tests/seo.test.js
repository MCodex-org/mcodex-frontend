import assert from "node:assert/strict";
import test from "node:test";
import { headTags, pageMetadata, renderPage } from "../src/lib/seo.js";

const env = { api: "https://api.example.com", cdn: "https://cdn.example.com/" };

test("public pages have distinct canonical URLs and the home redirect points to posts", async () => {
  for (const path of ["/", "/posts", "/forums", "/tools/calculators", "/extra", "/terms", "/privacy", "/cookies"]) {
    const meta = await pageMetadata(path);
    assert.equal(meta.canonical, "https://mcodex.org" + (path === "/" ? "/posts" : path));
    assert.match(headTags(meta), /property="og:url"/);
    assert.doesNotMatch(headTags(meta), /noindex/);
  }
});

test("protected and external detail routes do not request metadata or advertise a canonical URL", async ctx => {
  const fetch = ctx.mock.method(globalThis, "fetch");
  for (const path of ["/login", "/auth/callback/github", "/createpost", "/dashboard", "/staff", "/editpost/abc",
    "/forums/new", "/extra/redenmc/example", "/profilesettings", "/unknown"]) {
    const meta = await pageMetadata(path, env);
    assert.match(headTags(meta), /noindex/);
    assert.equal(meta.canonical, undefined);
    assert.equal(meta.status, path === "/unknown" ? 404 : 200);
  }
  assert.equal(fetch.mock.callCount(), 0);
});

test("public post, farm forum, thread and profile previews are rendered in the original HTML", async ctx => {
  const template = '<head><!--seo--><title>Old</title><!--/seo--><script src="/assets/app.js"></script></head>';
  const fetch = ctx.mock.method(globalThis, "fetch", async () => Response.json({
    data: { title: 'Iron & "Gold" <farm> $&', description: '2 < 3 & 4 > 1', image: "farm #1.webp" },
  }));
  for (const path of ["/posts/farm", "/posts/farm/forum", "/forums/question", "/u/designer"]) {
    const metadata = await pageMetadata(path, env);
    const html = renderPage(template, metadata);
    const [url, opts] = fetch.mock.calls.at(-1).arguments;
    assert.equal(url.href, env.api + "/api/seo" + path.replace(/\/forum$/, ""));
    assert.equal(opts.credentials, "omit");
    assert.equal(metadata.canonical, "https://mcodex.org" + path);
    assert.equal(metadata.image, "https://cdn.example.com/farm%20%231.webp");
    assert.match(html, /Iron &amp; &quot;Gold&quot; &lt;farm&gt; \$&amp;/);
    assert.match(html, /twitter:card" content="summary_large_image"/);
    assert.match(html, /src="\/assets\/app.js"/);
    assert.doesNotMatch(html, /Old|<farm>/);
    assert.equal(html.match(/rel="canonical"/g).length, 1);
  }
});

test("missing public metadata and API failures leave a usable, unindexed page", async ctx => {
  for (const status of [404, 503]) {
    const fetch = ctx.mock.method(globalThis, "fetch", async () => new Response(null, { status }));
    const meta = await pageMetadata("/posts/hidden", env);
    assert.equal(meta.status, 200);
    assert.match(headTags(meta), /noindex/);
    assert.doesNotMatch(headTags(meta), /hidden|canonical/);
    fetch.mock.restore();
  }
});

test("CDN preview URLs preserve folders and encode each segment", async ctx => {
  ctx.mock.method(globalThis, "fetch", async () => Response.json({
    data: { title: "Farm", image: "images/cover #1.webp" },
  }));
  const meta = await pageMetadata("/posts/farm", env);
  assert.equal(meta.image, "https://cdn.example.com/images/cover%20%231.webp");
});
