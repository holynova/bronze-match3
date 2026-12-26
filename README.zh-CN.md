# 路普循环 · 青铜三消

[English](README.md) · [源码](https://github.com/holynova/bronze-match3) · 本地版 v0.4.0

古人净手时，用匜浇水，用盘承接流水。在七乘七的棋盘上，先消一组盘，下一手再消一组匜，就能冲刷整列。

[公开版 v0.3.1](https://bronze-match3.xiaosang.cc/) · [观看公开版演示](https://bronze-match3.xiaosang.cc/?demo=fx)

![黄沙古殿中，消除一组盘后，青龙双眼亮起](assets/screenshot.png)

[观看实机短片](assets/demo.mp4) · [手机画面](assets/mobile.png)

## 三尊守护神

青龙引水冲列，白虎扬沙横扫，朱雀展翼点火。第一手消除后，光点飞向对应的神像。再消同类，神像就会向棋盘出招。点击神像，可以找到这一类的下一步消法。

在「图鉴」里点选器物，左右拖动或用方向键旋转。看一看匜的长流与把手，再转动豆，观察高柄如何托起浅盘。十一件器物都有二十个角度，点开时才加载。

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

打开 Vite 输出的地址。在地址后加 `?demo=fx`，点「播放演示」可看约九秒的三神出招和鸣钟合击。`pnpm test` 验证规则，`pnpm run balance` 模拟节奏。安装 Chrome 后先运行 `pnpm build`，再执行 `pnpm run playtest` 和 `pnpm run test:fx`。两条测试命令均可加 `--webkit` 使用 Playwright WebKit，或加 `--chromium` 使用 Playwright Chromium。

## 存档与素材

进度和音效设置保存在当前浏览器，正式站与本地试玩各自存档。正式站使用 Umami 统计访问。器物和道具由 Blender 建模，Cycles 渲染成二维图，色彩和纹饰为游戏设计。神像、场景和边框由内置 OpenAI 图像生成工具制作。沿用原题字和 Sound 制作的六段音效，Web Audio 合成出招风声。文字使用系统字体。项目尚未指定开源许可证。


## 重新渲染

运行游戏只需仓库中的 WebP。重做器物需要 Blender 5、FFmpeg 和 cwebp。以下命令从仓库根目录执行。

```sh
blender -b -t 6 --python-exit-code 1 -P tools/foundry.py
blender -b -t 6 --python-exit-code 1 -P tools/foundry.py -- --spin
node tools/sprites.mjs
node tools/elements.mjs
```

建模脚本在 `../atelier/sanctum/` 写入 Blender 工程和透明 PNG。已有同名渲染帧会被跳过。修改模型后，可用 `--out` 指定新目录，再用 `node tools/sprites.mjs 新目录` 打包。没有原画时会保留仓库内的神像、边框和场景。`tools/elements.mjs` 用程序生成火焰、水花与沙尘图集。
