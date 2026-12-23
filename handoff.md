# 阶段交接与待验证事项

本文件记录跨阶段的信息；总体目标与验收标准见 [plan.md](plan.md)，未完成验证的具体原因和完成条件见 [verification-pending.md](verification-pending.md)，已确认缺陷及回归记录见 [bug.md](bug.md)。新会话开始前阅读相关条目，完成或暂停后同步更新结果。

## 当前状态

- **M1 实现已进行，验收未全部完成**（2026-12-22）：只读渲染、安全处理、代码块、主题和 demo 主题选择已有实现；自动检查和同环境体积基线对比已完成；用户反馈 demo 测试未发现视觉问题，具体覆盖范围未提供。体积预算与真实浏览器安全验收仍未完成。README 中“已实现”不等于全部验收通过。
- 当前基于 `dcc06b3`，M1、demo、测试以及本交接文件等均为未提交工作区变更；详见 `git status --short`，后续会话必须保留。
- M2 尚未开始；流式容错、编辑及 diff 不属于本次实现。

### M1 阶段交接（2026-12-22）

- **实际范围**：`src/components/MarkdownView.tsx` 和样式、`src/core/highlight.ts`、`src/pure.ts`、`src/types.ts`、`tests/`、`demo/App.tsx`、`demo/demo.css`、README 与依赖配置。采用组件级 URL 检查，而非计划所述独立安全插件；危险图片不设置 `src`，而非计划中的 `#`。
- **自动检查（当前工作区）**：`pnpm test`：3 文件、28 测试通过；`pnpm typecheck`、`pnpm lint`、`pnpm build`、`pnpm demo:build` 均通过。证据为 2026-12-22 本次命令输出；测试覆盖见 `tests/MarkdownView.test.tsx`、`tests/pure.test.ts`、`tests/highlight.test.ts`。高亮抛错回退目前由纯函数测试覆盖，尚无组件级异常注入测试。
- **未执行或证据不足**：用户报告 demo 测试未发现问题，但具体主题、系统切换及真实剪贴板覆盖不详；实际浏览器安全输入验收未执行。静态单 HTML 检查已执行，结果见 M1-VERIFY-02，不等同真实浏览器验收。
- **2026-12-22 补充检查**：`pnpm test` 31 项通过，`pnpm typecheck`、`pnpm lint`、`pnpm test:bundle`、`pnpm demo:build` 均通过；`test:bundle` 已加入 Pages workflow，远端 CI 尚未运行。`pnpm install --frozen-lockfile` 因 esbuild 脚本审批失败；使用 `--ignore-scripts --allow-build=!esbuild` 后成功，当前平台 esbuild 可执行；干净环境跨平台安装未验证。
- **下一步**：确认体积预算，后续浏览器安全验收并记录具体证据；按 `plan.md` 进入 M2 时独立验收真实流速及流式结束结果一致性。

### M2 阶段交接（2026-12-23）

- **实际改动**：`src/core/blocks.ts` 顶层块切分与稳定 key；`src/hooks/useStreamingMarkdown.ts` 节流 hook；`src/components/StreamingMarkdownView.tsx` 块级 memo；`MarkdownView` 增加 `streaming` / `throttleMs`；接入 `remark-math`、`rehype-katex`、`katex`；新增 `tests/streaming.test.tsx`。
- **自动检查**：`pnpm test`：4 文件、37 项通过；`pnpm typecheck`、`pnpm lint`、`pnpm build`、`pnpm demo:build` 均通过。构建产物 `dist/index.js` 678.48 kB、gzip 168.01 kB；demo JS 716.18 kB、gzip 218.31 kB，并出现 Vite >500 kB 警告。
- **未完成及风险**：公式依赖使库产物显著增大，计划中的体积预算尚未明确，不能判定达标；真实 token 流回放、浏览器视觉/帧率检查未执行。关联 `M2-VERIFY-01`、`M0-VERIFY-01`。
- **下一步**：先确认公式依赖的体积预算与是否需可选化，再完成真实流速与浏览器验收；之后进入 M3。

## M1 待跟进

### M0-VERIFY-01：构建产物体积与组成

- **状态**：基线对比已完成，预算与组成归因待确认；M1 认领。
- **来源**：此前 M0 对话中的构建观察，本次未重新运行构建或复核产物。
- **历史线索**：此前报告产物约 226.8 KB，且 `index.js` 的裸导入只包含 `react` 和 `react/jsx-runtime`；统计方式、产物与当时版本需重新确认。曾与 Bundlephobia 的 `react-markdown` 单包 118 KB min 作比较，但两者口径和依赖范围未核实，不能据此认定异常。
- **待验证**：记录使用的 commit/工作区状态、依赖版本、构建命令与入口；分别测量相关产物原始、minified（如适用）及 gzip 体积，并分析主要依赖、重复代码与构建运行时代码的占比。区分库产物和完整应用产物、包含与外置的依赖；比较时确保构建版本、依赖范围和压缩方式一致。
- **候选假设（未验证）**：GFM 及传递依赖、未充分消除的代码、构建运行时代码等可能影响体积；不可在分析前认定原因。
- **完成条件**：保存可复现的方法、实际测量及分析证据；与 M1 可量化的预算或基线比较并给出结论。若预算尚未明确，记录实测并提出待确定预算，不虚称达标；如确认缺陷，在 `bug.md` 登记并回链。
- **结果 / 证据 / 后续行动**：2026-12-22 当前未提交工作区执行 `pnpm build`：Vite 显示 `dist/index.js` 293.39 kB、gzip 77.21 kB；`dist/style.css` 2.66 kB、gzip 0.78 kB。另以 Node `gzipSync` 测得 JS 293398 字节 / gzip 76606 字节、CSS 2660 / 784 字节；gzip 参数与 Vite 统计可能不同，不应直接混用。`vite.config.ts` 指定 React 等为 external，其余依赖打包。对 sourcemap `sourcesContent` 按包求源文本字节，仅用于识别组成（不是输出大小归因）：micromark-core-commonmark 113234、Prism 111337、mdast-util-to-markdown 72636 字节等；尚未量化打包后贡献、重复代码和构建运行时。
- **2026-12-22 基线复测**：`git archive dcc06b3` 导出至工作区临时目录，使用当前 Node v26.12.1、pnpm 12.21.0 与 Vite 8.4.4 构建；M0 Node `gzipSync`：JS 227271 / gzip 56050 字节，CSS 1359 / gzip 494 字节；M1 JS 293398 / gzip 76606、CSS 2660 / gzip 784 字节，分别增量 JS 66127 / gzip 20556、CSS 1301 / gzip 290 字节。两次 Node gzip 口径一致；M0 使用其锁文件对应依赖，M1 另增加 Prism，因此不是全部依赖完全一致的归因实验。pnpm 自动安装曾影响当前 node_modules；已按当前锁文件恢复并通过检查。
- **未完成**：没有明确 gzip 增量预算，未量化各模块输出占比、重复代码和构建运行时；不能判定增量达标或异常。对比证据为本次命令输出，下一步确定预算并按需做构建模块分析。

### M1-VERIFY-01：主题与 demo 视觉验证

- **状态 / 接手阶段**：用户反馈未发现问题；详细覆盖未确认 / M1。
- **来源与背景**：用户反馈 demo 标题正文呈灰色；现有 demo 已添加跟随系统、浅色、深色选择并同步页面和气泡背景（`demo/App.tsx`、`demo/demo.css`）。先前调整未提供浏览器验收或回归测试证据，不能认定问题已修复。
- **待验证**：在浏览器分别切换三种模式和系统主题，检查标题、正文、代码、链接、表格对比度及背景同步；验证真实剪贴板成功与失败反馈。
- **完成条件**：记录环境、复现与逐项结果，补充可重复回归；若确认缺陷按 `bug.md` 登记。
- **证据**：2026-12-22 用户反馈“demo测试了没看出来问题”；未提供浏览器、主题及各项覆盖范围，不能推断所有场景均已验收。另有构建通过及 `tests/MarkdownView.test.tsx` 的 `data-theme` 断言。

### M1-VERIFY-02：安全与分发端到端检查

- **状态 / 接手阶段**：待验证 / M1。
- **来源与背景**：`plan.md` §4.3、§4.6、M1 验收；AI 内容不可信。现有测试在 jsdom 中断言危险 URL、原始 HTML、安全属性及纯函数高亮降级，未覆盖所有浏览器行为。
- **待验证**：实际浏览器验证危险链接、图片、HTML 不执行与外链安全属性；补组件级高亮异常回退测试；按 §4.6 对组件加最小示例进行静态单 HTML 打包，检查运行时引用及可选 peer 缺失行为。
- **完成条件**：提供可重复命令、测试输入和结果；问题按 `bug.md` 登记。
- **2026-12-22 自动结果**：`pnpm test` 31 项通过，新增组件级异常降级、高亮 HTML 转义及代理异常测试；`pnpm test:bundle` 从构建产物生成内存单 HTML（1047316 字节），esbuild metafile 检查运行时 import 为 0，jsdom 执行并验证标题与危险链接；检查脚本为 `tests/check-single-html.mjs`，已纳入 Pages workflow，远端尚未执行。
- **未完成与边界**：未进行真实浏览器安全行为检查；jsdom 不是浏览器的安全证明。当前未实现或声明可选 peer，故无缺失降级功能可测试；未来引入时补测。

## 待验证事项模板

复制后替换占位内容；ID 采用 `M<来源阶段>-VERIFY-<序号>`。

### M?-VERIFY-XX：简短标题

- **状态 / 接手阶段**：待验证 / 进行中 / 已完成 / 阻塞；填写负责人或接手阶段。
- **来源与背景**：发生在哪个阶段、任务或提交；关联文件及记录。
- **已观察事实**：现象、环境、版本、测量口径；标明哪些尚未复核。
- **假设（未验证）**：可能原因，不作为既定结论。
- **验证步骤**：具体命令、输入及需要比较的基线。
- **完成条件**：可判断的结果；依赖未确定决策时写明阻塞条件。
- **结果与证据**：执行日期、命令、输出摘要、测试或文件路径；未运行项及原因。
- **后续行动 / 关联**：处理结论、下个阶段、相关 bug ID；完成后保留记录。

## 阶段交接模板

- **阶段 / 状态**：未开始 / 进行中 / 已完成 / 阻塞；日期。
- **实际改动**：范围、关键文件及相关提交（如有）。
- **检查结果**：逐项记录命令、通过/失败/未运行及证据；区分自动检查和人工验证。
- **未完成及风险**：关联待验证 ID、bug ID、阻塞条件。
- **下一步**：下一阶段的具体任务和前置条件。

### M3 阶段交接（2026-12-23）

- **实际状态**：M3 已实现。新增 `MarkdownRichText` 组合入口、非受控 `SourceEditor`、`Toolbar` 和 CSS Modules 布局；公共类型增加 `MarkdownEditorMode` / `MarkdownRichTextProps`，统一出口已更新；demo 已改为可编辑、分屏预览和保存提示。
- **功能范围**：view/edit/split 模式；保存触发 `onSave`（并同步调用 `onChange`），取消恢复外部 `content` 且不触发回调；编辑中父组件重渲染不覆盖 textarea；支持 Tab 两空格、无序/有序列表续行、Ctrl/Cmd+B/I/K；编辑器自动高度，分屏窄屏自动纵向布局。
- **自动检查**：`pnpm test`：5 文件、42 项通过；`pnpm typecheck`、`pnpm lint`、`pnpm build`、`pnpm demo:build` 均通过。库产物 `dist/index.js` 684.23 kB、gzip 169.77 kB；CSS 4.24 kB、gzip 1.22 kB；demo JS 720.30 kB、gzip 219.61 kB。demo 构建仍有 Vite >500 kB 警告，未作为通过或失败条件外推。
- **demo 浏览器验收**：2026-12-23 内置浏览器访问 `http://127.0.0.1:5173/`（Electron file-panel）：实际点击编辑、填入 `## 浏览器验证`、切换分屏、确认预览标题出现、点击保存；结果状态为“已保存 Markdown 源码”，控制台 errors 为空。首次脚本发现 demo 提示被 `onChange` 覆盖，已修复并复测通过，见 `M3-VERIFY-01`。
- **未完成及风险**：M3 计划中的中文 IME 真正输入法上屏、长文档滚动位置保持缺少真实输入法/长页面专项验证；现有自动测试覆盖 composition 回调抑制逻辑基础，但未等同系统输入法验收。M1/M2 遗留体积预算、真实流速、安全浏览器专项仍未解决，见验证清单。
- **下一步**：进入 M4 前先处理或明确 M1/M2 遗留验证；M4 认领 diff 视图，不把本阶段的保存回调当作 diff 实现。

### M3 补修：代码围栏与自适应宽度（2026-12-23）

- **实际改动**：`src/core/blocks.ts` 现在分别识别反引号和波浪线围栏，只有相同字符且闭合长度不小于开启长度才闭合；demo 示例改为标准 `\`\`\`java`；Markdown 根节点、RichText 根节点、分屏列、demo page/bubble 增加 `width: 100%`、`max-width: 100%`、`min-width: 0` 和 `box-sizing` 约束。
- **检查结果**：新增 2 项围栏回归测试；`pnpm test` 44 项通过，`pnpm typecheck`、`pnpm lint`、`pnpm build`、`pnpm demo:build` 通过。
- **浏览器证据**：内置浏览器打开 `http://127.0.0.1:5174/`，将 demo 代码块改为 `\`\`\`java` 后切换分屏；读取到语言标签 `java`，代码文本正常，计算宽度为 viewport 1280、page 760、bubble 720、root 672，`overflow=false`，控制台 errors 为空。
- **遗留**：Vite 仍报告 demo JS chunk 大于 500 kB；该体积事项沿用 M1/M2 验证记录，未在本次擅自调整依赖策略。

### M3 主题颜色修复（2026-12-24）

- **原因**：`MarkdownRichText` 的工具栏和 `SourceEditor` 外层没有声明/继承 `--rt-*` 主题变量，预览内部虽然有主题样式，但编辑模式仍回退到浏览器默认黑色。
- **修复**：在 `src/components/MarkdownRichText.module.css` 的组合根节点声明浅色默认变量、`data-theme='dark'` 覆盖和 `prefers-color-scheme` 的 auto 覆盖，并设置根文字/背景色；工具栏、textarea、按钮因此统一继承。
- **检查**：`pnpm test` 45 项通过；`pnpm typecheck`、`pnpm lint`、`pnpm build`、`pnpm demo:build` 通过。内置浏览器实际切换浅色/深色：浅色 `shell/rich/title = rgb(31,31,31)`；深色 `shell = rgb(240,240,240)`、`rich = rgb(230,230,230)`；深色编辑器文字 `rgb(230,230,230)`、背景 `rgb(31,31,31)`；console errors 为空。
- **遗留**：Vite >500 kB chunk 警告仍沿用已有体积验证记录。

### M3 浅色模式补修（2026-12-24）

- **背景**：用户报告选择“浅色”后整页仍为深色；本环境未能复现整页深色，已登记 `BUG-001`。
- **实际改动**：`src/components/MarkdownView.module.css`、`src/components/MarkdownRichText.module.css`、`demo/demo.css` 增加显式 `[data-theme='light']` 选择器并声明 `color-scheme`（浅色 light，深色与 auto-dark 为 dark）；新增 `tests/theme-css.test.ts` 与 `tests/node-fs.d.ts`。
- **检查结果**：`pnpm test` 6 文件 51 项通过；`pnpm typecheck`、`pnpm lint`、`pnpm build`、`pnpm demo:build` 通过。
- **浏览器证据**：内置浏览器（系统深色）实测浅色 `shell bg rgb(245,245,245)` / `root bg rgb(255,255,255)` / `color-scheme: light`，深色 `color-scheme: dark`，auto 走系统深色，console 无 warn/error。
- **未完成**：用户 Chrome 环境中的整页深色现象未复现、未验证；关联 `BUG-001`、`M3-VERIFY-04`。