# Bronze Match 3 · 青铜三消

[简体中文](README.zh-CN.md) · [Source](https://github.com/holynova/bronze-match3) · Local build v0.11.0

Learn the names and uses of Chinese bronzes on a seven-by-seven board. Try matching shallow **盘** basins, then **匜** pouring vessels. The Azure Dragon collects a nearby ember, and the pairing earns 40 extra points.

[Play the public build](https://bronze-match3.xiaosang.cc/) · [Try the public demo](https://bronze-match3.xiaosang.cc/?demo=fx)

![Six bronze pieces on shaped backings in the first exhibition](assets/screenshot.png)

[Mobile view](assets/mobile.png) · [Name labels](assets/labels.png) · [Local effects demo](http://localhost:5198/?demo=fx) · [Earlier v0.7.0 video](assets/bronze-match3.mp4)

## Chase fire and collect inscriptions

[Play locally](http://localhost:5198/) · [Molten Gold](assets/molten.png) · [Stamped objects in the guide](assets/inscribed.png)

1. Tap **找火** on the fire bar and follow the arrow. Embers travel with the objects. A direct match, a guardian’s attack or a cascade can collect them. **提示** looks for the strongest opening clear.
2. Collect fire again on the next move within four seconds of the board settling to earn one extra ember. Opening the guide or switching tabs pauses the bonus clock. Take as long as you like to plan. Your collected fire stays put.
3. Five embers trigger **熔金**. Each cleared tile earns 15 base points for three moves, up from 10. Excess fire carries over. Try ringing a fully charged bell to double the first clear of two of those moves.
4. Collecting an ember stamps the object carrying it. During **熔金**, direct matches also earn stamps. Stamp all six bronzes in an exhibition for **六器齐铭**. The stamps survive a new game. Only your score determines when you advance.

The design draws on the [successive matches](https://www.pocketgamer.com/treasures-of-montezuma/review/) and [charged scoring bonus](https://strategywiki.org/wiki/The_Treasures_of_Montezuma/Gameplay) in *The Treasures of Montezuma*. Try matching **盘** and then **匜** to draw the closest remaining ember off a bronze. The bronze stays on the board and earns a stamp in the guide.

## Visit twelve exhibitions

[Exhibition picker](assets/exhibits.png) · [Open the local picker after starting Vite](http://localhost:5198/?tour=1) · [All twelve lineups](README.zh-CN.md#十二个主题展)

Each exhibition puts six pieces on the board in three pairs. In **钟鼓齐鸣**, match bells, then drums to sweep five tiles in a row. **酒礼六器** explores how people served, drank and displayed wine. A score goal advances the exhibition, looping after twelve. Tap the stage badge or exhibition title to jump ahead or revisit a favorite. A manual switch preserves legal moves, score and upgrades. The guardian chain and bell reset. Stars come from score goals.

The guide covers sixty bronzes and fittings in eight categories. Filter by water, food, wine, music, weapons, chariot and horse fittings, tools or daily life. Each object links to its playable exhibitions. The groups bring together pieces from different places and eras. The [Chinese guide](README.zh-CN.md#十二个主题展) includes museum references on vessel shapes, instruments and fittings.

## Recognize each bronze

Every bronze keeps its green patina on the board and in the guide. Match three identical bronzes by color. Shape shows which guardian will respond. The Azure Dragon uses circles, the White Tiger uses rounded diamonds and the Vermilion Bird uses rounded squares. Match the same shape on two consecutive moves to activate a bond. Each bronze keeps its color across exhibitions, and its shape follows its guardian. Older saves retain the current board and progress.

Select a piece to read its name, pinyin and purpose. Open the settings at the top right and turn on **在棋盘上显示器名** to label all pieces.

## Hear each name

The top-right settings menu has independent switches for spoken names, sound and particle effects. Each valid swap announces one bronze. If both pieces form matches, you hear the one you dragged or selected first. If only the other piece matches, you hear its name. Cascades and guardian sweeps keep their sound effects without extra announcements. Select an object in **图鉴** and tap its pinyin to hear it again.

## Swaps and fresh boards

- Swap two horizontal or vertical neighbors. At least one must land in a row or column of three or more identical pieces. An invalid attempt flashes in place. Hints and swaps share one rule. See [PopCap’s swap rules](https://static-www.ec.popcap.com/support.popcap.com/sites/support.popcap.com/files/BEJ3_11_00983_DS_Manual.pdf#page=6) and [Catlike Coding’s match checks](https://catlikecoding.com/unity/tutorials/prototypes/match-3/).
- A fresh board has no existing matches and offers a move for all six pieces. Input pauses during cascades. If no move remains, the game announces an [automatic reshuffle](https://ayzastudio.com/blog/how-to-make-a-match-3-game/) and keeps the active chain and bell.
- Choosing a fresh board, switching exhibitions or reaching a new stage resets the guardian chain, bell charge, active score multipliers and four-second bonus window. You keep your score, upgrades, collected fire, remaining Molten Gold moves and inscriptions.

## Meet the guardians

[Open the local tutorial](http://localhost:5198/?guardian=1) · [Two-move example](assets/guardian.png) · [Next-move choices](assets/next.png)

Your first match lights one eye. Match the same backing shape on your next turn and both eyes light up as the guardian casts its skill. Each match needs at least three identical pieces.

In the first exhibition, match three **盘** to wake the Azure Dragon. Try one of these follow-ups.

- Match three more **盘** to collect an ember and earn 20 points for the cast.
- Match three **匜** for the same skill, 40 extra points and a note on how the two vessels worked together.
- Match three **戈** to switch to the White Tiger. The dragon goes dark and one of the tiger’s eyes lights up.

Each guardian resets after casting. Cascades and invalid swaps do not count as turns. Tap a portrait or a suggested bronze below the board to preview the swap, cleared tiles and any ember the dragon will collect. Tap **看例子** or the question mark to see examples for the current exhibition.

Open the guide with **图鉴** and select a bronze. Drag or use the arrow keys to turn it. The game loads twenty views of each piece on demand. Try comparing the spout of the **匜** with the shallow bowl of the **盘**.

## Guardian upgrades and the bell

There is no move limit. Each score goal earns a bronze star. The first upgrade costs one star per guardian and the second costs three more.

| Guardian and first exhibition pair | Level 1 | Level 2 | Level 3 |
| --- | --- | --- | --- |
| Azure Dragon · 盘 匜 | Collect one extra ember | One ember and 20 extra points | Two embers and 20 extra points |
| White Tiger · 戈 剑 | Sweep five tiles in a row | Six tiles | Whole row |
| Vermilion Bird · 豆 鼎 | Next opening clear ×1.5 | Next opening clear ×2 | Next two opening clears ×1.5 each |

The dragon takes the closest remaining embers. Each missing ember converts to 20 points. The tiger sweeps inward at the edges. Overlapping tiles count once. The bird boosts the first clear of each affected move. Cascades keep their usual multipliers.

Each move with a cast charges the bell once. Ring it at five charges to activate a skill on every match for two moves. Each opening clear earns double points, which stack with the bird’s multiplier. Matching a different group also calls in the guardian that filled the fifth charge.

The game uses Chinese labels. Select a piece to see its pinyin and purpose. **图鉴** opens the illustrated guide to sixty objects. **演示** replays the effects without changing your game.

**分享** makes a picture card showing how the two water vessels work together. The QR code opens the game without sharing your saved board.

<img src="assets/qr.png" alt="Scan to open Bronze Match 3" width="148">

## Run locally

Use Node.js 22.12+ and pnpm 10. Start in the repository root.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the address Vite prints. Add `?guardian=1` to open the current exhibition’s guardian guide. Append `?tour=1` for the exhibition picker, or add `?demo=fx` and tap **播放演示** for a 14-second, seven-move example that starts with the dragon and ends with the bell. Run `pnpm test` for the rules and `pnpm run balance` for simulations. After `pnpm build`, run `pnpm run playtest` and `pnpm run test:fx` with Chrome installed. Append `--webkit` to either command for Playwright WebKit or `--chromium` for the bundled Chromium shell.

After building, run `node tools/performance.mjs dist 3` to measure idle time, a match and the guardian demo on a seeded board. The `cpu` field reports Chromium page main-thread time in milliseconds, excluding worker and GPU work. Append `both processes` to also measure CPU time across browser processes. Run `node tools/performance.mjs dist 1 both frames` separately to sample animation callback intervals while effects play. Compare builds sequentially on the same machine.

## Data and artwork

Progress, name labels, speech, effects and sound preferences stay in this browser for this site. Local and public games have separate saves. Reloading preserves embers, remaining Molten Gold moves and stamps. The four-second bonus window expires when you reload. The public site uses Umami for usage statistics. Blender Cycles renders sixty models in each finish, with a still and twenty turntable frames per object. The guardians, scenery, border and new lettering were made with built-in OpenAI image generation. Sound provided six effects. Web Audio adds drum hits and a sweep of wind to each cast. The game uses system fonts. The code has no specified open-source license.

The names use Mandarin syllables recorded for [Audio-CMN](https://github.com/hugolpz/audio-cmn) by Chen Wang and Hugo Pierre Lopez. The edited audio retains the [CC BY-SA 4.0 license](https://creativecommons.org/licenses/by-sa/4.0/). See [recording credits](public/sound/credits.txt). To rebuild the clips and timing index, install FFmpeg and run `node tools/names.mjs /path/to/audio-cmn/64k/syllabs`.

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

The scenes and transparent PNGs go into `../atelier/exhibition/bronze/` and `../atelier/exhibition/gold/`. Use `--finish props` without `--spin` to render the separate props. Blender skips existing PNGs. For a fresh render, add the same `--out DIR` to each Blender invocation after the argument separator, then run `node tools/sprites.mjs DIR`. Without the original paintings, the packer keeps the included guardians, border and scenery. The last command bakes animated flame, foam and dust textures. The three backing shapes are drawn in `style.css`.
