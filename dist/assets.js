// Probe i8x16.relaxed_swizzle locally so we fetch and cache just one compatible runtime.
const relaxedSIMD=typeof WebAssembly!=='undefined' && WebAssembly.validate(new Uint8Array([
  0,97,115,109,1,0,0,0,1,6,1,96,1,123,1,123,3,2,1,0,10,11,1,9,0,32,0,32,0,253,128,2,11
]))
self.voiceAssets={
  ...(relaxedSIMD?{'tinyasr-relaxed.wasm':'02f5b68c069a71596817992adfdfeb1657e979b39fdb9463c48ecbef7acf1e1d'}:
      {'tinyasr.wasm':'feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7'}),
  "vad.bin": "4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13",
  "en0.bin": "b8486844cc209fa57a0de33f6d7451b1ef73d021b75858d4dbd16739d92fe9a1",
  "en1.bin": "f149148e7abdb8349299b0532bd86fb8c2663bcaa7079238a95df21c6e7b26a1",
  "en2.bin": "f0eca6bc8f068b779f1c9e24f0265fba7b5108e3dad64c33195d58e7dbe4a85a",
  "en3.bin": "66bff164d7c5a7abb7e9bf94c0dce44cdb8c4247b4871f1941c160a388854c2d"
}
