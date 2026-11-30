# Third-party notices · 第三方组件

The panel embeds the JavaScript glue and WebAssembly runtime from Rive Canvas Advanced. The distributed WASM is byte-identical to the upstream npm package shown below. The package uses Canvas 2D to render the Rive artboard.

面板内置 Rive Canvas Advanced 的 JavaScript 接口和 WebAssembly 运行时。发布包中的 WASM 与下列 npm 包逐字节一致。原生状态机动画由该运行时绘制。

| Component | Source | License text |
| --- | --- | --- |
| Rive Canvas Advanced 2.39.2 | [npm package](https://www.npmjs.com/package/@rive-app/canvas-advanced/v/2.39.2) · [source revision](https://github.com/rive-app/rive-wasm/tree/00efe346b9e20193a290edaf62812f65f7d52972) | [MIT](licenses/Rive-MIT.txt) |
| Rive C++ runtime | [runtime revision](https://github.com/rive-app/rive-runtime/tree/77804e86f121f293fe31f5c51773390e45ba0218) | [MIT](licenses/Rive-runtime-MIT.txt) |
| HarfBuzz | [source](https://github.com/rive-app/harfbuzz/tree/rive_13.1.1) | [Notice](licenses/HarfBuzz.txt) |
| SheenBidi | [source](https://github.com/Tehreer/SheenBidi/tree/v2.6) | [Apache 2.0](licenses/SheenBidi.txt) |
| Yoga | [source](https://github.com/rive-app/yoga/tree/rive_changes_v2_0_1_2_grid) | [MIT](licenses/Yoga.txt) |
| miniaudio | [source](https://github.com/rive-app/miniaudio/tree/rive_changes_5) | [Licenses](licenses/miniaudio.txt) |
| Luau and Lua | [source](https://github.com/luigi-rosso/luau/tree/rive_0_732) | [Luau](licenses/Luau.txt) · [Lua](licenses/Lua.txt) |
| libhydrogen | [source](https://github.com/luigi-rosso/libhydrogen/tree/rive_0_2) | [ISC](licenses/libhydrogen.txt) |
| Skia-derived routines | [upstream imports](https://github.com/rive-app/rive-wasm/tree/00efe346b9e20193a290edaf62812f65f7d52972/wasm/src/skia_imports) | [BSD](licenses/Skia.txt) |
| Emscripten runtime | [source](https://github.com/emscripten-core/emscripten) | [Notices](licenses/Emscripten.txt) |

Runtime SHA-256 · 运行时校验值

```text
b9262d8e23b39d8c6f15fb753ce207ccd4f5008899279d9084b7cb643436346e  rive.wasm
```

The panel requests the Outfit typeface from Google Fonts and falls back to system fonts if unavailable. The ZIPs contain no font files. [Outfit upstream license](https://github.com/google/fonts/blob/main/ofl/outfit/OFL.txt)

Rive and Adobe After Effects are trademarks of their respective owners. Rive2AE Importer is an independent extension.
