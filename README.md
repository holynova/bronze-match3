# Bronze Match 3 · 路普循环

[简体中文](README.zh-CN.md) · [Source](https://github.com/holynova/bronze-match3) · Local build v0.4.1

Learn the names and uses of Chinese bronzes on a seven-by-seven board. Try matching shallow **盘** basins, then **匜** pouring vessels. Together they wash away a whole column.

[Play the public build v0.3.1](https://bronze-match3.xiaosang.cc/) · [Try the public demo](https://bronze-match3.xiaosang.cc/?demo=fx)

![The Azure Dragon lights up over a bronze board flanked by braziers](assets/screenshot.png)

[The same board in gold](assets/gold.png) · [Gameplay recording](assets/demo.mp4) · [Mobile view](assets/mobile.png)

## Choose a finish

The board starts in **青铜**, a green patina with worn metallic rims. Choose **吉金** for warm gold and dark recesses. The switch is at the top right on desktop and the bottom left on phones. The bell, upgrades, collection and share card follow your choice. Switching preserves the board, score and active bond.

Look for the twin handles and sun motif on a **盘**, the long spout of an **匜** and the tall stem of a **豆**.

## Meet the guardians

A first match sends a spark to one guardian. Match its family again to call down the Azure Dragon’s flood, the White Tiger’s sweep of sand or the Vermilion Bird’s flames. Tap a guardian to find a move in its family.

Open the guide with **图鉴** and select a bronze. Drag or use the arrow keys to turn it. The game loads twenty views of each piece on demand. Try comparing the spout of the **匜** with the shallow bowl of the **盘**.

## Make a pair

Drag a tile into a neighboring square or tap two neighbors. Match at least three identical pieces in a row or column. On your next move, match another piece in that family. You can use the same name twice or switch names for a stronger effect.

| Family | Repeat a name | Switch names |
| --- | --- | --- |
| Water · 盘 匜 | Five cells down a column | Whole column |
| Weapons · 戈 剑 | Five cells along a row | Whole row |
| Food · 豆 鼎 | Five-cell cross | Three-by-three blast |

Each move that activates a bond charges the bell once. Ring it at five charges. For the next two moves, the first clear scores double and switching families adds the bell’s stored effect. Cascades leave your active family intact.

There is no move limit. Reach score targets to earn bronze stars. Upgrades add points while the pairing determines the area cleared.

The game uses Chinese labels. Select a piece to see its pinyin and purpose. **图鉴** opens the illustrated guide to eleven objects. **？** replays the effects without changing your game.

**分享** makes a picture card showing how the two water vessels work together. The QR code opens the game without sharing your saved board.

<img src="assets/qr.png" alt="Scan to open Bronze Match 3" width="148">

## Run locally

Use Node.js 22.12+ and pnpm 10. Start in the repository root.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the address Vite prints. Add `?demo=fx` and tap **播放演示** for a nine-second preview of the guardians and the bell. Run `pnpm test` for the rules and `pnpm run balance` for simulations. After `pnpm build`, run `pnpm run playtest` and `pnpm run test:fx` with Chrome installed. Append `--webkit` to either command for Playwright WebKit or `--chromium` for the bundled Chromium shell.

## Data and artwork

Progress, finish, effects and sound preferences stay in this browser for this site. Local and public games have separate saves. The public site uses Umami for usage statistics. Blender Cycles renders eleven models in each finish, with a still and twenty turntable frames per object. The guardians, scenery and border were made with built-in OpenAI image generation. The game keeps the original lettering and six Sound effects. Web Audio adds a sweep of wind to each cast. The game uses system fonts. No open-source license has been specified.

## Render assets

The game runs directly from the included WebP files. To rebuild them, install Blender 5, FFmpeg and cwebp. Run these commands from the repository root.

```sh
for finish in bronze gold; do
  blender -b -t 6 --python-exit-code 1 -P tools/foundry.py -- --finish "$finish"
  blender -b -t 6 --python-exit-code 1 -P tools/foundry.py -- --finish "$finish" --spin
done
node tools/sprites.mjs
node tools/elements.mjs
```

The scenes and transparent PNGs go into `../atelier/patina/bronze/` and `../atelier/patina/gold/`. Use `--finish props` without `--spin` to render the separate props. Blender skips existing PNGs. For a fresh render, add the same `--out DIR` to each Blender invocation after the argument separator, then run `node tools/sprites.mjs DIR`. Without the original paintings, the packer keeps the included guardians, border and scenery. The last command bakes animated flame, foam and dust textures.
