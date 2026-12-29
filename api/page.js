import process from "node:process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { pageMetadata, renderPage } from "../src/lib/seo.js";

let template;

export default async function page(req, res) {
  const url = new URL(req.url, "https://mcodex.org");
  const route = req.query?.route ?? url.searchParams.get("route");
  const path = typeof route === "string" ? "/" + route : url.pathname;
  template ??= await readFile(join(process.cwd(), "dist/index.html"), "utf8");
  const metadata = await pageMetadata(path, {
    api: process.env.VITE_SERVER_URL || "https://api.mcodex.org",
    cdn: process.env.VITE_CDN_URL || "https://cdn.mcodex.org",
  });
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "private, no-store");
  res.statusCode = metadata.status;
  res.end(renderPage(template, metadata));
}
