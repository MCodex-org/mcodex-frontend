import assert from "node:assert/strict";
import test from "node:test";
import { initialPost, postErrors, postFormData, translationData, uploadError } from "../src/lib/createPost.js";

const post = {
  ...initialPost("zh"), title: " 铁农场 ", output: "400 / h", credits: "Builder",
  description_html: "<p>Build</p>",
  description_json: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Build" }] }] },
  images: [new File(["a"], "a.png"), new File(["b"], "b.png")], wdl: [new File(["w"], "farm.zip")],
  tags: [4, 5], subs: [1], versions: [7], allow_translations: false, designers: "@another",
};

test("one multipart submission carries exactly one translation and preserves file and category order", () => {
  assert.deepEqual(postErrors(post), {});
  const data = postFormData({ ...post, total_rate: 800 });
  assert.equal(data.has("total_rate"), false);
  assert.equal(data.has("output"), false);
  assert.equal(data.getAll("translation").length, 1);
  assert.deepEqual(JSON.parse(data.get("translation")), {
    lang: "zh", title: "铁农场", output: post.output, credits: post.credits,
    description_html: post.description_html, description_json: post.description_json,
  });
  assert.deepEqual(data.getAll("images").map(file => file.name), ["a.png", "b.png"]);
  assert.deepEqual(data.getAll("tags"), ["4", "5"]);
  assert.equal(data.get("allow_translations"), "false");
  assert.equal(data.get("allow_changes"), "true");
  assert.equal(data.has("video_urls"), false);
  assert.equal(data.get("has_tutorial"), "false");
});

test("add translation requires no attachments, tags or versions", () => {
  const tr = translationData(post);
  assert.deepEqual(postErrors(tr, true), {});
  assert.ok(postErrors({ ...tr, lang: "" }, true).lang);
  assert.ok(postErrors({ ...tr, title: " " }, true).title);
  assert.ok(postErrors({ ...tr, description_json: { type: "doc", content: [{ type: "paragraph" }] } }, true).description);
  assert.ok(postErrors({ ...tr, description_html: "铁".repeat(3000) }, true).description);
});

test("categories and tags can be omitted independently or together", () => {
  for (const selection of [{ tags: [] }, { subs: [] }, { tags: [], subs: [] }]) {
    const draft = { ...post, ...selection };
    assert.deepEqual(postErrors(draft), {});
    const data = postFormData(draft);
    assert.deepEqual(data.getAll("subs"), draft.subs.map(String));
    assert.deepEqual(data.getAll("tags"), draft.tags.map(String));
  }
});

test("only supported videos and complete posts are accepted", () => {
  assert.ok(postErrors({ ...post, images: [] }).images);
  assert.ok(postErrors({ ...post, wdl: [] }).downloads);
  assert.ok(postErrors({ ...post, video_urls: ["not a link"] }).videos);
  const withVideo = { ...post, video_urls: ["", "https://youtu.be/abcdefghijk"], has_tutorial: true };
  assert.deepEqual(postErrors(withVideo), {});
  assert.deepEqual(postFormData(withVideo).getAll("video_urls"), [withVideo.video_urls[1]]);
  assert.equal(postFormData(withVideo).get("has_tutorial"), "true");
});

test("upload rules cover counts, sizes and file extensions", () => {
  const schematic = { name: "farm.LITEMATIC", size: 300 * 1024 };
  assert.equal(uploadError("schems", [schematic]), undefined);
  assert.ok(uploadError("schems", [{ ...schematic, size: schematic.size + 1 }]));
  assert.ok(uploadError("schems", Array(6).fill(schematic)));
  assert.ok(uploadError("wdl", [schematic]));
  assert.ok(uploadError("wdl", [{ name: "world.zip", size: 21 * 1024 * 1024 }]));
  assert.ok(uploadError("images", Array(11).fill({ type: "image/png", size: 4 })));
});

test("only an explicit posting profile changes the owner in a submission", () => {
  const draft = { ...post, owner_id: "ignored", posted_by_staff: true };
  assert.equal(postFormData(draft).has("owner_id"), false);
  const delegated = postFormData(draft, "selected");
  assert.equal(delegated.get("owner_id"), "selected");
  assert.equal(delegated.has("posted_by_staff"), false);
  assert.equal(delegated.get("designers"), post.designers);
  assert.equal("owner_id" in translationData(draft), false);
});
