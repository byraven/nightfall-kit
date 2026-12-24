---
name: nightfall
description: Make short first-person storm and disaster films entirely from code with the Nightfall engine (three.js, a C++ light baker, Python). Use when someone wants a cinematic walk through a storm, a place being torn apart, a tornado, dust wall, blizzard, downpour or ash fall, flying wreckage, or a clay/wireframe breakdown of such a film. Any place, any weather, no AI video.
---

# Nightfall

The engine knows no place. A film is three files in `films/<name>/`: `place.mjs` (where), `script.mjs` (when), `set.js` (what stands and what breaks). Do not edit `engine/` for a film.

Read `films/starter/` first, it is short and explained. `films/siding-9/` is a denser finished example. Every field is in `REFERENCE.md`: look it up, do not guess names.

## Order of work

1. **Idea.** One sentence that says what we see happen. A new place, not the shed or the railway halt of the examples.
2. **First frame.** It should work alone as a poster: the main building, the threat and one warm light in the same picture. Decide where they stand before you model anything.
3. `python3 nf.py new <name>`, then write `place.mjs` with plain boxes. `python3 nf.py bake <name> --quick`.
4. `python3 nf.py still <name> 0.5 2 4` and **look at `films/<name>/frames/still/sheet.jpg`**. Fix the composition now.
5. Build `set.js`: first what stays, then what breaks. After every new breaking piece, look at the moments just before, at and after its `go`.
6. Time it in `script.mjs`: wind, look, shoves, ducks, lamps.
7. `python3 nf.py film <name>` for a draft and `python3 nf.py sound <name>`. Show it to the person. Look at a contact sheet of the whole film yourself first.
8. Only after they agree: `bake` without `--quick`, `film --final`, `sound`.

## Creative rules

1. One pair of eyes, no cuts. They walk, breathe, duck, get pushed.
2. One big event, growing in steps: a sign far away, a first small break, something heavy close by, what we hold on to breaks, it reaches us.
3. Warm light, dark air. The lights fail near the end.
4. At least one piece passes close enough to fill half the frame.
5. Real sizes: door 2.1 m, step 0.17 m, railing 1 m, eyes 1.63 m.
6. Surfaces are never clean. Pick the right `finish` and vary `seed`.
7. No ringing metal sounds. Synthetic ones sound like bells.

## Check before you say it is done

- Does anything pass through a wall, a roof or the ground? Every wall must be in `solids`.
- Does each piece start where it is attached, and leave in the direction of the wind?
- Can the threat be recognised in the first second? If not, lower `white` or move it.
- Is one corner of the sky still cool? If everything is orange, lower the fire's lamp.
- Are walls, lamps and sun baked after the last change?
- Everything must come from film time `t`. No clock, no `Math.random()`, no counters.

Say what you looked at and what you did not. You cannot hear the soundtrack: say so.

## Machine

One render at a time, two at once make both much slower. A draft takes about 0.1 s per frame on a laptop with a good GPU. Use `--from` and `--to` to check one moment.
