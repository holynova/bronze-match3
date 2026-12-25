# 路普循环 · 青铜三消

[English](README.md) · [源码](https://github.com/holynova/bronze-match3) · v0.3.1

古人净手时，用匜浇水，用盘承接流水。在七乘七的棋盘上，先消一组盘，下一手再消一组匜，就能冲刷整列。

[开始游戏](https://bronze-match3.xiaosang.cc/) · [观看八秒声光演示](https://bronze-match3.xiaosang.cc/?demo=fx)

![月夜青铜棋盘上，盘消除后点亮水器羁绊](assets/screenshot.png)

[观看实机短片](assets/demo.mp4) · [手机画面](assets/mobile.png)

## 试试同类搭配

拖动棋子或点选相邻两格交换，横竖连起至少三个同名器物。连续两手主动消除同一类器物，就能触发羁绊。

| 器类 | 连消同名 | 换名合璧 |
| --- | --- | --- |
| 水器 · 盘 匜 | 纵向五格 | 整列奔流 |
| 兵器 · 戈 剑 | 横向五格 | 整行横扫 |
| 食器 · 豆 鼎 | 十字五格 | 九宫爆破 |

每手羁绊为编钟蓄一格，满五格可鸣钟。随后两手首轮消除得分翻倍，换类还能叠加钟记住的技能。自动连消保留羁绊。

步数不限。得分达标可领铜星，强化提高加分，范围取决于搭配。界面使用中文。点击棋子可看拼音和用途，「图鉴」收录十一件器物。「？」里的特效演示不影响棋局。

点击「分享」可保存水器搭配图。扫码进入游戏，棋盘与存档不会分享出去。

<img src="assets/qr.png" alt="扫码打开路普循环" width="148">

## 本地运行

使用 Node.js 22.12+ 和 pnpm 10，在仓库根目录运行下列命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开 Vite 输出的地址。`pnpm test` 验证规则，`pnpm run balance` 模拟节奏。安装 Chrome 后先运行 `pnpm build`，再执行 `pnpm run playtest` 和 `pnpm run test:fx`。两条测试命令均可加 `--webkit` 使用 Playwright WebKit。

## 存档与素材

进度和音效设置保存在当前浏览器，正式站与本地试玩各自存档。正式站使用 Umami 统计访问。器物为游戏风格插画，使用 OpenAI 图像生成工具制作。音效由 Sound 生成，文字使用系统字体。项目尚未指定开源许可证。
