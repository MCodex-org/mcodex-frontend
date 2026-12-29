import assert from "node:assert/strict";
import test from "node:test";
import { extraDetails, extraFilters, extraParams, extraPost, extraVersions, httpsUrl } from "../src/lib/extra.js";
import { extraMarkdown } from "../src/lib/extraMarkdown.js";

test("detail responses without a vendor retain the source, credits and usable media", () => {
  const image = "https://cdn.minemev.com/example.png";
  const post = extraDetails({
    post_name: "Sorter", User: "A B", creators: "Design Team", userProfilePictureUrl: image,
    images: ["http://example.org/", image, image], yt_link: "https://youtu.be/abcdefghijk",
    description_md: "   ", description: "Fallback text", versions: null, tags: null,
  }, "minemev", "sorter", "en");
  assert.equal(post.profileUrl, "https://minemev.com/u/A%20B");
  assert.equal(post.owner.picture, image);
  assert.equal(post.creators, "Design Team");
  assert.equal(post.description, "Fallback text");
  assert.deepEqual(post.images, [image]);
  assert.deepEqual(post.videos, ["https://youtu.be/abcdefghijk"]);
  assert.deepEqual(post.versionLabels, []);
  assert.equal(extraDetails({}, "minemev", "sorter", "en"), null);
  assert.equal(extraDetails({ post_name: "Sorter" }, "unknown", "sorter", "en"), null);
});

test("generated detail posts retain their alias and fall back to the thumbnail", () => {
  const data = {
    post_name: "Breaker", vendor: "LitematicaGen", thumbnail_url: "https://example.org/preview.jpg",
    versions: ["1.21.x", "1.20.x", "1.19.x", "1.16.x"], images: [], description_md: "**Build**",
  };
  const post = extraDetails(data, "redenmc", "v2", "en");
  assert.equal(post.redirect, "https://redenmc.com/litematica/v2");
  assert.equal(post.source.id, "redenmc");
  assert.deepEqual(post.images, [data.thumbnail_url]);
  assert.deepEqual(post.versionLabels, ["1.19.x – 1.21.x", "1.16.x"]);
  assert.equal(post.description, data.description_md);
});

test("catalog Markdown formats tables and links while escaping raw HTML and unsafe URLs", () => {
  const html = extraMarkdown([
    "## Overview", "**Stone** [Guide](https://example.org/guide)", "",
    "|Type|Count|", "|---|---|", "|Stone|100|", "",
    "<script>alert(1)</script>", "[bad](javascript:alert(1)) ![image](http://example.org/a.png)",
  ].join("\n"));
  assert.match(html, /<h2>Overview<\/h2>/);
  assert.match(html, /<strong>Stone<\/strong>/);
  assert.match(html, /<table>/);
  assert.match(html, /target="_blank" rel="noreferrer nofollow"/);
  assert.doesNotMatch(html, /<script|href="javascript:|<img/);
});

test("external version ranges preserve gaps, release precision and wildcard suffixes", () => {
  assert.deepEqual(extraVersions(["1.16.x", "1.17.x", "1.19.x", "1.20", "1.20.1", "1.20.2", "26.1", "26.2", "26.x"]),
    ["1.16.x – 1.17.x", "1.19.x", "1.20", "1.20.1 – 1.20.2", "26.1 – 26.2", "26.x"]);
});

test("source toggles keep the current mixed page, search and sorting go back to page one", () => {
  const filters = extraFilters(new URLSearchParams("search=iron&page=2&sources=redenmc"));
  const updated = extraParams(filters, { sources: ["redenmc", "minemev"] });
  assert.deepEqual(extraFilters(updated), { page: 2, sort: "newest", sources: ["minemev", "redenmc"], search: "iron" });
  assert.equal(extraParams(filters, { search: "gold" }).get("page"), null);
  assert.equal(extraParams(filters, { sort: "popular" }).get("page"), null);
  assert.equal(extraParams(filters, { page: 3 }).get("sources"), "redenmc");
});

test("all sources and invalid query values use defaults", () => {
  const defaults = extraFilters(new URLSearchParams());
  assert.deepEqual(extraFilters(new URLSearchParams("sources=choculaterie,minemev,redenmc&sort=unknown&page=-3")), defaults);
  assert.deepEqual(extraFilters(new URLSearchParams("sources=MCodex")), defaults);
  assert.equal(extraParams(defaults, { sources: ["redenmc", "minemev", "choculaterie"] }).toString(), "");
});

test("generated builds use RedenMC routes, localized tags and an optional original link", () => {
  const post = extraPost({
    vendor: "LitematicaGen", uuid: "abc-1", url_redirect: "https://redenmc.com/litematica/abc-1",
    tag_details: [{ id: 31, display_name: "Farm", translations: { "zh-hans": "农场" } }],
    images: [], thumbnail_url: "https://redcdn.minemev.com/example.jpg",
  }, "zh");
  assert.equal(post.source.id, "redenmc");
  assert.equal(post.redirect, "https://redenmc.com/litematica/abc-1");
  assert.equal(post.thumbnail, "https://redcdn.minemev.com/example.jpg");
  assert.deepEqual(post.tags, [{ id: 31, name: "农场" }]);
  assert.equal(extraPost({ vendor: "MCodex", uuid: "abc" }), null);
  assert.equal(extraPost({ vendor: "minemev", uuid: "../wrong" }), null);
});

test("only HTTPS media and downloads are linked, and RedenMC links stay on the source site", () => {
  for (const url of ["javascript:alert(1)", "/files", "http://example.com", "https://user@example.com"]) {
    assert.equal(httpsUrl(url), undefined);
  }
  const post = { vendor: "redenmc", uuid: "builder", url_redirect: "https://redenmc.com.example.com/test" };
  assert.equal(extraPost(post).redirect, undefined);
  assert.equal(extraPost({ ...post, lite_type: "LitematicaGen" }).redirect, "https://redenmc.com/litematica/builder");
  assert.equal(extraPost({ ...post, vendor: "LitematicaGen" }).redirect, "https://redenmc.com/litematica/builder");
  assert.equal(httpsUrl("https://example.com/a b"), "https://example.com/a%20b");
});
