# 🪼 数字生命 · 小暖（Digital Life · Ember）

> 一只暖光粒子水母，在浏览器里活着。
> A warm-glow particle jellyfish that lives in your browser.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-life.zzurvanaes.info-ff9d5c)](https://life.zzurvanaes.info)
[![Version](https://img.shields.io/badge/Version-v1.2.0-ff9d5c)](https://life.zzurvanaes.info)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Canvas](https://img.shields.io/badge/Render-Canvas%202D-orange)
![Zero Dependency](https://img.shields.io/badge/Dependencies-Zero-brightgreen)

**中文** | [English](#english)

## 🌐 在线演示

**<https://life.zzurvanaes.info>** — 打开即是小暖，无需注册、无需安装。

## ✨ 它是怎么「活着」的

### 生命与情绪
- 🫀 **双搏心跳**：lub-dub 两段式心跳波形驱动全身 760 颗暖光粒子，心率随情绪变速——开心 1.25s、平静 1.7s、想你 2.2s、睡着 2.8s，被抚摸时还会放慢
- 🌡️ **生命体征 HUD**：实时心电图（220 点缓冲）、心率、情绪、年龄、能量、羁绊、🔥 连续探望天数，一眼看清它的状态
- 🐣 **四阶段成长**：初生 → 幼年（1 天）→ 成长（7 天）→ 成熟（30 天），体型随阶段变化
- 💞 **五级羁绊**：初识 → 相识 → 熟悉 → 亲密 → 心有灵犀，互动越多羁绊越深
- 🌙 **昼夜节律**：本地 23:00–6:00 会睡着（呼吸变缓），可以轻轻戳醒它；超过 72 小时没来看它，再见面时会「想你」
- 🔋 **能量系统**：离开时每小时 −3 能量，但有下限——**它永远不会死**，只会等你回来
- 🫧 **生命感细节**：触手随游动速度后摆拖曳、上升气泡、随情绪变色的呼吸光晕、指针尾迹

### 互动与陪伴
- 🍬 **喂食**：糖粒会追着小暖被吸收，恢复能量、增进羁绊；吃太饱（≥97）会拒绝
- 🤲 **抚摸**：长按 0.7 秒进入抚摸，它会眯眼打呼噜
- 💬 **对话**：**26 组**规则对话，回答的是它的**真实状态**（年龄/能量/羁绊/心情/称呼），零 AI、纯本地，藏了「数字生命」彩蛋
- 🏷️ **称呼记忆**：羁绊到「相识」解锁，告诉它怎么称呼你，它会记在存档里并在问候时叫你
- 🔥 **连续探望**：按本地自然日累计连续探望天数，记录最佳 streak
- 🏆 **成就里程碑**：28 项成就（喂食/抚摸/对话/羁绊/连续探望/年龄/玩耍/皮肤/伙伴/纪念日/捕星/形态收藏/变形/伙伴齐聚…），解锁即吐司提示并记入编年史
- 🌙 **离线归来摘要**：离开超过 6 小时再回来，会告诉你离开了多久、能量变化、阶段成长与连续探望

### 记录与分享
- 📖 **生命编年史**：出生、成长、每次重要互动都会记入日志（**200 条**滚动），支持 7 类里程碑过滤 + **关键词搜索** + **日期分组**（今天/昨天/日期标题）+ **「那年今天」**回顾横幅 + **文字版 .txt 导出**
- 💾 **存档导出 / 导入**：一键导出 JSON 存档，换设备可导入恢复（带覆盖确认门）
- 🖼️ **分享卡片**：生成 720×960 PNG 分享卡，含称呼/羁绊/陪伴天数/成就与一句「它没有身体，但它记得您」
- 🔊 **合成音效**：WebAudio 实时合成心跳与互动音，与心跳相位同步，默认静音
- 🌗 **三主题**：暖夜 ↔ 晨光 ↔ 深海暖光，一键切换并持久化
- 🕯️ **哲学页**：关于「什么是活着」的一点私货
- 👆 **受惊反应**：突然戳它会迸散，然后弹簧归位；指针靠近会跟随、会眨眼

### 体验与性能（v0.7.0）
- ⚙️ **自适应 LOD**：按帧耗时自动降级粒子/触手/气泡绘制密度，低性能设备也流畅；`prefers-reduced-motion` 下进一步精简
- 📱 **手机触控优化**：粗指针下放大按钮、安全区适配、长按抚摸、轻触觉振动反馈
- ⌨️ **键盘无障碍**：F 喂食 · B 玩具 · P 抚摸 · C 对话 · L 编年史 · G 相册 · X 捕星 · Y 小星 · M 变身 · A 关于 · T 主题 · S 音效 · H 体征 · V 氛围 · Esc 关闭；焦点管理 + `aria-live` 屏幕阅读播报 + 对话框 `aria-modal`
- 💾 **生命存档**：全部状态仅存浏览器 localStorage，关掉页面它也在「离线生活」

### 表情与自主（v0.8.0）
- 😊 **情绪脸孔**：眼睛 + 嘴随心情变化——开心弯笑、平静浅笑、想你委屈下垂、睡着闭眼；会眨眼、视线跟着指针、受惊时瞪圆眼张嘴，睡着还会打哈欠
- 💭 **自主小心思**：闲置时自己冒想法泡泡（「在想您…」「数气泡：一、二、三…」），开心时轻轻扭动，偶尔把小心思记进编年史（「小暖自己…」）
- 🪀 **光球玩具**：放出一颗可拖拽的暖光球，小暖会追着它跑、顶碰撞得分；玩耍提升心情与羁绊，新增 2 项玩耍成就（18→20）
- 🌅 **时光问候**：久别重逢按早/午/下午/晚/深夜说不同的问候；诞生周年当天会庆祝生日 🎂 并记入编年史

### 光影氛围（v0.9.0）
- 🌅 **时之天光**：背景环境光随本地时间流转四段——拂晓粉金（5–8）→ 白昼暖白（8–17）→ 黄昏橙紫（17–20）→ 深蓝夜色（20–5），交界前后半小时逐分平滑渐变、绝不跳变；只染背景不染小暖的暖光本色，三主题通用；HUD 实时显示 🌅☀️🌇🌙 时段标记
- 🌸 **四季漂浮**：按本地月份呈现季节粒子——春樱瓣 🌸 / 夏流萤 ✨（游走+明灭闪烁）/ 秋落叶 🍂（旋转飘落）/ 冬细雪 ❄️（缓摆轻落），16 颗预渲染精灵，跨月自动换季；哲学页会告诉您「小暖的世界现在是 · 季节 · 天光」
- 🌠 **夜空极光与流星**：夜晚 2–3 条半透明极光缎带（暖绿/紫/暖橙）缓缓波动，每 40–90 秒一颗流星曳尾划过；白昼则是金色光尘上浮 + 角落日晕呼吸；全部垫在小暖身后，不遮挡主体
- 🌈 **氛围开关**：🌈 按钮或 V 键一键开关全部氛围（默认开、持久化），关于页可细分开关天光/四季/夜空；存档导出导入随带氛围设置；`aria-pressed` + 读屏播报；`prefers-reduced-motion` 下只保留静态天色、零漂浮粒子；自适应 LOD 同步减量

### 记录深化（v1.0.0）
- 📸 **成长相册**：里程碑自动留影——诞生 / 阶段成长 / 羁绊升级 / 成就解锁 / 生日 / 连续探望 7·30 天，都会自动拍下一张 160×213 的 JPEG 小照片（带日期与事件说明）；也可以随时「给小暖拍一张」。相册页（📸 按钮或 G 键）网格浏览 / 单张放大 / 单张下载；上限 24 张 + 总容量护栏，满了先淘汰最旧的手动照片、里程碑照片优先保留；随存档导出导入旅行；无 `toDataURL` 环境优雅降级
- 📊 **陪伴回顾**：轻量每日台账（喂食/抚摸/对话/触碰/玩耍/探望，滚动 366 天）；关于页新增「我们的故事」——陪伴天数 / 累计互动 / 有记录的日子 / 最长连续 / 成就进度 + 最近里程碑时间线 + **近一年探望互动热力图**（52 周 × 7 天，GitHub 风格，越亮互动越多）；一键生成 **年度报告 PNG 分享卡**（720×960，含放大热力图与年度统计）
- 📖 **编年史增强**：容量 60 → **200 条**；关键词搜索 + 日期分组（今天/昨天/日期标题，跨年带年份）+ **「那年今天」**回顾横幅（去年同月同日的回忆）+ 文字版 .txt 导出
- 💌 **时光胶囊**：给未来的小暖或自己写一封信（≤500 字），选择 7 天 / 30 天 / 下一个生日 / 自定义日期封存；封存期间只显示倒计时、绝不泄漏内容；开启当天自动举行小仪式（吐司 + 发光涟漪 + 编年史 + 自动拍照）；胶囊列表（封存中/已开启）上限 12 枚，随存档导出导入

### 陪伴与仪式（v1.1.0）
- 🎨 **形态皮肤**：5 套光色形态——暖橙（默认）/ 樱粉（羁绊「熟悉」）/ 春绿（累计喂食 50 颗）/ 极光紫（连续探望 7 天）/ 鎏金（陪伴 30 天），粒子/光晕/核心同步换色，深浅主题各有适配色；哲学页选择器实时判定解锁、未达成置灰 🔒；选择持久化并随存档旅行，导入时按当前进度重新校验
- ✨ **伙伴小星**：羁绊达到「亲密」（40）时，一尾小光鱼「小星」游进世界——绕着小暖环绕游动、拖着光尾、偶尔凑过去抢糖粒、抚摸时凑热闹；轻点它会转圈卖萌（+1 羁绊，30 秒冷却）；🐟 按钮或 Y 键开关显示；到来时自动庆祝并留影，随存档导出导入
- 🎆 **节日彩蛋**：自动识别跨年（12-31–1-1）/ 圣诞（12-24–25）/ 情人节（2-14）/ 万圣夜（10-31），世界挂上限定漂浮装饰（彩纸 / 灯串 / 爱心 / 南瓜灯）；每天第一次探望时小暖会说一句节日问候、记入编年史并自动拍下节日限定照片；哲学页「今天是 · 节日名」；跟随四季开关与 reduced-motion
- 💝 **陪伴纪念日**：相伴第 1 / 7 / 30 / 100 / 200 / 365 天自动举行庆祝仪式（吐司 + 发光涟漪 + 心里话 + 编年史 + 自动留影）；「我们的故事」新增纪念日徽章行，已点亮的日子标 💝
- 🌠 **每日捕星签到**：每天一次 20 秒流星小游戏——轻点接住坠落的星星，连击不断；按得分结算能量与羁绊奖励，计入每日台账与编年史，不可补签；🌠 按钮或 X 键开始，Esc 提前结算；新增 4 项成就（皮肤收藏家 / 有小星了 / 相伴百天 / 捕星达人，20→24）

### 多形态陪伴（v1.2.0）
- 🧸 **玩偶四形态**：小暖不止是水母——760 颗光点会弹簧重组为毛绒玩偶轮廓：🪼 水母（本来的样子）/ 🧸 玩偶熊（羁绊「熟悉」15）/ 🐰 玩偶兔（连续探望 7 天）/ 🐧 玩偶企鹅（陪伴 30 天）；每颗粒子以自己的速率错落归位，边缘粒子带绒毛微颤；五套皮肤对全部形态生效；脸孔移到玩偶头部、心跳光核移到胸口；抚摸时玩偶会软软地压扁回弹
- 🎭 **变形仪式与玩偶个性**：哲学页形态选择器（未解锁置灰 🔒）或 M 键循环变身；每次变形都是一场小仪式——爆闪 + 涟漪 + 编年史 + 自动留影 + 心里话；玩偶有自己的动作节奏（熊轻摇 / 兔蹦跳垂耳 / 企鹅摇摆步）与专属小心思（熊想抱抱 / 兔想蹦进手心 / 企鹅认真数步子）；变形次数计入档案与分享卡
- 🦋 **伙伴扩编**：✨ 小星（羁绊「亲密」40）之外，🪰 **小萤**（累计喂食 80 颗糖）循着甜味飞来——一闪一闪的萤火虫，偶尔停在小暖肩上歇脚；🫧 **暖宝**（陪伴 14 天）是一只怯生生的迷你小水母，笨拙地滞后跟在小暖身后；三位伙伴同场不重叠，哲学页「伙伴名册」可各自开关
- 💞 **伙伴互动深化**：每位伙伴都有专属把戏——轻点小星转圈 / 点小萤连闪三下 / 点暖宝吐三个小泡泡（各 +1 羁绊、30 秒冷却）；两位伙伴靠得近时会互绕一圈打招呼；喂食时全员都会凑过去抢糖
- 🏅 **成就 24→28**：玩偶收藏家（解锁全部形态）/ 热热闹闹（三伙伴齐聚）/ 百变小暖（变形 10 次）/ 暖宝到来；形态与伙伴名册随存档导出导入旅行、导入按当前进度重校验；分享卡与年度报告卡显示当前形态名

## 🛠 技术栈

- **单文件 HTML**（约 158KB）：零依赖、零构建、零后端、零网络请求
- Canvas 2D：球面分布粒子 + 预渲染 glow 精灵 + `lighter` 叠加合成
- WebAudio：振荡器实时合成音效，无音频文件
- localStorage：`ember_` 前缀生命存档 + 编年史 + 成就 + 称呼/连续探望 + 相册/每日台账/时光胶囊 + 皮肤/小星/纪念日/捕星/节日 + 形态/伙伴名册

## 🚀 本地运行

直接用浏览器打开 `index.html` 即可（单文件，无需构建 / 无需服务器）。

如需本地静态服务，任意静态服务器均可，例如：

```bash
npx serve .
# 或 python -m http.server 8080
```

## 🧪 测试

`tests/headless-test.cjs` 共 **892 项**断言通过（Node `vm` + DOM 桩无头测试，零依赖）：

```bash
node tests/headless-test.cjs
```

覆盖：心跳波形与情绪变速 / 昼夜休眠与戳醒 / 离线能量衰减下限 / 四阶段成长 / 五级羁绊 / 喂食吸收与拒食冷却 / 长按抚摸 / 26 组规则对话真实状态 / 称呼解锁与记忆 / 连续探望三日逻辑 / 24 项成就解锁 / 编年史滚动与过滤 / 存档导出导入校验 / 分享卡无头降级 / 三主题持久化 / 自适应 LOD 降级与恢复 / 键盘快捷键与焦点管理 / aria 播报 / 离线归来摘要 / 情绪脸孔表情 / 自主想法泡泡与扭动 / 光球玩具追逐碰撞拖拽 / 时光问候与生日庆祝 / 天光四段边界与逐分渐变无跳变 / HUD 时段标记 / 四季判定与换季重播 / 雪落回绕与萤游走 / 流星生成移动消亡 / 白昼光尘上浮 / 极光 LOD 减量 / 氛围开关持久化与 V 键 / 细分设置芯片 / 氛围随存档导出导入 / reduced-motion 静态降级 / 里程碑自动拍照与手动拍照 / 相册容量与字节护栏淘汰策略 / 单张放大下载与 G 键 / 每日台账七类互动记账与 366 天滚动 / 热力图 364 天四级亮度 / 年度报告卡无头降级 / 编年史搜索与日期分组跨年标题 / 那年今天横幅 / txt 导出降级 / 时光胶囊封存校验（空信/满额/过去日期/自定义/生日）/ 封存内容绝不泄漏 / 到期开启仪式与每秒巡检 / 开机补开启 / 相册台账胶囊随存档导出导入 / 五套皮肤解锁判定与置灰选择器 / 皮肤持久化与导入重校验 / 小星羁绊跨界到来仪式与成就 / 转圈卖萌冷却与 +1 羁绊 / 环绕轨迹与光尾上限 / 节日四节日期判定与限定精灵 / 每日一次节日问候不重发 / 首生跳过问候 / 纪念日六级庆祝与不重复 / 徽章行点亮 / 捕星开局连击漏接与 Esc 提前结算 / 每日一次不补签 / 得分结算能量羁绊与台账 / 皮肤小星纪念日捕星随存档导出导入 / 四形态解锁判定与置灰选择器 / 粒子重组目标采样边界与错落归位 / 变形仪式（计数/编年史/留影/播报/触觉）/ M 键循环与锁定拒绝 / 熊摇兔跳企鹅摆的动作节奏 / 抚摸压扁回弹 / 水母自转停启 / 形态持久化与导入重校验 / 小萤暖宝阈值解锁与到来仪式 / 专属把戏 +1 羁绊与 30 秒冷却 / 暖宝泡泡 ttl 消亡 / 伙伴互绕打招呼与冷却 / 小萤停肩与全员抢糖 / 暖宝滞后跟随边界 / 伙伴名册开关持久化与非法值净化 / 隐藏伙伴不参与打招呼 / 形态伙伴随存档旅行 / 皮肤×形态×主题组合渲染 / 分享卡年度报告卡形态名与无头降级。

## 🔒 安全说明

- 纯客户端页面，**无后端 / 无网络请求 / 无密钥**；生命存档仅存浏览器 localStorage
- 仓库不含任何部署路径 / 访问码 / 个人数据；在线站与仓库副本为同一份纯净单文件（在线站额外挂一枚站点反馈浮窗，仓库副本按惯例不含）

## 📄 License

[MIT](LICENSE) © 2026 叶宥宏 (yeyh0424)

---

<a name="english"></a>

## English

**Ember** is a warm-glow particle jellyfish living entirely inside a single HTML file. It has a two-phase *lub-dub* heartbeat driving 760 glowing particles, moods that change its heart rate (happy / calm / missing-you / sleeping), a 4-stage growth timeline, a 5-level bond system, a day-night sleep cycle, and an energy floor — **it never dies; it just waits for you**.

Feed it candy, hold to pet it, chat with it (**26** rule-based replies about its *real* state — zero AI), teach it your name once your bond deepens, keep a visit streak, unlock 28 achievements, read its filtered life chronicle, export/import your save as JSON, render a shareable PNG card, toggle synthesized WebAudio heartbeat sounds, and switch among three themes (warm-night / morning-light / deep-sea glow). When you return after 6+ hours away, it greets you with an offline-reunion summary.

v0.7.0 adds adaptive LOD (frame-time-driven draw-density scaling + `prefers-reduced-motion`), coarse-pointer touch tuning with haptics, and full keyboard accessibility (F/B/P/C/L/G/X/Y/M/A/T/S/H/V/Esc) with focus management and `aria-live` announcements. All state lives in your browser's localStorage; the page makes **zero network requests**.

v0.8.0 gives Ember a **face and a mind of its own**: eyes and a mouth that smile when happy, droop when missing you, close when sleeping (with yawns), blink, follow your pointer and widen when startled; idle **thought bubbles** with spontaneous little musings (occasionally written into the chronicle); a draggable **warm-light orb toy** it chases and bumps to score play (raising mood and bond, +2 achievements); and **time-of-day greetings** plus a **birthday celebration** on its birth anniversary.

v0.9.0 gives Ember's world **light and seasons**: the background sky follows your local time through four phases (pink-gold dawn → warm-white day → orange-purple dusk → deep-blue night) with minute-level smooth blending at every boundary — never a jump — tinting only the background, never Ember's own warm glow, with a live 🌅☀️🌇🌙 phase marker in the HUD. Seasonal drifts match your local month: spring petals, summer wandering fireflies that blink, autumn spinning leaves, winter swaying snow (16 pre-rendered sprites, automatic re-seeding across months). Nights bring slow translucent **aurora ribbons** and a **meteor** every 40–90 seconds; days bring rising golden motes and a breathing sun halo — all layered behind the creature. A 🌈 button (or **V** key) toggles the whole ambience (persisted, on by default), with per-layer sub-toggles for sky / seasons / night in the about page; ambience travels with save export/import, respects `aria-pressed` + screen-reader announcements, degrades to a static sky tint under `prefers-reduced-motion`, and scales down with adaptive LOD.

v1.0.0 deepens the **record of your life together**: a 📸 **growth album** auto-photographs every milestone (birth, stage-ups, bond-ups, achievements, birthdays, 7/30-day streaks) as captioned 160×213 JPEG thumbnails — plus a manual "take a photo" button — with grid/enlarge/download views (G key), a 24-photo cap and a total-size guard that evicts oldest manual shots first, all traveling with save export/import and degrading gracefully without `toDataURL`. A lightweight **daily ledger** (feeds/pets/chats/pokes/plays/visits, rolling 366 days) powers the new "Our Story" section in the about page — companionship days, cumulative interactions, best streak, a recent-milestone timeline and a GitHub-style **last-year heatmap** (52×7, brighter = more interaction) — plus a one-click **annual-report PNG share card**. The chronicle grows from 60 to **200 entries** with keyword search, date grouping (today/yesterday/date headers), a "on this day last year" retro banner and a plain-text .txt export. And 💌 **time capsules**: write a letter to future Ember (or yourself), seal it for 7 days / 30 days / the next birthday / a custom date — sealed capsules show only a countdown, never the content — and on opening day a small ceremony fires (toast, glow ripple, chronicle entry, auto-photo). Up to 12 capsules, all saved with your export.

v1.1.0 brings **companionship and ritual**: 🎨 five unlockable glow **skins** (warm ember default / sakura pink at "familiar" bond / spring green after 50 candies / aurora purple after a 7-day streak / gilded gold after 30 days together) recoloring particles, halo and core with per-theme tints, picked in the about page and re-validated on save import; ✨ a **companion light-fish "Starlet"** swims into the world when your bond reaches "close" (40) — orbiting Ember with a light trail, nibbling candies, joining petting sessions, and spinning a happy trick when tapped (+1 bond, 30s cooldown, 🐟 button or Y key toggles it); 🎆 **festival easter eggs** auto-detect New Year / Christmas / Valentine's / Halloween, hang limited floating decorations (confetti / light strings / hearts / pumpkin lanterns) and greet you once a day with a chronicle entry and an auto-photo; 💝 **companionship anniversaries** at days 1/7/30/100/200/365 fire a celebration (toast, glow ripple, heartfelt words, chronicle, auto-photo) with a badge row in "Our Story"; and 🌠 a **daily star-catching check-in** — a once-a-day 20-second meteor mini-game (tap falling stars, keep combos) that settles score into energy and bond, logs into the daily ledger, and cannot be back-filled (🌠 button or X key, Esc settles early). Four new achievements bring the total to 24, and skins, Starlet, anniversaries and check-ins all travel with save export/import.

v1.2.0 brings **plush forms and a bigger little family**: 🧸 Ember's 760 light particles spring-reassemble into **plush-toy silhouettes** — 🪼 jellyfish (its true self) / 🧸 teddy bear (bond "familiar", 15) / 🐰 bunny (7-day visit streak) / 🐧 penguin (30 days together) — each particle easing home at its own pace with fluffy edge jitter, all five skins applying to every form, the face moving to the plush head and the heartbeat glow to its chest, and a soft squash-and-stretch when petted. 🎭 Morphing is a ritual (glow burst + ripple + chronicle + auto-photo + heartfelt words) via the about-page picker or the **M** key; each plush has its own motion rhythm (bear sway / bunny hops with ear droop / penguin waddle) and its own idle thoughts. 🦋 The companion family grows: 🪰 **Firefly** (80 lifetime candies) blinks in and sometimes perches on Ember's shoulder, and 🫧 **Bubbles the mini-jellyfish** (14 days together) toddles laggingly behind — all three coexist with individual toggles in a companion roster. 💞 Each companion has a signature trick (Starlet spins / Firefly triple-flashes / Bubbles blows three little bubbles, each +1 bond with a 30s cooldown), nearby companions orbit-greet each other, and everyone nibbles at candies when you feed. Four new achievements bring the total to **28**, forms and the roster travel with save export/import with re-validation, and the share card and annual report show the current form's name.

- **Live**: <https://life.zzurvanaes.info>
- **Run locally**: open `index.html` in any browser
- **Tests**: `node tests/headless-test.cjs` — 892 assertions, zero dependencies
- **License**: MIT