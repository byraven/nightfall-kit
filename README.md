# nightfall-kit

A 39.5 second film of a blizzard, made entirely in code. One unbroken shot through one pair of eyes: you walk toward a lonely gas station while a snow tornado tears it apart.

There is no AI video model, no downloaded 3D model and no image texture in it. Every frame is computed from the code in this repository, and the same moment of the film always gives the same picture.

This is the full working system, so you can render the film again, change it, or use the parts for your own.

## What is inside

| Part | Made with |
|---|---|
| Scene, snow, tornado, flying wreckage, camera, lens | Three.js (WebGL 2) and custom GLSL, about 8,000 lines |
| Bounced light on walls and snow | A small C++ path tracer that bakes light maps |
| Glove, parka sleeve, cars, the walker in the clay breakdown | Blender, built by Python scripts |
| Soundtrack | Python (wind, funnel, breath) plus recorded-style effects from ElevenLabs |
| Final video | ffmpeg |

## Quick start

You need Node, Python 3.12+, ffmpeg and a machine with a real GPU. Blender and a C++ compiler are only needed if you change the models or the light.

```bash
npm install
pip install -r requirements.txt
playwright install chromium
```

**Look at single frames first** (seconds into the film):

```bash
python3 still.py 11.5 20.1 28.4 36.6
```

The sheet is written to `frames/still/sheet.jpg`.

**Walk around in the browser:**

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`. WASD to walk, drag to look, 1–8 for viewpoints, C for a short camera tour, M for sound. `python3 pack.py` packs this version into one HTML file that works offline.

## Render the film

```bash
# fast draft
python3 film.py renders/draft.mp4 --w 960 --h 540 --n 4 --fps 24

# final: 1080p, 60 fps, 8 exposures per frame for motion blur
python3 film.py renders/film.mp4 --w 1920 --h 1080 --n 8
```

Frames are saved one by one. If the render stops, run the same command and it continues where it left off. On an 8 GB MacBook Air M2 the final takes about 0.6 seconds per frame, roughly 25 minutes for all 2,370 frames.

## Clay and wireframe breakdown

This makes the 15 second "how it was built" video: wireframe, then grey clay, then the finished film. At the end time slows down and the camera leaves the walker's head. It uses the finished film frames, so render the 1080p film first.

```bash
python3 breakdown.py render film
python3 breakdown.py render clay
python3 breakdown.py render wire
python3 breakdown.py cut renders/clay.mp4
```

For single frames: `python3 still.py 11.5 20.1 --pass clay` or `--pass wire`.

## Sound

```bash
python3 film.py x --events                                  # every impact in the film, with time and place
node audio/timeline.mjs > build/film/timeline.json          # wind, camera and lights over time
python3 audio/film-sound.py audio/film.wav
bash audio/master.sh renders/film.mp4 audio/film.wav final.mp4
```

The effect recordings are not in this repository. Without them the script still builds the storm and leaves the missing effects silent. To fill them in you have two options:

- Put your own recordings in `audio/sfx/`, using the names listed in `audio/sfx.py`.
- Generate them with your own ElevenLabs account: put `ELEVENLABS_API_KEY=...` in `~/.elevenlabs.env` and run `python3 audio/sfx.py all`. **This spends credits.** New takes will differ from mine, so adjust the cut points in `audio/film-sound.py`.

`python3 audio/bell.py file.wav` measures how much a sound rings like a bell. It is there because the first metal impacts sounded like church bells.

## Make it your own

Everything is a function of film time. There is no hidden state and no clock.

| To change | Edit |
|---|---|
| When things happen, the walking path, where the eyes look, weather, power cuts | `film-script.js` |
| The building, lamps and sun | `scene.mjs`, `station.js`, `fitout.js`, then `./bake.sh` |
| Objects along the road | `dressing.js`, `aftermath.js` |
| What breaks off and where it flies | `flights.js` (who and when), `wreckage.js` (cutting it out of the set), `rigid.js` (wind and collisions) |
| The tornado | `vortex.js`; its path and width are in `funnel` in `film-script.js` |
| Falling snow, drifts, icicles, wind | `blizzard.js`, `snowfield.js`, `cornice.js`, `winter.js` |
| Sky, mountains, forest | `stormsky.js`, `horizon.js`, `forest.js` |
| Sparks and powder | `bursts.js` |
| Lights that fail during the film | `relight.js` (daylight, lamps and neon are baked apart and mixed live) |
| Your own arm and glove | `arm.js`, `blender/sleeve.py`, `blender/arm.py` |
| Cars | `blender/cars.py` |
| Fog, bloom, lens, frost, motion blur | `index.html`, `lens.js`, `resolve.js`, `frost.js`, `shutter.js` |
| Clay and wireframe look, the walker, the final camera move | `clay.js`, `blender/walker.py` |

After changing the building or its lights, bake again. Use `./bake.sh 64 32` for a quick look and `./bake.sh` for the real thing.

## What I learned

- **First-person walking needs 60 fps.** At 24 fps it looked like the video was stuttering. Reducing the hand shake helped as well.
- **Nothing may pass through anything.** The first version of the sign flew through the roof and the whole scene stopped being believable. Now every flying piece is simulated against what is still standing.
- **Synthesized metal hits sound like bells.** Recorded-style effects fixed it.
- **A daytime storm looked better than a night one.** Red neon, yellow signs and fire stand out against grey-blue air.
- **One heavy render at a time.** Two at once on 8 GB made both 3 to 5 times slower.

## Good to know

- Tested only on a MacBook Air M2 with macOS 15, in Chromium. Other systems should work but I have not tried them.
- The repository is about 165 MB, mostly baked light and models.
- The scripts start a local web server that only your own computer can reach, and only while they run.

## Credits

Made by [byraven](https://github.com/byraven).

Uses [three.js](https://github.com/mrdoob/three.js) (MIT). The approach of writing films as short, deterministic code follows [NVlabs/nanolize](https://github.com/NVlabs/nanolize).
