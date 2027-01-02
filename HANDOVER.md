# VELOCITY handover (2 Jan 2027)
Repo: github.com/Vrushabh-lab/Velocity-  |  Live: vrushabh-lab.github.io/Velocity-/
Stack: Three.js r128, plain JS, no build step. Open City is the map being upgraded.

## Goal and rules
NFS Most Wanted (2005) style connected city. Keep Coast Loop, Velocity City, Open City and the districts Elmridge, Harbour Central, Ironquay, Saltmarsh Point. No rewrites of working systems, no paid assets, must run on phones and an i5-6300U / HD 520.

## Done (Open City)
- West residential loop, two diagonal shortcuts, Saltmarsh forest road, crossings and static signals (roadnet.js, world.js)
- Hazy daytime sky, autumn trees, cracked asphalt, muted ground (effects.js, world.js)
- Ironquay: factory walls, containers, pipe bridges, chimneys on three streets
- Ironquay flyover, Harbour Central highway tunnel, Saltmarsh hill, eastern harbour bridge (world.js)
- City side-street traffic in free roam and police modes (crash.js, physics.js)
- Fix: cars floated on the hill at speed; hill and flyover now hold grounded cars (world.js, physics.js, crash.js)

## Left
1. Clickable map with markers and a name for every street, road and lane, no overlapping text (agreed: after map work)
2. Detail for Elmridge, Harbour Central and Saltmarsh; more interchanges, shortcuts, mountain roads
3. Working traffic lights and junction yielding
4. Police and rivals routing on the road graph

## Known issues
- Police and rivals can clip through the flyover walls
- No turning between the two streets at the flyover crossing
- Traffic ignores signals and can overlap at junctions
- `index (1).html` and `sw (1).js` look like stray duplicates

## Working notes
- Bump every `?v=` in index.html and CACHE in sw.js on each release
- Tests: put run.js and three-stub.js in tests/, then `node tests/run.js` (Playwright). They use a stand-in for Three.js, so also check visuals and drive at full speed
- Phone performance and feel are checked by the owner only
