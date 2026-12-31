# Technical Minecraft calculators

The public page at `/tools/calculators` runs the five calculations in the browser.
Only the calculator name goes in the `tool` query parameter. Switching tabs keeps
inputs in memory. Reloading clears them. External links receive no calculator inputs.

## Calculation references

| Tool | Basis and scope |
| --- | --- |
| Slime chunks | [Java slime chunk rules](https://minecraft.wiki/w/Slime#Slime_chunks). The 11 × 11 map tests chunk eligibility using the numeric world seed. It does not simulate biomes, spawning conditions or farm rates. |
| Nether portals | [Coordinate conversion](https://minecraft.wiki/w/Nether_portal). The result is a target block before portal search. |
| Farm storage | [Hopper transfer rate](https://minecraft.wiki/w/Hopper). Assumes one item type, constant output, independent lines and 20 TPS. |
| Comparator signal | [Container fullness](https://minecraft.wiki/w/Comparator). All items have the same maximum stack size. |
| Piglin bartering | [Java 1.21.11 trade weights and quantity ranges](https://mcasset.cloud/1.21.11/data/minecraft/loot_table/gameplay/piglin_bartering.json). Expected quantity equals ingots × probability × mean stack size. |

## Community tool review

The license column records the license listed by each upstream repository at review time.
The four links open the authors' sites or release pages. MCodex does not bundle third-party
calculator code, binaries, graphs, spreadsheets or assets.

| Project | Repository license | Decision |
| --- | --- | --- |
| [Pearl Calculator](https://github.com/whats2000/PearlCalculatorBlazor) | MIT | Link to the browser cannon planner. |
| [nether9](https://github.com/spadix0/nether9) | MIT-0 | Link to the browser bedrock pattern search. |
| [Geode Finder](https://github.com/soulsoiledit/geode-finder) | MIT | Link to desktop releases for amethyst cluster searches. |
| [S2RM](https://github.com/ncolyer11/S2RM) | MIT | Link to desktop releases for Litematica resource planning. |
| [Slimefinder](https://github.com/BrianBLee1201/Slimefinder) | MIT | The native map covers nearby chunks. The desktop tool's biome-aware AFK optimization is outside that scope. |
| [All-In-One Finder](https://github.com/SunnySlopes/All-In-One-Finder) | GPL-3.0 | Omit the broad desktop suite to avoid overlapping finders. |
| [DoubleTripleQuadMonumentFinder](https://github.com/BrianBLee1201/DoubleTripleQuadMonumentFinder), [SpongeAnalyzer](https://github.com/BrianBLee1201/SpongeAnalyzer), [LowYSwampHut](https://github.com/M33Galaxy/LowYSwampHut) | MIT | Omit the specialized monument and hut searches from this selection. |

No clear reuse license was verified for MossResources, the Jukebox Clock, Cart Clock
and Piglin Bartering sheets, or the End Gateway, Portal Model and Rail Interval Desmos
graphs. None were imported or embedded. The portal and barter calculators use the
game mechanics referenced above.
