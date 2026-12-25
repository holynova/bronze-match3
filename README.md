# Bronze Match 3 · 路普循环

[简体中文](README.zh-CN.md) · [Source](https://github.com/holynova/bronze-match3) · v0.3.1

Learn the names and uses of Chinese bronzes on a seven-by-seven board. Try matching shallow **盘** basins, then **匜** pouring vessels. Together they wash away a whole column.

[Play in your browser](https://bronze-match3.xiaosang.cc/) · [Try the eight-second effects demo](https://bronze-match3.xiaosang.cc/?demo=fx)

![A water vessel match lights up the next move on a moonlit bronze board](assets/screenshot.png)

[Watch the short gameplay recording](assets/demo.mp4) · [Mobile view](assets/mobile.png)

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

Open the address Vite prints. Run `pnpm test` for the rules and `pnpm run balance` for simulations. After `pnpm build`, run `pnpm run playtest` and `pnpm run test:fx` with Chrome installed. Append `--webkit` to either command for Playwright WebKit.

## Data and artwork

Progress and sound preferences stay in this browser for this site. Local and public games have separate saves. The public site uses Umami for usage statistics. The illustrations were made with OpenAI image generation and the sound effects with Sound. The artwork is stylized for play. The game uses system fonts. No open-source license has been specified.
