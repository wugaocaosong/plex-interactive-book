# PLEX 正文互动维护说明

[逐节体验目录](./interactive-reading-guide.md) 收录前言 2 节、正文 64 节和附录 3 节。每节选取一个入口，练习数量可能多于入口数。章首、章末小结、习题和独立实验保留各自的入口。

## 更新正文

- 用节路径和语义锚点定位。翻页模式会根据窗口重新分页，链接不要保存页码。重新导入教材后，先核对原文的 data-block 是否仍然匹配。
- 常规跨页在 web/.vitepress/theme/field-studio.ts 中装配。左页写出场景、限制条件和判断线索，右页让读者亲手尝试。每个 update 函数根据实际输入更新图示与文字反馈。验收时至少覆盖正确路径、一次有意义的错误和重置。
- 需要定制行为时参照 field-tree.ts、field-sort.ts、field-pack.ts。新课在 field-lessons.ts 注册，样式从 index.ts 引入。数组、二分查找继续使用已有专用跨页。替换正文图示时可用 field-inline.ts 保留原图与原锚点。
- 跨页由 field-pair.ts 插到原文锚点之前，原始章节数据保留。主要练习使用页面内的临时状态，刷新后可重新开始。独立实验的存档行为按各自实现处理。

## 本地复查

在仓库根目录运行 npm run dev，然后在另一终端运行 node scripts/check-interactive-guide.mjs。脚本逐条打开体验目录，在 1280 × 720 下检查目标书页、可见按钮、未处理异常和练习区域尺寸。若使用其他端口可设置 PLEX_TEST_PORT。Playwright 可通过 PLAYWRIGHT_CHROMIUM_EXECUTABLE 指定本机浏览器。

运行 npm run check 校验类型、内容、输入模型、学习数据和导入测试。运行 npm run build 后，设置 PLEX_TEST_PREVIEW=1 和 PLEX_TEST_PORT=5298，再执行以下命令验证预览版。

```powershell
npx playwright test 'field.*spec.ts' array-spreads.spec.ts binary-spreads.spec.ts paper-motion.spec.ts paper-experiments.spec.ts
```

入口巡检无法判断题目推理是否正确。章节测试还需实际点击按钮并核对反馈。field-fit.spec.ts 覆盖探测车与 0-1 背包在四种窗口下的操作前后边界，field-study.spec.ts 覆盖浅色学习模式下的四个代表练习。
