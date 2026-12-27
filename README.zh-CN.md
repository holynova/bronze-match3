# 青铜三消

[English](README.md) · [源码](https://github.com/holynova/bronze-match3) · 本地版 v0.10.1

在「钟鼓齐鸣」先消一组钟，再消一组铜鼓。两件乐器先后奏响，白虎就会横扫一行。点关卡牌或展名，可随时换到另一个主题展。

[公开版](https://bronze-match3.xiaosang.cc/) · [观看公开版演示](https://bronze-match3.xiaosang.cc/?demo=fx)

![开席沃盥展中的六种青铜器与彩色底板](assets/screenshot.png)

[手机画面](assets/mobile.png) · [显示器名](assets/labels.png) · [本机三神演示](http://localhost:5198/?demo=fx) · [旧版 v0.7.0 实机短片](assets/bronze-match3.mp4)

## 先试一局

[本机试玩](http://localhost:5198/) · [熔金画面](assets/molten.png) · [留铭图鉴](assets/inscribed.png)

1. **找火**　点棋盘下方的火种条，按箭头交换。直接消除、神兽扫过或掉落连消都能收火。火种跟着器物移动。点「提示」则优先找首轮得分高的走法。
2. **追火**　收火后，从棋盘落稳开始算，4 秒内的下一手再收火就多得一颗。看图鉴、打开菜单或切到后台会暂停。等多久都能继续玩，超时只错过这一颗奖励。
3. **熔金**　集满五颗，接下来三手每枚基础分从 10 提到 15，多收的火种留到下一轮。若编钟也已蓄满，试着这时敲响它，让其中两手的首轮消除翻倍。
4. **留铭**　带火种的器物被消除就会盖上铭印。熔金期间，主动匹配的器物也能留铭。集齐一展六件可点亮「六器齐铭」，重新开局也保留。留铭不影响按分数过关。

这一版借鉴《蒙特祖玛的宝藏》的[连续同色消除](https://www.pocketgamer.com/treasures-of-montezuma/review/)和[蓄满后集中得分](https://strategywiki.org/wiki/The_Treasures_of_Montezuma/Gameplay)。在这里，你可以先用盘点亮青龙，再用匜冲走同列带火种的豆，一次完成合璧、收火和留铭。

## 十二个主题展

[选展画面](assets/exhibits.png) · [启动后直接选展](http://localhost:5198/?tour=1)

按同名器物凑三消，按同一只神兽守护的两种器物搭配。每展只上六种，得分达标进入下一展，走完十二展后回到第一展。手动换展会按位置替换器物，保留可行的交换和得分，神兽连击和鸣钟重新开始。换展本身不发铜星，神兽强化在每展都有效。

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

## 认器形，看底板

棋盘和图鉴中的器物都保留铜绿。每展有六种底色，三消要找同色同名的器物。圆形属于青龙，圆角菱形属于白虎，圆角方形属于朱雀。连续两手主动消除相同形状的棋子，就能触发羁绊。同一件器物换展后底色不变，形状跟随当前神兽。旧存档保留棋局与进度。

点一下棋子，棋盘下方就会出现器名、拼音和用途。想在每枚棋子上都看到器名，可以打开右上角设置里的「在棋盘上显示器名」。

## 听器名

消除时会朗读器名。右上角设置中可以分别开关朗读、音效与粒子特效。每次有效交换只读一个器名。两枚棋子都成线时，优先读先点选或拖动的那枚。只有另一枚成线时，就读另一枚。掉落连消和神兽扫到的器物只播放消除音效。想再听一次，打开「图鉴」，点器物详情里的拼音。

## 交换与换盘

- 只能交换上下左右相邻的两枚棋子，且其中至少一枚必须在新位置连成横排或竖排的三枚以上同名器物。无效操作只在原地闪框提示。提示和实际交换使用同一套判定。参考 [PopCap 的交换规则](https://static-www.ec.popcap.com/support.popcap.com/sites/support.popcap.com/files/BEJ3_11_00983_DS_Manual.pdf#page=6)和 [Catlike Coding 的棋盘校验](https://catlikecoding.com/unity/tutorials/prototypes/match-3/)。
- 新盘不会自动三消，六种器物各有可行的消法。连消结算时暂停输入。落稳后如果没有合法交换，系统会提示并[自动重排](https://ayzastudio.com/blog/how-to-make-a-match-3-game/)，保留神兽连击与鸣钟。
- 主动换盘、换展或过关会结束神兽连击、鸣钟蓄力及加倍、追火机会。已得分数、强化、火种、熔金剩余手数和铭印保留。这样在上一展消「盘」不会让下一展的「爵」触发整列消除。

## 神兽怎么出招？

[看本关例子](http://localhost:5198/?guardian=1) · [两手示意图](assets/guardian.png) · [点亮后的棋盘](assets/next.png)

**第一手点亮，下一手再消同一只神兽守护的器物，它就自动出招。** 看底色找同名器物，看底板形状找同一只神兽。每手都要把至少三个同名器物横着或竖着连起来，盘和匜不能混着凑。

首关先消三个盘点亮青龙。下一手再消三个盘，青龙竖消 5 格。改消三个匜，青龙清掉整列，还多得 40 分。继续消这组，每手都能出招。改消三个戈，就从点亮白虎开始。无效交换和掉落连消都不算一手。

点神兽头像或棋盘下的消法，就能看到交换箭头和清除范围。看提示不会走棋。点「看例子」或「下一手」旁的问号，可以切换三只神兽，查看本关器物和两种出招范围。

在「图鉴」里点选器物，左右拖动或用方向键旋转。看一看匜的长流与把手，再转动豆，观察高柄如何托起浅盘。六十种器物和器件各有二十个角度，点开时才加载。

## 试试首展搭配

下面每一行都是一组，下一手换成同组另一种器物会多得 40 分。

| 神兽与首关器物 | 再消同名器物 | 改消同组另一种 |
| --- | --- | --- |
| 青龙 · 盘、匜 | 竖消 5 格 | 清整列 |
| 白虎 · 戈、剑 | 横消 5 格 | 清整行 |
| 朱雀 · 豆、鼎 | 十字 5 格 | 炸开 3×3 |

有神兽出招的每一手为编钟蓄一格，满五格可鸣钟。随后两手首轮消除得分翻倍，换类还能叠加钟记住的技能。自动连消保留羁绊。

步数不限。得分达标可领铜星，强化提高加分，范围取决于搭配。界面使用中文。点击棋子可看拼音和用途，「图鉴」收录六十种器物与器件。点顶部「演示」可以观看三神出招，不影响棋局。

点击「分享」可保存水器搭配图。扫码进入游戏，棋盘与存档不会分享出去。

<img src="assets/qr.png" alt="扫码打开青铜三消" width="148">

## 本地运行

使用 Node.js 22.12+ 和 pnpm 10，在仓库根目录运行下列命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开 Vite 输出的地址。加 `?guardian=1` 可直接看当前主题展的出招示例。加 `?tour=1` 直接打开选展页，或加 `?demo=fx`，点「播放演示」可看约九秒的三神出招、熔金和鸣钟合击。`pnpm test` 验证规则，`pnpm run balance` 模拟节奏。安装 Chrome 后先运行 `pnpm build`，再执行 `pnpm run playtest` 和 `pnpm run test:fx`。两条测试命令均可加 `--webkit` 使用 Playwright WebKit，或加 `--chromium` 使用 Playwright Chromium。

构建后，运行 `node tools/performance.mjs dist 3`，用固定棋局分别测量静置、普通消除和三神演示。`cpu` 是 Chromium 页面主线程累计耗时（毫秒），不含绘图工作线程和 GPU。加上 `both processes` 参数可同时测量浏览器各进程的合计 CPU 耗时。另用 `node tools/performance.mjs dist 1 both frames` 采样特效期间的动画帧回调间隔。对比版本时请在同一台机器上依次运行。

## 存档与素材

进度、器名显示、朗读、特效和音效设置保存在当前浏览器，正式站与本地试玩各自存档。刷新后火种、熔金余下手数和铭印都保留，4 秒追火机会随页面关闭结束。正式站使用 Umami 统计访问。器物和道具由 Blender 建模，Cycles 分别渲染两套器物材质，每套包含 60 张主图和 1,200 帧旋转图。纹饰按游戏画面简化。神兽、场景、边框和新版题字由内置 OpenAI 图像生成工具制作。沿用 Sound 制作的六段音效，Web Audio 合成出招风声和鼓点。文字使用系统字体。项目代码尚未指定开源许可证。

器名使用 Chen Wang 和 Hugo Pierre Lopez 的 [Audio-CMN](https://github.com/hugolpz/audio-cmn) 普通话音节录音。剪辑、调速和拼接后的音频沿用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)，详见[录音署名](public/sound/credits.txt)。需要重建时，安装 FFmpeg，运行 `node tools/names.mjs <Audio-CMN 的 64k/syllabs 目录>`。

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

两个工程和透明 PNG 分别写入 `../atelier/exhibition/bronze/` 和 `../atelier/exhibition/gold/`。可选的 `--finish props` 用于单独渲染道具，无需 `--spin`。脚本会跳过已有 PNG。重渲染时请给每条 Blender 命令加上相同的 `--out 新目录`，再用 `node tools/sprites.mjs 新目录` 打包。没有原画时会保留仓库内的神兽、边框和场景。`tools/elements.mjs` 用程序生成火焰、水花与沙尘图集。三种底板由 `style.css` 绘制。
