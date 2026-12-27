# PLEX 数字教材 · 从页边推理到课堂协作

[P45–P54 后续更新](../p45-54/README.md) · [产品介绍](../PLEX-Genius-Product-Guide.md) · [配套平台技术说明](https://github.com/yeniwu46-max/plex/blob/0a73f0508f5588c3361bbf6d952ce9df0238c77a/docs/2026-12-27-ebook-live.md)

本轮基于教材主线 `b24a340` 和本机配套 Flask 平台开发。原始教材、封面和图文定位继续作为阅读依据，新增练习、推演和研究记录由主题层提供。两个仓库需要配套使用。

## 先体验一条完整路线

1. 用学生账号登录，在书页顶栏选择「研究台」。左侧可选章节，右侧是研究工具。打开第 6 站「消失的十一号」，点「进入正文实验」。
2. 直接清空 6 号，发出探测器并前进一格。留意船还在原位，查找却提前停止。拖动页边再往回收，确认仍停在第 3 步。
3. 点实验左上的研究台或双击场景空白处进入「立体观察」。旋转视角、切换俯视和拖动折页滑块。关闭后请小 E 演示，两条探测路线会同时走过原来的泊位。写一条批注，再换一题。
4. 回到第 4 章「链表」打开页边实验。先移动站点，再断开或重接 next，比较从 A 出发的实际路径。可用手写笔或鼠标画出预测，将手迹送到本节随手黑板。
5. 在第 11 章实验的「研究台」带入 Python，修改比较符号后重新运行，检查前后两次输出。可以把程序主动保存到个人档案。
6. 从星图进入星际救援。先按时限调度，再对比回溯搜索的策略，记录哪些人因航线或货舱限制未能及时获救。
7. 进入研究档案，选择全部章节或单章，按记录类型筛选，写下结论，下载 HTML 作品集或通过浏览器打印为 PDF。分享前检查是否含有个人信息、板书和问答内容。

## 实现与范围

| 阶段 | 实现位置 | 行为与限制 |
| --- | --- | --- |
| P35 机械立体书 | `paper/PaperStage.vue`、`hinges.ts`、`orrery.ts`、`page-drag.ts` | 页边跟随 PageFlip 和章节边界的拖动量。后景、平台、前景依次收拢。约瑟夫环、哈希、搜索树、N 皇后、背包装舱五站有独立 WebGL 观察台，复制实验状态，俯视、缩放、转向均不写入原实验。轻量模式保留平面观察。 |
| P36 页边探究 | `fieldbook/plates.ts`、`examples*.ts`、`Leaf.vue`、`Station.vue`、`Ink.vue` | 清单有 148 个条目。其中 120 个章节条目挂入页边实验，69 个核心知识小节有独立三步例题。章节导语、小结和练习按章节复用知识点，另配约瑟夫环、序、参考文献等例题。保留专用单元交互。新内容用独立锚点，连续模式按 `.study-body` 查找正文。 |
| P37 小 E 导师 | `fieldbook/tutorial.ts`、`tutoring.ts`、`Tutor.vue` | 五站从实验模型推导演示。哈希对照基于同样容量和初始键重跑清空与标记。重复清空作为对照观察，避免错误计分。学生可暂停、批注、提问、反过来讲解。变式题由本地参数规则产生并判分。个人模型与平台流式接口沿用原链路。超时提供明确标记的本地提示，可主动重试。 |
| P38 Python 研究室 | `studio/` | 约瑟夫环、搜索树、二分、排序、N 皇后。学生调整图形输入后更新程序，或运行修改的 Python 查看轨迹。Worker 中执行受限子集，先运行再根据轨迹逐步回放，支持断点、回退和代码存档。原章实验保留在原处。 |
| P39 失落的轨道 | `world/orbit.ts`、`progress.ts`、`OrbitWorld.vue` | 序幕、15 章、终章共 17 站。实际完成事件恢复星港、装备和航线，阅读不依赖通关。 |
| P40 星际救援 | `world/mission.ts`、`RescueTable.vue` | 双船、三颗星球和航路事件，结合优先级、哈希、整件背包、路线和回溯。相同约束下比较策略。首个测试场景回溯救出 22 人，时限优先 21 人，人数优先 17 人。数字来自游戏模拟。 |
| P41 实时课堂 | `gate/Classroom.vue`、`classroom/`、平台 `backend/app/routes/ebook_classroom.py` | 教师从管理端发起所属班级课堂，学生从研究台加入。支持跟随页面、暂停、独立探索、先预测再揭晓、双人调度和主动分享。学生视图在公布前隐藏分布。通过轮询同步，扫码要求学生设备可访问教材网址。 |
| P42 自适应阅读 | `fieldbook/hub.ts`、`FieldDesk.vue` | 探索提供先导图，标准逐步展示，研究优先预测与举证。根据最近至多六次可判断的章内记录推荐，保留学生手动选择。原文始终可读。跨次回顾须开启，48 小时后在研究台提示尚未复查的章节。 |
| P43 研究档案 | `fieldbook/archive.ts`、`Ledger.vue` | 汇集初始预测、偏差、复盘、迁移、代码、笔记、手迹和救援记录。保留最近 700 条研究记录、60 份主动保存的代码作品。未发送文本和未保存的手写草稿按账号暂存在本标签页。 |
| P44 离线、同步与验证 | `travel/`、`classroom/sync.ts`、`scripts/validate-class.mjs` | 下载授权章节独立 HTML，断网读图文、练习和操作章实验，手动回传 JSON。云端按账号预览和合并，双端冲突手动选择，保留最近五版，单版最多 8 MiB。轻量显示降低观察台渲染负担。 |

## 配套运行

常规开发沿用各自项目的启动流程。教材执行 `npm run build` 后运行 `node scripts/serve-dist.mjs --port 5190`。本机平台默认端口 5100。平台新增 `ebook_rooms`、`ebook_seats`、`ebook_private_saves` 三张表，迁移版本 `20261227_0040`，接在 `20261209_0039` 后。正式库按团队迁移流程升级。

隔离演示使用独立端口和临时 SQLite。先在平台根目录启动测试服务。请用新路径保存临时凭据，禁止将其提交到版本库。

```powershell
.\.venv\Scripts\python.exe -B backend\scripts\book_live_fixture.py --port 5117 --file "$env:LOCALAPPDATA/plex-test-class-41-local.json"
```

在教材根目录的另一个终端运行以下命令。

```powershell
$env:PLEX_API_TARGET='http://127.0.0.1:5117'
$env:PLEX_TEST_USERS="$env:LOCALAPPDATA/plex-test-class-41-local.json"
node scripts/serve-dist.mjs --port 5197
```

浏览器访问 [本机登录](http://127.0.0.1:5197/sign-in)。临时文件中的 a 和 b 是同班学生，teacher 是教师。多人演示请用不同浏览器配置文件隔离登录。教师面板在 [管理端](http://127.0.0.1:5197/manage)。当前地址只监听本机，无法给同一网络中的其他设备直接扫码。正常结束临时后端会清理凭据，真实学生数据不参与测试。

## 验证入口

- `npm run typecheck`、`npm run build` 和 `npm test` 覆盖类型、构建、源内容、学习数据和单元测试。构建会提示部分资源块超过 500 kB，完整手册按需导出。
- `node scripts/check-leaves.mjs` 检查 148 个入口、17 章目录、正文和页边实验渲染以及加载异常。自动检查覆盖结构与可见性，不能替代逐页美术审阅。
- `node scripts/check-voyage.mjs` 和 `node scripts/check-voyage-catalog.mjs` 检查实验可操作性与原版、进阶、准备实验的路径。
- `node scripts/check-fieldbook.mjs` 使用上面的临时账户和登录网关。测试通过网络拦截模拟一次 504 和流式恢复，检验前端处理，无法用来判断实际模型供应商的稳定性。
- `node scripts/check-studio.mjs`、`node scripts/check-world.mjs` 和 `node scripts/check-travel.mjs` 分别验证 Python、星际救援与断网手册。
- 平台测试见 `backend/tests/test_book_live.py`。本轮覆盖隔离 SQLite 的迁移、教师与双学生浏览器、云同步冲突和账号切换。尚未验证生产 MySQL、真实教学班、广域网并发和真实模型延迟。

## 交付资料

[设计分镜](fusion-e.png) · [生图说明](visual-prompts.md) · [离线手册限制](../../web/.vitepress/theme/travel/README.md) · [试教操作说明](validation/README.md) · [可打印测评卷](validation/booklet.pdf) · [教师量规](validation/marking.md)

离线文件和导出的作品集在退出后仍可由文件持有人打开。课堂试教材料包括前测、后测及一周后的迁移测。统计自检仅使用内存中的合成样例，教学成效需在获得参与方授权后实测。