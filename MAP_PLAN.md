# Open City plan
## Audit
- Have: 4 districts, road graph (roadnet.js), 24 m highway ring, landmarks, instancing by chunk, GPS/minimap from road data.
- Missing: elevation (flyovers, bridges, tunnels in Open City; groundH in world.js only handles ramps), junction markings, forest/mountain terrain, denser minor streets.
- Housekeeping: `index (1).html` and `sw (1).js` look like stray duplicates; run.js expects to live in tests/.
## Road blueprint
| District | Role | Next roads |
|---|---|---|
| Elmridge (centre) | residential, college | more cul-de-sacs, west loop (done) |
| Harbour Central (south) | commercial grid | mid-block lanes, one-level flyover |
| Ironquay (south-east) | industrial | dock service roads, rail bridge |
| Saltmarsh Point (east) | shops, waterfront, forest (done) | coast road, hill climb |
Highway ring links all four.
## Stages
1. Streets, shortcuts, junctions (this change).
2. District buildings and landmarks (world.js).
3. Elevation: height-aware ground and collision (world.js, physics.js, crash.js, pursuit.js), tested on one flyover first.
4. Tunnel, bridge, hills, then traffic on the road graph (effects.js, pursuit.js).
