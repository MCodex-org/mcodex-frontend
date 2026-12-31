import assert from "node:assert/strict";
import test from "node:test";
import { versionRanges } from "../src/lib/versionRanges.js";
import { videoSource } from "../src/lib/postMedia.js";
import { readFilters, readPage, toggleTag, writeFilters } from "../src/components/posts/filters.js";

test("a shared posts URL retains the query, sorting and filter IDs", () => {
  const params = new URLSearchParams({
    search: "Stone & iron + redstone", by: "output", page: "2", sort: "total_votes",
    category: "2", subcategory: "3", with: "4,5", without: "6", version: "10", wdl: "true",
  });
  const filters = readFilters(params, false);
  assert.equal(filters.otherLang, false);
  assert.equal(filters.category, 2);
  assert.deepEqual(filters.tags, { with: [4, 5], without: [6] });
  assert.deepEqual(Object.fromEntries(writeFilters(filters)), Object.fromEntries(params));
});

test("disabled flags and invalid URL input do not activate filters", () => {
  const params = new URLSearchParams("schems=false&recommended=false&sort=invalid&page=-1&with=foo,0");
  assert.equal(writeFilters(readFilters(params, true)).toString(), "");
});

test("a linked tag can be removed or moved between include and exclude", () => {
  const { tags } = readFilters(new URLSearchParams("with=1,1,2&without=2,3"), true);
  assert.deepEqual(toggleTag(tags, 1, "with"), { with: [2], without: [3] });
  assert.deepEqual(toggleTag(tags, 2, "without"), { with: [1], without: [3, 2] });
  assert.deepEqual(tags, { with: [1, 2], without: [3] });
});

test("old rate sort links fall back to newest first", () => {
  for (const sort of ["rates_desc", "rates_asc"]) {
    const filters = readFilters(new URLSearchParams({ sort, category: "2" }), true);
    assert.equal(filters.sort, "latest");
    assert.equal(writeFilters(filters).toString(), "category=2");
  }
});

test("version ranges combine adjacent releases without filling gaps or reordering the input", () => {
  const versions = [6, 1, 2, 2, 3, 8, 9].map(id => ({ id, name: "1.2." + id }));
  assert.deepEqual(versionRanges(versions), ["1.2.1 – 1.2.3", "1.2.6", "1.2.8 – 1.2.9"]);
  assert.equal(versions[0].id, 6);
  assert.deepEqual(versionRanges([]), []);
  assert.deepEqual(versionRanges(null), []);
});

test("gallery players only receive the video ID from supported URLs", () => {
  for (const link of [
    "youtube.com/watch?v=abc_def-123&autoplay=1",
    "https://youtu.be/abc_def-123?si=example",
    "https://www.youtube.com/shorts/abc_def-123",
    "https://www.youtube.com/embed/abc_def-123",
  ]) {
    assert.deepEqual(videoSource(link), {
      provider: "YouTube", src: "https://www.youtube-nocookie.com/embed/abc_def-123",
    });
  }
  assert.deepEqual(videoSource("www.bilibili.com/video/BV1234567890/?autoplay=1"), {
    provider: "Bilibili", src: "https://player.bilibili.com/player.html?bvid=BV1234567890&page=1&autoplay=0",
  });
});

test("the gallery skips invalid or unsupported media links", () => {
  for (const link of [null, "", "https://youtube.com.example/watch?v=abc_def-123", "youtu.be/short", "bilibili.com/video/"]) {
    assert.equal(videoSource(link), null);
  }
});

test("post and dashboard URLs accept only pages with a valid offset", () => {
  assert.equal(readPage(new URLSearchParams("page=3")), 3);
  for (const value of ["", "0", "-1", "1.5", "1e3", "0xff", "9007199254740991"]) {
    assert.equal(readPage(new URLSearchParams({ page: value })), 1);
  }
});

test("download sorting survives a shared posts URL", () => {
  const filters = readFilters(new URLSearchParams("sort=downloads"), true);
  assert.equal(filters.sort, "downloads");
  assert.equal(writeFilters(filters).toString(), "sort=downloads");
});
