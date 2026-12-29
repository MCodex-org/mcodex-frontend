import assert from "node:assert/strict";
import test from "node:test";
import { forumFilters, forumParams, replyPageAfterDelete } from "../src/lib/forums.js";

const query = new URLSearchParams("kind=farms&status=open&label=4&search=Iron+farm&page=3");

test("shared forum links round-trip search, scope, status, label and pagination", () => {
  const filters = forumFilters(query);
  assert.deepEqual(filters, { kind: "farms", status: "open", label: "4", search: "Iron farm", page: "3" });
  assert.equal(forumParams(filters, { page: 4 }).toString(), "kind=farms&status=open&label=4&search=Iron+farm&page=4");
  assert.equal(forumParams(filters, { page: 1 }).toString(), "kind=farms&status=open&label=4&search=Iron+farm");
});

test("a changed filter returns to the first page and preserves other filters", () => {
  const filters = forumFilters(query);
  assert.equal(forumParams(filters, { status: "" }).toString(), "kind=farms&label=4&search=Iron+farm");
  assert.equal(forumParams(filters, { label: "1" }).get("page"), null);
  assert.equal(forumParams(filters, { search: "all" }).get("search"), "all");
});

test("the farm is determined by the route only", () => {
  const params = new URLSearchParams("post_id=wrong&kind=standalone&status=closed");
  const filters = forumFilters(params, "my-farm");
  assert.deepEqual(filters, { post_id: "my-farm", status: "closed" });
  assert.equal(forumParams(filters, { label: "2" }).toString(), "status=closed&label=2");
  assert.deepEqual(forumFilters(params), { kind: "standalone", status: "closed" });
});

test("ignore malformed and unsupported filters and enforce the API's search limit", () => {
  for (const page of ["0", "-1", "1.5", "01", "100001"]) {
    assert.deepEqual(forumFilters(new URLSearchParams({ kind: "invalid", status: "bad", label: "0", page })), {});
  }
  const search = "  a\0b" + "x".repeat(200);
  assert.equal(forumFilters(new URLSearchParams({ search })).search, "ab" + "x".repeat(158));
});

test("deleting a linked reply clears only its own permalink", () => {
  const thread = { comment_page: 3, comments: [{ id: "a" }, { id: "b" }] };
  assert.equal(replyPageAfterDelete(thread, "a", "a"), 3);
  assert.equal(replyPageAfterDelete(thread, "b", "a"), null);
  assert.equal(replyPageAfterDelete(thread, "a", ""), null);
});

test("removing the only reply on a page goes back one page, never below page one", () => {
  const thread = { comment_page: 2, comments: [{ id: "last" }] };
  assert.equal(replyPageAfterDelete(thread, "last", "last"), 1);
  assert.equal(replyPageAfterDelete({ ...thread, comment_page: 1 }, "last", ""), 1);
});
