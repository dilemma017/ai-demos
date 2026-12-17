# The Peacock Vault

[Download the original 4K60 film](https://github.com/dilemma017/ai-demos/releases/download/the-peacock-vault/The-Peacock-Vault.mp4) · [Read the prompt in English and Hungarian](prompt.txt) · [Browse the source](src/)

[![A jade peacock fans out stained glass feathers with mountains and lakes in the eyespots](preview.jpg)](https://github.com/dilemma017/ai-demos/releases/download/the-peacock-vault/The-Peacock-Vault.mp4)

After the hummingbird in [The Glass Orchard](../the-glass-orchard/), I asked GPT 6.3 Astra for a peacock with a tiny world in each feather. Pause at 0:04.5 and pick a landscape. At 0:06.5 the camera flies toward one of the little suns. On the other side is a glass dome.

## Inside the film

- [vault.cjs](src/vault.cjs) draws the bird and its 48 landscapes in three rows of 21, 16 and 11. The camera moves through a dome built from layers of curved glass. Near the end, its gold ribs trace the outline of the bird again.
- [score.cjs](src/score.cjs) synthesizes the music and motion sounds in stereo at 48 kHz. No external images or samples are needed.
- [color.cjs](src/color.cjs) checks the BT.709 tags. If any are missing, it remuxes the film and checks packet hashes and timestamps before replacing the file.
- [inspect.cjs](src/inspect.cjs) decodes the film and writes three contact sheets, a mono listening copy and a report on motion, frame timing and loudness.

## Run locally

Start in this folder with Node.js 24 and both ffmpeg and ffprobe on PATH. The original build used FFmpeg 9.0.2 with libx264. To generate the score and five stills on the CPU, run

```sh
npm install --no-save --package-lock=false @napi-rs/canvas@0.1.100
node src/score.cjs
node src/vault.cjs 960 0 4.5 6.5 9.2 13.8
```

For a full render, generate the score first, then run

```sh
node src/vault.cjs export
node src/color.cjs
node src/inspect.cjs
```

The renderer writes `src/The-Peacock-Vault.mp4` and refuses to overwrite an existing film. To check the download without rendering it, place the downloaded MP4 in `src/` under that name and run only `node src/inspect.cjs` after installing the dependency. The checker replaces earlier reports in that folder. Canvas and encoder versions can affect the output.

## Original export

3840 × 2160 at 60 fps · 840 frames · 14 seconds · H.264 BT.709 · stereo AAC · 137,417,556 bytes

SHA-256 `0bb0b793e7ec06f55c455c6c99e80d33e3344a39328f38cc681e22031a80eb83`
