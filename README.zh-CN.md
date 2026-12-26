# 路普循环 · 青铜三消

[English](README.md) · [源码](https://github.com/holynova/bronze-match3) · 本地版 v0.5.0

在「钟鼓齐鸣」先消一组钟，再消一组铜鼓。两件乐器先后奏响，白虎就会横扫一行。点关卡牌或展名，可随时换到另一个主题展。

[公开版 v0.3.1](https://bronze-match3.xiaosang.cc/) · [观看公开版演示](https://bronze-match3.xiaosang.cc/?demo=fx)

![钟鼓齐鸣展中，消除爵和钟后，青龙和白虎亮起](assets/screenshot.png)

[同一局的吉金画面](assets/gold.png) · [三神演示短片（v0.4.1）](assets/demo.mp4) · [手机画面](assets/mobile.png)

## 十二个主题展

[选展画面](assets/exhibits.png) · [启动后直接选展](http://localhost:5198/?tour=1)

按同名器物凑三消，按同一神像下的两种器物搭配。每展只上六种，得分达标进入下一展，走完十二展后回到第一展。手动换展会按位置替换器物，保留能走的步、积分、蓄力和已点亮的神像。换展本身不发铜星，神像强化在每展都有效。

| 展名 | 青龙 · 纵向 | 白虎 · 横向 | 朱雀 · 爆破 |
| --- | --- | --- | --- |
| 01 开席沃盥 | 盘、匜 | 戈、剑 | 豆、鼎 |
| 02 钟鼓齐鸣 | 爵、觚 | 钟、铜鼓 | 簋、簠 |
| 03 灶上蒸煮 | 盉、鉴 | 匕、俎 | 鬲、甗 |
| 04 悬乐迎宾 | 尊、卣 | 铙、镈 | 盨、敦 |
| 05 酒礼六器 | 觥、觯 | 角、斝 | 方彝、禁 |
| 06 车驾仪仗 | 车軎、车辖 | 矛、钺 | 铎、勾鑃 |
| 07 驰马校兵 | 马衔、马镳 | 戟、剑 | 当卢、节约 |
| 08 秋收归仓 | 罍、瓿 | 铲、斧 | 盂、簋 |
| 09 竹木工坊 | 锛、凿 | 斧、锯 | 削刀、钻 |
| 10 田猎归营 | 壶、卣 | 弩机、镞 | 鼎、俎 |
| 11 市集量米 | 铜镜、带钩 | 铜权、铜量 | 甗、豆 |
| 12 华灯夜宴 | 觥、爵 | 钟、铙 | 铜灯、熏炉 |

打开「图鉴」可查看本展三组搭配，也可按水器、食器、酒器、乐器、兵器、车马器、工具、日用器筛选。点一件器物就能查看拼音和用途，或前往对应展。酒器类包含承托酒器的「禁」，日用器含量衡器。分组依据是游戏中的使用场景，跨越了不同地域与时代。模型的器形和纹饰经过简化。

器形和用途参考[济宁博物馆的青铜器介绍](https://www.jiningmuseum.com/list/article_details.do?articleId=6890)。乐器资料见[中国国家博物馆的编铙](https://www.chnmuseum.cn/zp/zpml/csp/202008/t20200826_247351.shtml)和[故宫博物院的勾鑃](https://www.dpm.org.cn/lemmas/243994.html)。车马配件参考[故宫的车軎](https://www.dpm.org.cn/collection/bronze/233246.html)和[湖北省文旅厅的马具介绍](https://wlt.hubei.gov.cn/bmdt/xydt/202512/t20251226_5842545.shtml)，量衡器参考国博的[铜权](https://www.chnmuseum.cn/zp/zpml/csp/202008/t20200826_247418.shtml)和[铜量](https://www.chnmuseum.cn/zp/zpml/csp/202008/t20200826_247417.shtml)。

## 青铜与吉金

默认使用「青铜」，器身带有斑驳的铜绿，磨亮的边缘露出金属本色。切到「吉金」可以看到暖金色的器身和深色铸纹。开关在桌面右上角，手机上在左下角。随时切换，棋盘、得分和羁绊都会保留。编钟、强化、图鉴和分享图跟随选择。

同一套材质中，靠轮廓找同名器物。盘有双耳和放射纹，匜的一端伸出长流，豆的浅盘下有高柄。

## 三尊守护神

青龙引水冲列，白虎扬沙横扫，朱雀展翼点火。第一手消除后，光点飞向对应的神像。再消同类，神像就会向棋盘出招。点击神像，可以找到这一类的下一步消法。

在「图鉴」里点选器物，左右拖动或用方向键旋转。看一看匜的长流与把手，再转动豆，观察高柄如何托起浅盘。六十种器物和器件各有二十个角度，点开时才加载。

## 试试首展搭配

拖动棋子或点选相邻两格交换，横竖连起至少三个同名器物。连续两手主动消除同一类器物，就能触发羁绊。

| 器类 | 连消同名 | 换名合璧 |
| --- | --- | --- |
| 水器 · 盘 匜 | 纵向五格 | 整列奔流 |
| 兵器 · 戈 剑 | 横向五格 | 整行横扫 |
| 食器 · 豆 鼎 | 十字五格 | 九宫爆破 |

每手羁绊为编钟蓄一格，满五格可鸣钟。随后两手首轮消除得分翻倍，换类还能叠加钟记住的技能。自动连消保留羁绊。

步数不限。得分达标可领铜星，强化提高加分，范围取决于搭配。界面使用中文。点击棋子可看拼音和用途，「图鉴」收录六十种器物与器件。「？」里的特效演示不影响棋局。

点击「分享」可保存水器搭配图。扫码进入游戏，棋盘与存档不会分享出去。

<img src="assets/qr.png" alt="扫码打开路普循环" width="148">

## 本地运行

使用 Node.js 22.12+ 和 pnpm 10，在仓库根目录运行下列命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开 Vite 输出的地址。在地址后加 `?tour=1` 直接打开选展页，或加 `?demo=fx`，点「播放演示」可看约九秒的三神出招和鸣钟合击。`pnpm test` 验证规则，`pnpm run balance` 模拟节奏。安装 Chrome 后先运行 `pnpm build`，再执行 `pnpm run playtest` 和 `pnpm run test:fx`。两条测试命令均可加 `--webkit` 使用 Playwright WebKit，或加 `--chromium` 使用 Playwright Chromium。

## 存档与素材

进度、材质、特效和音效设置保存在当前浏览器，正式站与本地试玩各自存档。正式站使用 Umami 统计访问。器物和道具由 Blender 建模，Cycles 分别渲染两套器物材质，每套包含 60 张主图和 1,200 帧旋转图。纹饰按游戏画面简化。神像、场景和边框由内置 OpenAI 图像生成工具制作。沿用原题字和 Sound 制作的六段音效，Web Audio 合成出招风声和鼓点。文字使用系统字体。项目尚未指定开源许可证。

## 重新渲染

运行游戏只需仓库中的 WebP。重做器物需要 Blender 5、FFmpeg 和 cwebp。以下命令从仓库根目录执行。

```sh
for finish in bronze gold; do
  blender -b -t 6 --python-exit-code 1 -P tools/foundry.py -- --finish "$finish"
  blender -b -t 6 --python-exit-code 1 -P tools/foundry.py -- --finish "$finish" --spin
done
node tools/sprites.mjs
node tools/elements.mjs
```

两个工程和透明 PNG 分别写入 `../atelier/exhibition/bronze/` 和 `../atelier/exhibition/gold/`。可选的 `--finish props` 用于单独渲染道具，无需 `--spin`。脚本会跳过已有 PNG。重渲染时请给每条 Blender 命令加上相同的 `--out 新目录`，再用 `node tools/sprites.mjs 新目录` 打包。没有原画时会保留仓库内的神像、边框和场景。`tools/elements.mjs` 用程序生成火焰、水花与沙尘图集。
