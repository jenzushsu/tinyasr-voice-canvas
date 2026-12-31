# Third-party notices

The MIT licence at the repository root covers the original Say It, Make It code. These bundled files keep their upstream licences.

## TinyASR runtime and model — Apache License 2.0

- [TinyASR source at the bundled revision](https://github.com/dkaraush/tinyasr/tree/c2e03f26442ab2e4b9e14c3919a85eede2f86d84)
- [Model collection and documentation](https://huggingface.co/TelegramMessenger/TinyASR)
- [Apache License 2.0](LICENSE.txt)

The browser uses one of two single-threaded WebAssembly builds, `tinyasr.wasm` and `tinyasr-relaxed.wasm`. The compressed model file `en-ru-uk.tzf.gz` was split at 9,000,000-byte intervals for hosting. Concatenate `en0.bin`, `en1.bin`, `en2.bin` and `en3.bin` in order to restore the compressed file. The app selects English. The JavaScript integration is specific to this project.

## Silero Voice Activity Detector — MIT

Copyright (c) 2020-present Silero Team

- [Silero VAD](https://github.com/snakers4/silero-vad)
- [MIT licence and copyright notice](Silero-LICENSE.txt)

The compressed detector distributed with the TinyASR assets is packaged here as `vad.bin`. It helps identify speech in the incoming audio.
