# Reference

Units are metres, seconds and degrees. Y is up. At yaw 0 the camera looks toward -z, and +x is on the right.

- [place.mjs](#placemjs) · [script.mjs](#scriptmjs) · [set.js](#setjs) · [Your own models](#your-own-models) · [Weather](#weather) · [Commands](#commands) · [Problems](#problems)

## place.mjs

Exports `PLACE`. Pure data, because the light baker reads it too. Only the first four fields are needed.

| Field | What it is |
|---|---|
| `weather` | `weatherOf('rain')`, or `weatherOf('rain',{wind:11})` to change values |
| `event` | `'funnel'`, `'wall'` or `null` |
| `sun` | `{dir, color, power}`. `dir` points at the sun, a low sun gives long shadows |
| `ground` | `{lo:[x,z], hi:[x,z]}`: the part of the ground that gets baked light. It continues to the horizon by itself |
| `bodyColor` | colour of the funnel or wall, 0 to 1 |
| `region` | `{x,z,size}`: the square where drifts, puddles and footprints are worked out. Default: the ground |
| `bareGround` | colour of the ground under the snow, or in the rain |
| `materials` | `[{name, albedo:[r,g,b], rough, texture, finish}]` for the boxes. Textures: `concrete plaster tile brick wood rust rubble`. Finishes: see [materials](#materials) |
| `boxes` | `[{lo:[x,y,z], hi:[x,y,z], mat:'name'}]`: walls, floors and roofs whose light is baked |
| `occluders` | like `boxes`, never drawn: rough stand-ins for big things from `set.js`, so they block baked light |
| `lamps` | see below |
| `probes` | `{lo, hi, step}`: the volume where loose things pick up bounced light. Cover the walk and the building |
| `roofs` | `[{lo:[x,z], hi:[x,z], y}]`: nothing falls under them. `holes:[[x0,z0,x1,z1]]` lets some in |
| `rooms` | `[{lo:[x,y,z], hi:[x,y,z]}]`: no wind, no weather inside |
| `floors` | `[{lo:[x,z], hi:[x,z], y}]`: what feet stand on besides the ground |
| `solids` | `[{id, lo, hi, from?, to?}]`: what flying pieces hit. `from` and `to` are seconds, for things that stop standing |
| `clear` | `[{lo:[x,z], hi:[x,z], depth, soft}]`: a road or track where little settles |
| `pools` | `[[x, z, radiusX, radiusZ]]`: puddles, or ice in the snow |
| `ruts` | `[[[x,z],[x,z],...]]`: tyre tracks |
| `prints` | `[[x, z, yaw, left, press]]`: footprints that are already there. `yaw` in radians, `left` true or false |
| `edges` | `[[[x,y,z],[x,y,z],rise]]`: edges the wind blows snow or sand off |
| `look` | `{exposure, bloom, grain, distort, ...}`: the lens. Defaults are in `LOOK` in `engine/core.js` |

**Lamps:** `{p, color:0xffb060, power, range}` shines all around. Add `aim:[x,y,z]` and `angle` (radians) for a spot, and `shadow:true` for hard shadows (at most four). `group` names what goes out together, default `'lamps'`. `air` is how much the lamp lights the weather around it. `jitter:[x,y,z]` makes the source bigger, for fire. Every group is baked on its own, so more groups mean more baking.

## script.mjs

| Export | What it is |
|---|---|
| `DURATION` | length in seconds |
| `air` | `makeWind({weather, toward:[x,z], gust, funnel, seconds})` |
| `walk` | `walker({...})` |
| `weather(t)` | optional, see below |
| `level(t, group)` | optional: brightness of a lamp group, 1 is normal, 0 is off |
| `sounds` | optional extra sounds: `[{t, kind:'break', sound:'steel', p:[x,y,z]}]` |

**Curves.** `track([[time, value], ...])` runs smoothly through its keys. `ss(a, b, t)` goes from 0 to 1 between two times. `flicker(t)` is a flame, `stroke(t, at)` is lightning. All from `engine/time.mjs`.

**Wind.** `toward` is where it blows to. `gust` is its strength over time, around 1. `funnel(t)` returns `[x, z, strength, radius]` and pulls the wreckage around it.

**`weather(t)`** returns any of these. Whatever you leave out stays at its default.

| Key | Default | What it does |
|---|---|---|
| `white` | 1 | density of the air. Keep it low at the start so the threat can be seen |
| `amount` | 1 | how much falls |
| `day`, `sun`, `clear` | 1 | daylight, direct sun, sunlight through the air |
| `sky` | `day` | brightness of the sky alone |
| `flash` | 0 | lightning |
| `iris` | 1 | exposure |
| `halo` | 1 | glow around lamps |
| `wall` | | `[front, height, strength]` for `event:'wall'`. The front starts far away (-150) and passes you near 0 |

**The walk.** Everything except `path`, `look`, `seconds` and `air` is optional.

| Option | What it is |
|---|---|
| `path` | `[[time, x, z], ...]` of the feet. A normal walk is 1.1 to 1.4 m/s, less in a storm |
| `look` | `[[time, yaw, pitch], ...]` of the head |
| `fov` | vertical angle, a number or keys. Default 63 |
| `shove` | `[[time, strength], ...]`: a gust takes the shoulder |
| `duck` | `[[time, depth], ...]`: fast down, slow up |
| `quake` | `[[from, to, strength], ...]` |
| `focus` | sharp distance, a number or keys |
| `eye`, `sink` | height of the eyes (1.63), and how deep every step works (1 in deep snow, 0.5 on a hard floor) |

## set.js

Exports `build(M)`. It may be `async`. Build the set, tell the engine what comes loose.

### Things that stay

`M.add(object, ...)` adds any three.js object. Parts from `engine/kit.js`:

| Part | |
|---|---|
| `bar(a, b, w, d)` | timber or profile from point to point, with rounded edges |
| `tube(a, b, r, r2)` | pole or pipe |
| `boards({o, run, step, count, width, thick, gap, up, seed, miss, ragged})` | boards side by side: `o` corner, `run` along a board, `step` across. `miss` leaves some out |
| `merge([parts], material)` | makes one mesh of `bar`, `tube` and `boards`. Merge what shares a material, it is much faster |
| `drum({at, m, open})`, `crate({at, size, yaw, m, seed})` | |
| `wire(M, a, b, {sag, r, m, swing})` | a slack cable that swings in the wind |
| `lantern(M, p, {shade, group})` | a hanging lamp. Its light is a lamp in `place.mjs` |

### Materials

`mat(finish, color, roughness, metalness)`. The finish brings its own wear: `metal`, `sheet` (corrugated, galvanised), `paint` (chipped), `wood`, `plaster`, `stone`, `cloth`, `plain`. What settles or runs down in this weather comes on top.

`M.glow(glowing(color, power), group)` is a surface that shines, such as a window or a bulb, and goes out with its lamp group. Set `mesh.userData.airy=true` on glass and flames, so they cast no shadow and collect no snow.

### Things that break

All times are film seconds: `rattle` it starts to shake, `slip` it comes loose, `go` it is gone.

| Call | |
|---|---|
| `M.sheet({at, along, up, length, width, material, rattle, slip, go, curl, seed})` | sheet metal. `at` is the middle of the edge that holds longest, `along` points away from it. `curl` near 1: more looks like paper. `wave:0` for flat sheet |
| `M.beam({a, b, w, d, material, cut, bend, go, lean, ragged, seed})` | timber from the end that holds (`a`) to the end that goes. `cut` is where it breaks, 0 to 1. `bend` is when it starts to bow, `ragged` the length of the splinters |
| `M.piece(object, {rattle, slip, go, h, ax, angle, dent, sound})` | anything else. It swings on its last fixing `h` around `ax`, then flies. `dent` is how far it crumples at the first hard hit, in metres |

All three also take:

| Option | |
|---|---|
| `kick`, `twist` | extra push `[x,y,z]` and spin when it goes |
| `skip:['id'], free:.5` | ignore these solids for that long. Use it when a piece starts inside or on a solid |
| `drag` | how light it is for its size. Higher flies further |
| `sound` | `'sheet'`, `'timber'`, `'steel'` or `'drum'` |

Wreckage does not collide with other wreckage, only with `solids` and the ground.

### Fire, sparks, dust

```js
M.fire({p, height, radius, group, embers, smoke})
M.burst.spark.push([time, x,y,z, directionX,Y,Z, count, speed])
M.burst.chips.push([time, x,y,z, directionX,Y,Z, count, speed])
M.burst.powder.push([time, x,y,z, spreadX,Y,Z, puffs, strength])
```

A fire lights nothing by itself. Give it a lamp with the same `group` in `place.mjs`.

### Your own motion

`M.onUpdate(t => { ... })` runs for every exposure. Compute everything from `t`. Do not count up and do not use the clock or `Math.random()`: frames are rendered out of order. `rng(seed)` from `engine/time.mjs` gives repeatable random numbers.

## Your own models

```js
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

export async function build(M){
 const load=async file=>(await new GLTFLoader().loadAsync(new URL(file,import.meta.url).href)).scene

 const car=await load('./car.glb')
 car.position.set(3,0,-6)
 car.traverse(o=>{if(o.isMesh)o.material.userData.finish='paint'})   // pick the wear
 M.add(car)

 const sign=await load('./sign.glb')
 sign.position.set(0,3,-5)
 M.piece(sign,{rattle:1,slip:1.8,go:2.4,kick:[1,2,2],sound:'steel'})
}
```

- Export with real sizes in metres and applied modifiers.
- Tested with a plain Blender GLB with one material. Rigs and animations are not supported.
- Add a rough box to `occluders` for a big model, and to `solids` if things should hit it.

## Weather

`engine/weather.mjs` holds all five as data: wind, fall, haze, grains, what settles, sky. Change values for one film with `weatherOf('sand',{wind:9,haze:.012})`. A new kind of weather is a new entry in `WEATHER`.

Baked light belongs to one weather. `--weather` on the command line is only for looking.

## Commands

```
python3 nf.py new   my-film
python3 nf.py bake  my-film [--quick]
python3 nf.py live  my-film
python3 nf.py still my-film 0.5 2.4 4.1
python3 nf.py film  my-film [--final]
python3 nf.py sound my-film
```

| Option | |
|---|---|
| `--w --h --fps` | size and speed. `--w 1080 --h 1920` for vertical |
| `--n` | exposures per frame for motion blur. Default 4, final 8 |
| `--from --to` | render only a part, in seconds |
| `--weather`, `--pass clay`, `--pass wire` | look tests and breakdown versions |
| `--out`, `--keep-frames` | choose the file name, keep the single frames |

## Problems

| What you see | Why |
|---|---|
| "The baked light does not match place.mjs" | walls or ground changed: `bake` again |
| Everything is orange | the lamp of the fire is too strong (`power`), not the fire |
| A piece gets stuck where it hangs | it starts inside a solid: `skip:['id'], free:.5` |
| A piece flies through a wall | the wall is not in `solids` |
| The threat cannot be seen | `white` is too high at the start, or it stands behind something |
| Loose things have the wrong light | they are outside `probes`, which repeats its edge from there on |
| Something jumps from frame to frame | your code uses the clock or `Math.random()` |
| Very slow, "no graphics card in use" | the browser runs without the GPU |
