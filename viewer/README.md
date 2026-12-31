# MCodex schematic viewer

This standalone browser app is licensed under AGPL-3.0-only. Its entry point is
`/viewer/index.html`. It can open a local file without connecting to MCodex's API.
The host can also supply URL-encoded fragment parameters `url` (HTTPS), `name`,
`theme` (light or dark), `lang` (en, zh, ru, es, tr, lt) and `preview=1` for compact mode.
The file host must allow the browser to read the file via CORS. No server proxy is used.
Remote requests omit cookies, time out after 30 seconds and accept up to 32 MiB.
In the full viewer, open or drop a local file, or paste an HTTPS link.
Local files stay in the browser. The full tab loads its interface separately
from the compact preview. It supports Orbit, Plan, Explore, layer slicing,
block and entity inspection, file conversion and PNG screenshots. On narrow
screens, the bottom tabs open the materials, inspection, schematic and capture
panels. Credits links to the source archive and license notices.

Click or tap a container to inspect its saved slots. The preview uses a popup
and the full viewer shows the inventory above the block properties. Hover,
focus or tap an item to see its name and count. Expand NBT in the full viewer
to inspect the original data. Loot tables are not rolled by the viewer.

## Post thumbnails

The post editor loads `/viewer/generate.html` only when the picker opens. The parent
passes local files or HTTPS links to saved schematics and a MessagePort to a
same-origin iframe. Only uncached schematics are fetched. One renderer
processes the files in order and returns four transparent 1280 × 720 PNGs per
schematic. Closing the picker releases the renderer. The draft caches finished
angles in memory for each uploaded file. Reopening the picker only renders
missing angles. Selected files join the normal upload when the post is submitted.

## Rebuild

From the directory containing package-lock.json, use Node 22.12 or later and
run `npm ci --ignore-scripts`, then `npm run build:viewer`. npm versions that
disable remote root packages may need `--allow-remote=root` for the pinned
GitHub tarball. Serve public/ at the origin root. In the main frontend repository
both `npm run dev` and `npm run build` generate this app before starting Vite.
Re-run the viewer build after editing its sources. Keep source.zip and
licenses.txt with the generated public/viewer directory for each release.

The source download includes the app, build recipe, dependency lock, notices
and TMCC renderer sources. The build uses the pinned TMCC GitHub archive from
the lockfile. Its upstream repository also contains unrelated demo files.
Nucleation is the MIT-licensed WebAssembly parser from Schem-at
(https://github.com/Schem-at/Nucleation). The Vite config selects the browser
entry and uses a separate, cacheable WebAssembly file.

## Appearance and credits

Both viewer modes default to the Minecraft 26.4.1 vanilla pack in the pinned
TMCC distribution. The browser preloads the 3 MB core with the viewer. Extra
textures, Unicode fonts, entity models and material icons load on demand from
the same origin. Redstone Tweaks is excluded.

Review Minecraft asset redistribution before publishing a vanilla build.
The AGPL covers the viewer code and does not grant rights to the game assets.
The source archive omits those assets. The build reads them from the pinned
npm dependency.

For a build without the vanilla assets, run `MCODEX_VIEWER_TEXTURES=diagram npm run build`
or set the same variable for `npm run dev` or `npm run build:viewer`.
This uses original diagram textures and simplified geometry. Some block states,
signs and entities may be simplified or absent.
The materials list comes from the schematic data, independent of the layer view.
See CREDITS.txt and the generated licenses.txt. Retain the source and license
links when embedding. The MCodex wrapper communicates only through the initial
fragment and a same-origin close message.
