# 奶中医 Web / PWA

**国内在线地址（推荐）**：<https://cheerful-condor-d5ffsmrw7c46860e-1587925973.tcloudbaseapp.com/deploy-cloudbase/index.html>（腾讯云 CloudBase 静态网站托管，国内 CDN，首次打开需点一次“确定访问”）

**备用地址**：<https://lmw469.github.io/naizhongyi-web/>（GitHub Pages，`main` 分支根目录）

「奶中医」的网页版（PWA），功能对齐安卓 v2.2（build 13）/ 原生 iOS v2.1（build 12）：

- **练习**：挖空填空（62 题）、易混对比（经络腧穴 22 组 + 中药 16 组，含 5 题对比小测）、中药习题（29 章 / 6467 题，答题卡、收藏、笔记、纠错、解析、易混错题联动、练习设置、本章提要、学习统计）、模拟考试（范围/题型/来源筛选、计时、答题卡、标记、交卷确认、成绩统计、只练本次错题）。
- **复习**：闪卡（牌组筛选、仅重点、忘记/模糊/认识 SRS 间隔）、随机抽背（5/10/20/全部、牌组多选、仅重点）。
- **药典**：中药查询（教材章节、相似药、去复习、口诀、朗读）、快快记（21 章 / 208 组，随机抽一组先回忆再显示口诀、标记掌握、听未掌握/听本章、朗读队列 0.8x/1.0x/1.2x）。
- **我的**：学习报告（总览、考试倒计时、今日任务、7 天趋势、薄弱章节、全部章节）、卡库管理（搜索/编辑/删除）、批量导入、云端同步（与安卓/iOS 共用同一 jsonstorage 注册表与 `nzy-sync-v4` 格式）、护眼背景（相册选图→9:20 取景框内双指缩放/单指拖动/按钮缩放→裁剪 1080×2400 JPEG 本地保存；已有背景可「调整缩放 / 位置」重新取景）、护眼显示双滑块、每日提醒（打开页面时提示）、头像昵称（印章/照片）、大字模式、深色「黑色液态玻璃」主题。
- 数据资产原样复用：`cards.json` 942、`cloze.json` 62、`compare.json` 38、`quiz.json` 29 章 6467 题、`quick.json` 21 章 208 组 839 段。

## 使用（发给同学）

1. iPhone 用 **Safari** 打开网址（微信/QQ 里点右上角「…」→ 在默认浏览器打开）。
2. 点分享按钮 → **添加到主屏幕** → 添加。桌面出现「奶中医」图标，之后点开是全屏 App 体验。
3. 之后有新版本：把页面彻底关掉重新打开即自动最新；也可以让页面一直开着，底部会弹出「发现新版本 · 点此更新」，或在「我的 → 检查更新」里手动刷新。
4. 首次打开需联网加载一次（约 1.7MB 数据），之后离线也能用。

更多说明见 [使用说明.md](使用说明.md)。

## 目录结构

```
index.html            入口（PWA 元数据、脚本加载）
manifest.webmanifest  PWA 清单
sw.js                 Service Worker（离线缓存 + 版本更新）
style.css             浅色星露谷 + 深色液态玻璃主题
core.js               数据加载、全局状态 S、localStorage 持久化、主题
logic.js              业务逻辑（与安卓/鸿蒙/iOS 逐行对应）
ui.js                 渲染入口 + 练习/习题/考试 + 对应浮层
ui-more.js            复习 / 药典 / 我的 + 浮层
main.js               交互动作、TTS、文件处理、Service Worker、初始化
data/*.json           题库数据（与 App 相同）
icons/*.png           PWA 图标（180/192/512）
tests/                本地自测（不进部署快照）
使用说明.md            给同学的图文/步骤说明
```

## 本地预览

任意静态服务器即可（必须通过 HTTP(S) 访问，`file://` 下 `fetch` 与 Service Worker 不可用）：

```powershell
# 用 Python（如已安装）
python -m http.server 8080
# 或 Node
npx serve .
```

然后浏览器打开 `http://127.0.0.1:8080/`。调试深链：`#tab=0..3&mode=0..2&qch=章节下标&dark=1&mine=1..4&herb=quick&showquiz=1&exam=1`。

## 发布 / 更新

本站点是纯静态站点，托管在 **GitHub Pages**：仓库 `lmw469/naizhongyi-web`（public），`main` 分支根目录。

每次发版：

1. 改代码；**把 `sw.js` 里的 `CACHE = 'nzy-web-2.2.0'` 版本号 +1**（例如 `2.2.1`），否则已安装的用户不会拿到新文件。
2. 同步 `manifest.webmanifest` / `index.html`（如名称、图标有变）。
3. 把站点文件推送到 `main`（见下）。
4. 1–2 分钟后 GitHub Pages 生效。老用户下次打开 / 点「检查更新」时会看到「发现新版本 · 点此更新」，点一下即可刷新到新版（Service Worker 走 `SKIP_WAITING`）。

更新脚本 `gh/push_web.ps1`（位于本机工作区 `gh/` 目录，不随站点发布）会只推送站点文件（`index.html`、`sw.js`、`manifest.webmanifest`、`style.css`、`*.js`、`data/`、`icons/`、`README.md`、`使用说明.md`），排除 `tests/`。

## 数据与隐私

- 所有学习数据（进度、错题、收藏、笔记、头像、护眼背景、设置）都保存在**本机浏览器**（`localStorage`），不会自动上传。
- 「我的 → 云端同步」登录后可手动上传/下载备份；账号与安卓/iOS 互通，旧版本数据可互相找回。
  - 网页端上传的卡片状态用 `id=level,isKey,next` 形式（安卓/iOS 的导入逻辑兼容该形式）。
  - 网页端能正确解析安卓/iOS 旧版上传的 `id+level+isKey|next` 形式（卡片 id 以数字结尾时的歧义已修正）。
  - 密码哈希与安卓/iOS 一致（`pwdHashOf`/`pwdHashOld`）。
- 清除 Safari 网站数据 / 卸载主屏幕图标会清空本地数据：**重要记录请定期点一次「上传到云端」**（或导出备份）。
- 拍照头像、护眼背景只在本机处理与保存；护眼背景不会上传云端。

## 浏览器支持与已知限制

- 目标是 iOS Safari（16+）与桌面/安卓 Chrome/Edge。iPhone 上建议用 Safari（第三方浏览器对「添加到主屏幕」和 PWA 支持不完整）。
- **每日提醒**：网页版不能像原生 App 那样在应用关闭时由系统定时弹通知；当前实现为「打开页面时，若已过设定时间且今天未提示则顶部显示提醒条」。
- **朗读**：使用浏览器 `speechSynthesis`（中文语音取决于系统）；iOS 上需要用户先点击/交互才允许发声。
- 离线首次加载需联网；离线时无法云同步/检查更新。
- 国内访问 `github.io` 可能间歇性慢或打不开；如遇到可换托管（Codemagic Static Pages / 自有域名 / 国内对象存储 + CDN 等），站点本身为纯静态，直接搬运即可。

## 本地自测（Windows，无 Node 也可跑）

本机 Node 可通过 Electron 以 Node 模式运行：

```powershell
$env:ELECTRON_RUN_AS_NODE='1'
$exe="$env:LOCALAPPDATA\Programs\DeepSeek Harness\DeepSeek Harness.exe"

# 1) 纯逻辑自测（110 项）
& $exe tests\logic-test.cjs

# 2) 无头 Chrome 端到端自测（116 项，含本地静态服务器、点击、上传、离线、SW 等；需 Chrome 与 tests\fixtures\test-photo.png）
& $exe tests\dom-test.cjs
```

`tests/dom-test.cjs` 会在 `tests/shots/` 生成各页面截图。测试只使用本地静态服务器与本地桩（云同步用内存桩），不会访问真实云账号，也不会上传任何数据。

## 与原生版本的兼容性说明

- 业务逻辑从安卓 `MainActivity.kt` / `TcmUi*.kt` 与原生 iOS `AppStore.swift` / `Store+*.swift` 逐段移植；学习数据的 localStorage 键名与安卓/iOS 使用的键名保持一致（`savedcards`、`wrongbook`、`profile`、`examdate`、`quiznotes` 等）。
- 原生 App 里由系统通知实现的「每日提醒」，在网页版改为打开页面时提示（见上）。
- 网页版新增的健壮性修正：
  1. 护眼背景新增交互式取景：选图后在 9:20 取景框里可双指缩放、单指拖动、鼠标滚轮或按钮缩放，点「完成」才裁剪保存 1080×2400 JPEG；已有背景也能再次调整。原生端同版本也已优化（安卓修复放大无效/拉伸的根因，iOS 补齐缩放按钮与取景框状态兜底）。\n  2. 云端 `cardStates` 上传格式改为 `id=level,isKey,next`，并兼容解析旧 `|` 格式（原生端导入代码里对以数字结尾的卡片 id 存在解析歧义，网页端已修正；安卓/iOS 端读取网页端上传的格式没有问题）。
  3. `parseDay` 严格校验日历日期（拒绝 13 月 / 2 月 30 日这类日期）。
4. Service Worker 更新时在任意页面底部显示「发现新版本 · 点此更新」，并在从后台返回时自动检查更新。

## 2.2（2026-12-30）护眼配色与挖空体验

- **护眼/深色配色**：错题底色从纯黑改为低饱和砖红 `#A2483A`；错误提示文字用柔和珊瑚红 `#EDA391`（浅色用深砖红 `#A8402C`）；错选选项用半透明深砖红底 `rgba(120,60,50,0.88)` + 柔和珊瑚描边 `rgba(217,147,128,0.70)` + 浅珊瑚字 `#FFE7DF`；错选徽章 `#A85041` / `#FFF1EC`。
- **挖空填空**：未作答的 `_____` 与正文同色且不加背景（无视觉色差）；作答后答对绿底白字、答错砖红底珊瑚字；作答后自动平滑滚到底部看答案与解析，切上一题/下一题回到顶部。
- **易混对比小测、中药习题**：错选选项高亮/描边、错选徽章、反馈文字同步以上配色；客观题选项字母在错选时用浅珊瑚色。
- 版本号 `APP_VERSION = '2.2'` / `APP_BUILD = 13`；Service Worker 缓存 `nzy-web-2.2.0`。与鸿蒙 2026-12-30 修复、安卓 2.2 配色保持一致。

## 弱网 / 国内网络优化（2.0.2）

- **首屏更轻**：首屏只等待必需数据（卡片 / 挖空 / 对比 / 快快记，约 0.5MB），从 `data/quiz.json` 开始的 6467 题题库（约 1MB）改为**后台加载**；进入「中药习题 / 学习报告 / 模拟考试」时若题库还没到，会显示加载中，完成后自动重绘，不阻塞其他功能。
- **超时与重试**：每个数据请求带超时（`AbortController`）；约 14 秒拿不到数据会明确提示失败原因并给「重新加载」按钮，不再无限停在“正在载入题库…”。
- **镜像兜底**：数据请求按顺序尝试：本站 `data/*.json` → `cdn.jsdelivr.net` 镜像 → `fastly.jsdelivr.net` 镜像 → `gcore.jsdelivr.net` 镜像；镜像只用于数据 JSON，App 壳与 Service Worker 仍来自本站。
- **Service Worker 导航改为缓存优先**：已访问过的用户弱网/断网也能秒开（后台再刷新 index.html 缓存）；新版本仍通过 `CACHE` 版本号 + “发现新版本 · 点此更新”提示切换。`data/quiz.json` 不再进预缓存（由 App 后台加载时运行时缓存，离线仍可用）。
- **脚本多源兜底**：index.html 内联加载器依次加载 `core.js / logic.js / ui / ui-more / main`，优先本站；任一文件报错或 9 秒无响应就自动换到 `cdn.jsdelivr` → `fastly.jsdelivr` → `gcore.jsdelivr` 镜像源，后续文件沿用可用源。即使 github.io 只有 index.html 能打开，App 仍有机会完整启动。
- **启动看门狗**：index.html 内联一段小脚本，12 秒还没进入界面会显示“载入时间较长…”并列出加载失败的文件名 + 「重新加载」按钮。
- 已知：`github.io` 在国内部分移动网络仍可能整体超时；如果仍打不开，建议改用国内可直连的静态托管（腾讯云 EdgeOne Pages 免费套餐，需微信扫码登录并实名）——Gitee Pages 免费版已于 2024-05 下线，无法使用。
