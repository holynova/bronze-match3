# Bronze Match 3 · 路普循环

[简体中文](README.zh-CN.md) · [Source](https://github.com/holynova/bronze-match3) · Local build v0.6.0

Learn the names and uses of Chinese bronzes on a seven-by-seven board. Try matching shallow **盘** basins, then **匜** pouring vessels. Together they wash away a whole column.

[Play the public build v0.3.1](https://bronze-match3.xiaosang.cc/) · [Try the public demo](https://bronze-match3.xiaosang.cc/?demo=fx)

![Wine vessels, bells, drums and food vessels on the second board](assets/screenshot.png)

[The same board in gold](assets/gold.png) · [Watch the guardians and Molten Gold](assets/furnace.mp4) · [Mobile view](assets/mobile.png)

## Chase fire and collect inscriptions

[Play locally](http://localhost:5198/) · [Molten Gold](assets/molten.png) · [Stamped objects in the guide](assets/inscribed.png)

1. Tap **找火** on the fire bar and follow the arrow. Embers travel with the objects. A direct match, a guardian’s attack or a cascade can collect them. **提示** looks for the strongest opening clear.
2. Collect fire again on the next move within four seconds of the board settling to earn one extra ember. Opening the guide or switching tabs pauses the bonus clock. Take as long as you like to plan. Your collected fire stays put.
3. Five embers trigger **熔金**. Each cleared tile earns 15 base points for three moves, up from 10. Excess fire carries over. Try ringing a fully charged bell to double the first clear of two of those moves.
4. Collecting an ember stamps the object carrying it. During **熔金**, direct matches also earn stamps. Stamp all six bronzes in an exhibition for **六器齐铭**. The stamps survive a new game. Only your score determines when you advance.

The design draws on the [successive matches](https://www.pocketgamer.com/treasures-of-montezuma/review/) and [charged scoring bonus](https://strategywiki.org/wiki/The_Treasures_of_Montezuma/Gameplay) in *The Treasures of Montezuma*. Try matching **盘** and then **匜** to wash an ember-bearing **豆** out of the same column and stamp it in the guide.

## Visit twelve exhibitions

[Exhibition picker](assets/exhibits.png) · [Open the local picker after starting Vite](http://localhost:5198/?tour=1) · [All twelve lineups](README.zh-CN.md#十二个主题展)

Each exhibition puts six pieces on the board in three pairs. In **钟鼓齐鸣**, match bells, then drums to sweep a row. **酒礼六器** explores how people served, drank and displayed wine. A score goal advances the exhibition, looping after twelve. Tap the stage badge or exhibition title to jump ahead or revisit a favorite. A manual switch preserves possible moves, active bonds, score, charge and upgrades. Stars come from score goals.

The guide covers sixty bronzes and fittings in eight categories. Filter by water, food, wine, music, weapons, chariot and horse fittings, tools or daily life. Each object links to its playable exhibitions. The groups bring together pieces from different places and eras. The [Chinese guide](README.zh-CN.md#十二个主题展) includes museum references on vessel shapes, instruments and fittings.

## Choose a finish

The board starts in **青铜**, a green patina with worn metallic rims. Choose **吉金** for warm gold and dark recesses. The switch is at the top right on desktop and the bottom left on phones. The bell, upgrades, collection and share card follow your choice. Switching preserves the board, score and active bond.

Look for the twin handles and sun motif on a **盘**, the long spout of an **匜** and the tall stem of a **豆**.

## Meet the guardians

A first match sends a spark to one guardian. Match its family again to call down the Azure Dragon’s flood, the White Tiger’s sweep of sand or the Vermilion Bird’s flames. Tap a guardian to find a move in its family.

Open the guide with **图鉴** and select a bronze. Drag or use the arrow keys to turn it. The game loads twenty views of each piece on demand. Try comparing the spout of the **匜** with the shallow bowl of the **盘**.

## Pair pieces in the first exhibition

Drag a tile into a neighboring square or tap two neighbors. Match at least three identical pieces in a row or column. On your next move, match another piece in that family. You can use the same name twice or switch names for a stronger effect.

| Family | Repeat a name | Switch names |
| --- | --- | --- |
| Water · 盘 匜 | Five cells down a column | Whole column |
| Weapons · 戈 剑 | Five cells along a row | Whole row |
| Food · 豆 鼎 | Five-cell cross | Three-by-three blast |

Each move that activates a bond charges the bell once. Ring it at five charges. For the next two moves, the first clear scores double and switching families adds the bell’s stored effect. Cascades leave your active family intact.

There is no move limit. Reach score targets to earn bronze stars. Upgrades add points while the pairing determines the area cleared.

The game uses Chinese labels. Select a piece to see its pinyin and purpose. **图鉴** opens the illustrated guide to sixty objects. **？** replays the effects without changing your game.

**分享** makes a picture card showing how the two water vessels work together. The QR code opens the game without sharing your saved board.

<img src="assets/qr.png" alt="Scan to open Bronze Match 3" width="148">

## Run locally

Use Node.js 22.12+ and pnpm 10. Start in the repository root.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the address Vite prints. Append `?tour=1` for the exhibition picker, or add `?demo=fx` and tap **播放演示** for a nine-second preview of the guardians, Molten Gold and the bell. Run `pnpm test` for the rules and `pnpm run balance` for simulations. After `pnpm build`, run `pnpm run playtest` and `pnpm run test:fx` with Chrome installed. Append `--webkit` to either command for Playwright WebKit or `--chromium` for the bundled Chromium shell.

## Data and artwork

Progress, finish, effects and sound preferences stay in this browser for this site. Local and public games have separate saves. Reloading preserves embers, remaining Molten Gold moves and stamps. The four-second bonus window expires when you reload. The public site uses Umami for usage statistics. Blender Cycles renders sixty models in each finish, with a still and twenty turntable frames per object. The guardians, scenery and border were made with built-in OpenAI image generation. The game keeps the original lettering and six Sound effects. Web Audio adds drum hits and a sweep of wind to each cast. The game uses system fonts. No open-source license has been specified.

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

The scenes and transparent PNGs go into `../atelier/exhibition/bronze/` and `../atelier/exhibition/gold/`. Use `--finish props` without `--spin` to render the separate props. Blender skips existing PNGs. For a fresh render, add the same `--out DIR` to each Blender invocation after the argument separator, then run `node tools/sprites.mjs DIR`. Without the original paintings, the packer keeps the included guardians, border and scenery. The last command bakes animated flame, foam and dust textures.
