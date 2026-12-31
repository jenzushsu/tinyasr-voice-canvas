# Say It, Make It — TinyASR Voice Canvas

A browser-based canvas powered by TinyASR for **Build in 60**. Say “Add a blue square”, pause, then say “Make it bounce”. Switch to captions to see your words appear in the rhythm you spoke them.

[Open the demo](https://simi.jenjanjam.chatgpt.site/) · [TinyASR](https://github.com/dkaraush/tinyasr) · [Third-party notices](dist/THIRD_PARTY_NOTICES.md)

| Canvas mode · “Spin all” | Caption mode · “Replay my words” |
| :---: | :---: |
| [![Light canvas with a spinning purple square, blue circle and red triangle](docs/tinyasr-shapes-light.jpg)](docs/tinyasr-shapes-light.jpg) | [![Dark canvas showing the typed phrase “Say it, make it.” and replay controls](docs/tinyasr-replay-dark.jpg)](docs/tinyasr-replay-dark.jpg) |

## Try it

1. Choose **Enable voice** (the microphone icon on small screens). The first setup downloads about 36.2 MB for the English model, a WebAssembly runtime and voice activity detection.
2. Choose **Start listening** and grant microphone access. Speak one English command at a time, pausing briefly between commands.
3. Open **?** for editable examples. You can also type commands or tap suggestions without enabling the microphone.

| Try saying | What happens |
| --- | --- |
| Add a blue square | Place a square on the canvas |
| Make it bounce | Animate the newest object |
| Spin it | Add rotation |
| Freeze | Stop motion |
| Draw a red triangle | Add another shape |
| Move the square left | Move the most recent square |
| Bounce all | Animate both shapes |
| Add text Hello | Place the word Hello on the canvas |
| Undo | Restore the previous canvas state |

In **Caption mode**, speak a sentence and say **Replay my words**. The app animates the last 24 words using recognition timestamps. It does not play a recording. Typed phrases use even timing. Say **New phrase** to start over or **Canvas mode** to return to the drawing.

## Run locally

The repository includes all runtime assets. No build, API key or package installation is needed. From the repository root, use Python 3 to start a local static server.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost](http://127.0.0.1:8000/). For deployment, serve the contents of `dist/` over HTTPS with JavaScript module and WebAssembly MIME types. Use a modern browser with WebAssembly SIMD, AudioWorklet, DecompressionStream and the Popover API. Microphone availability depends on browser permissions.

## How it works

- [Audio capture](dist/capture.js) feeds a [worker](dist/engine.js) running TinyASR and Silero VAD. [Voice setup](dist/voice.mjs) loads one compatible WebAssembly build.
- The [command parser](dist/commands.mjs) matches supported English phrases. The [canvas](dist/app.js) applies those actions to [moving objects](dist/physics.mjs) or [captions](dist/words.mjs). Arbitrary drawing requests are unsupported. Recognition errors and long pauses can affect results.
- Audio stays in the browser. The app does not upload or save recordings or transcripts. Hosting providers may log ordinary file requests. The browser stores the theme preference and can cache app files and verified model assets.
- To try offline use, finish setup online and wait for **Offline ready**. Disconnect and reload the same URL in the same browser. Re-enable voice and start listening. Storage limits, cache eviction or clearing site data may require another online setup.
- Open the status panel to see bytes reused, startup time and estimated last voice action latency. This estimate runs from the final word timestamp to command application and excludes screen paint and hardware capture delay.

## Development

Run these checks from the repository root with Node.js 22 or newer. The speech checks also require FFmpeg with the flite filter.

```sh
node --test commands.test.mjs
node check.cjs 'add a blue circle' 'make it bigger'
```

For a local 48 kHz mono WAV, run `node bench.cjs fixture.wav`. Set `REPEAT=1` to append two synthetic commands. The benchmark estimates recognition timing. Compare recognized commands with expected speech before interpreting timing, since missed turns can skew results. Use only trusted audio and local revisions. No recordings are bundled.

After frontend changes, bump the shell cache in [sw.js](dist/sw.js) and the registration version in [storage.mjs](dist/storage.mjs). If replacing models, update the checksums in [assets.js](dist/assets.js), file sizes, both model cache names and the notices.

## Licensing

Original application code © 2026 Jenzus Hsu, released under the [MIT licence](LICENSE). The bundled TinyASR runtime and model are distributed under [Apache 2.0](dist/LICENSE.txt). Silero VAD has its [own MIT licence](dist/Silero-LICENSE.txt). Keep the [third-party notices](dist/THIRD_PARTY_NOTICES.md) and licence files with redistributions.
