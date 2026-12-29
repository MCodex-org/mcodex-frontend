// Version IDs follow release order in the catalog. A gap means an unsupported release.
export function versionRanges(versions) {
  const sorted = [...(versions ?? [])].sort((a, b) => a.id - b.id);
  const ranges = [];

  for (const version of sorted) {
    const last = ranges.at(-1);
    if (!last || version.id > last.end.id + 1) {
      ranges.push({ start: version, end: version });
    } else {
      last.end = version;
    }
  }

  return ranges.map(({ start, end }) =>
    start.id === end.id ? start.name : `${start.name} – ${end.name}`
  );
}
