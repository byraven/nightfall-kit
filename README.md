# nightfall-kit

![A petrol station in a blizzard, its red neon sign tearing off the roof](docs/nightfall-sign.jpg)

An engine for short first-person storm films, made entirely from code. You say where we are, what the weather is and what breaks. The engine does the rest: light, wind, rain or snow, flying wreckage, camera, lens and sound.

There is no AI video in it, no downloaded models and no image textures. The same second of a film always gives the same picture, so you can change one number, look again, and render the final when it is right.

It started as the code of one film, the snow tornado in the picture above. This version knows no place at all. That is your part.

![The same shed in rain, snow, sand and ash](docs/weathers.jpg)

*The film you start from, in four kinds of weather. Only one word was changed between the pictures.*

## What you get

- **Five kinds of weather:** snow, sand, rain, ash and dust. Each one changes the air, the sky, what settles on things and how the wind sounds.
- **A big event:** a funnel, or a storm wall that rolls over you. Or none.
- **Things that really break:** sheet metal flaps, peels and flies. Timber bows and splits along the grain. Any other object can shake loose, tumble, hit things and dent. Wreckage collides with what is still standing.
- **Baked light:** soft bounced light from the sun, lamps and fire, computed by a small C++ program. Every group of lamps can fail during the film.
- **A body, not a camera on rails:** steps, breath, a gust against the shoulder, ducking.
- **Sound from the picture:** wind, tearing, impacts and footsteps are placed by the film's own events.
- **Clay and wireframe versions** of any film, for "how it was made" videos.

<table><tr>
<td width="50%"><img src="docs/wireframe.jpg" alt="Wireframe of the petrol station"></td>
<td width="50%"><img src="docs/clay.jpg" alt="The same moment as a grey clay render"></td>
</tr></table>

## Install

You need Node, Python 3.10 or newer, ffmpeg, a C++ compiler (clang++ or g++) and a real graphics card.

```bash
git clone --depth 1 https://github.com/byraven/nightfall-kit.git
cd nightfall-kit
npm install
pip install -r requirements.txt
playwright install chromium
```

## Make your own film

**1. Start one.** This copies the starter film, a tin-roofed shed in the rain with a funnel behind it.

```bash
python3 nf.py new my-film
python3 nf.py bake my-film --quick
```

**2. Watch it.** It plays in your browser. Space stops it, the arrow keys go frame by frame, and the current second is in the corner.

```bash
python3 nf.py live my-film
```

**3. Change it.** A film is three files in `films/my-film/`. You never need to touch `engine/`.

| File | It answers | For example |
|---|---|---|
| `place.mjs` | Where are we? | weather, ground, walls, lamps, sun, puddles |
| `script.mjs` | When does it happen? | length, wind, the walk, where the eyes look, when the power fails |
| `set.js` | What is there, and what breaks? | models, roof sheets, posts, fire, crates |

Reload the browser to see the change. After changing walls, lamps, ground or sun in `place.mjs`, run `bake` again.

**4. Look at still frames.** They have the real motion blur, and all end up on one sheet.

```bash
python3 nf.py still my-film 0.5 2.4 4.1
```

**5. Render.**

```bash
python3 nf.py film my-film            # draft: 960x540, 24 fps
python3 nf.py sound my-film           # builds the soundtrack and puts it on the newest render

python3 nf.py bake my-film            # clean light for the final
python3 nf.py film my-film --final    # 1920x1080, 60 fps
python3 nf.py sound my-film
```

Renders go to `films/my-film/renders/`, the version with sound to `films/my-film/final/`. Old versions are never overwritten. If a render stops, run the same command and it continues.

## First things to try

**Another weather.** Look first, without changing anything:

```bash
python3 nf.py still my-film 0.5 3 --weather snow
```

If you like it, write `weatherOf('snow')` in `place.mjs` and bake again.

**Another event.** In `place.mjs` set `event:'wall'`. In `script.mjs`, let `weather(t)` return where its front is: `wall:[distance, height, strength]`. `films/siding-9` does exactly this with a dust wall in the desert.

**Something else that breaks.** One call in `set.js`. The times are seconds of the film:

```js
// a roof sheet
M.sheet({at:[0,2.7,-5], along:[0,0,1], length:2, width:.9, material:tin, rattle:1, slip:2, go:2.6})
// a wooden post
M.beam({a:[2,0,-3], b:[2,2.4,-3], w:.11, d:.11, bend:2.2, go:3, material:wood})
// any object
M.piece(anything, {rattle:1, slip:2, go:2.5, kick:[1,2,2], sound:'drum'})
```

**Your own model.** Export it from Blender as GLB, put it in your film's folder and load it. It gets the same light, dirt and weather as everything else, and it can be torn away with `M.piece`. See [REFERENCE.md](REFERENCE.md#your-own-models).

**Your own sounds.** The engine makes every sound itself. Real recordings sound better: put them in `audio/sfx/` and they are used instead. The names are in [audio/sfx/README.md](audio/sfx/README.md).

Everything you can set is in [REFERENCE.md](REFERENCE.md).

## Working with an AI coding agent

[SKILL.md](SKILL.md) teaches an agent how to make a film with this engine: the order of work, the creative rules and the usual mistakes. Open this folder in your agent and ask for a film, or copy the folder into your agent's skills folder.

## What makes these films work

- **Stay in one pair of eyes.** No cuts. The walker breathes, ducks and gets pushed.
- **One big event, step by step.** A sign far away, the first small thing tears off, something heavy passes close, what we hold on to breaks, then it reaches us.
- **Warm light in dark air.** Fire, a window, a lamp. In the end they go out.
- **Nothing may pass through anything.** One sheet flying through a wall and nobody believes the rest. Tell the engine what is solid (`solids`), then look at the frames.
- **60 fps for the final.** Walking at eye height looks like stuttering at 24 fps.
- **Look at the frames.** "The render finished" does not mean it is good. Look closely at every moment something breaks.

## Limits

- The ground is flat with small hills. No stairs, no slopes.
- No people or animals, and no hands in view.
- Walls with baked light are boxes. Other shapes work too, they just get simpler light.
- Tested only on a MacBook Air M2 with macOS 15. Other systems should work but I have not tried them. On that machine a draft frame takes about 0.1 seconds.

## Films

### Nightfall

A walk toward a lonely petrol station while a snow tornado takes it apart. 39.5 seconds, one shot.

<table><tr>
<td width="50%"><img src="docs/nightfall-road.jpg" alt="The petrol station from the road, the funnel behind it"></td>
<td width="50%"><img src="docs/nightfall-debris.jpg" alt="The gas sign breaks loose between flying debris"></td>
</tr></table>

All its code, models and baked light are on the [`first-film`](https://github.com/byraven/nightfall-kit/tree/first-film) branch (about 165 MB):

```bash
git clone --depth 1 -b first-film https://github.com/byraven/nightfall-kit.git nightfall-first-film
```

### Window Seat

One train, one window, 66 million years passing by.

<table><tr>
<td width="50%"><img src="docs/window-seat-ice.jpg" alt="Mammoths on the ice, seen from a train window"></td>
<td width="50%"><img src="docs/window-seat-nile.jpg" alt="Pyramids and sailing boats on the Nile, seen from the same window"></td>
</tr></table>

It is built on the same base: the film clock, the motion blur and the lens. The animals, the train and the four worlds were written for that film and are not in this repository.

## Credits

Made by [byraven](https://github.com/byraven).

Uses [three.js](https://github.com/mrdoob/three.js) (MIT). The approach of writing films as short, deterministic code follows [NVlabs/nanolize](https://github.com/NVlabs/nanolize).
