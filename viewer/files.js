// Use the same HTTPS and credential checks for previews, downloads and generation.
export function schematicUrl(value) {
  if (!value || !URL.canParse(value)) return null;
  const url = new URL(value);
  if (url.username || url.password || url.protocol !== "https:") return null;
  return url.href;
}

const limit = 32 * 1024 * 1024;
export async function fetchSchematic(url) {
  const response = await fetch(url, {
    credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(30000),
  });
  if (!response.ok || !response.body || Number(response.headers.get("content-length")) > limit) {
    throw new Error("Unavailable or oversized schematic");
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.byteLength;
    if (bytes > limit) throw new Error("File too large");
    chunks.push(chunk);
  }
  return new Blob(chunks);
}

// Edit drafts can mix newly selected files and schematics already on the CDN.
export async function schematicBlob(file) {
  if (file instanceof Blob) return file;
  const url = schematicUrl(file.url);
  if (!url) throw new Error("Invalid schematic URL");
  return fetchSchematic(url);
}
