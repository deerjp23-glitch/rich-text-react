# 富文本 Markdown 源码编辑组件 — 实现计划与技术选型（v2）

> 定位：**AI 对话 / 文档场景下，显示为主、编辑为辅的 Markdown 富文本组件**。
> 差异点：流式容错、安全沙箱、渲染/编辑双模式切换。这三件事通用富文本库不做。
> **第一阶段 = npm 组件本体**（M0–M4）。MCode 插件外壳（Mini App / 扩展）不在第一阶段。
> 工程架子对齐同级项目 `react-antd-edit-tab`（见 §2.4）。

---

## 0. v2 变更记录

| 变更 | v1 | v2 | 原因 |
|---|---|---|---|
| 代码高亮默认方案 | Shiki | **Prism（同步、按需语言）**，Shiki 降为可选 adapter | 我们是**浏览器运行时 + 流式**，不是构建期/SSR；Shiki 的优势在构建期，代价落在客户端。见 §2.2 |
| Diff 视图 | 未排期 | **新增 M4**（M3 之后、编辑器内核升级之前） | 依赖 M1 渲染 + M3 编辑保存，与编辑器内核无关，先做风险更低。见 §6 M4 |
| Mermaid | 待定 | **留口子 + 记录接入清单**，默认关闭，不排期 | 体积大、流式必然半成品；见 §7 |
| 工程结构 | 自拟 | **对齐同级项目**：pnpm、ESM-only、CSS Modules + 变量前缀、`pure.ts`、`tests/`、`demo/` 独立部署、d.ts 由 tsc 产出 | 保持两个项目一致，降低维护成本。见 §2.4 |
| 样式方案 | 单一全局 CSS | **CSS Modules + `--rt-*` 变量**，库仍汇总出 `dist/style.css` | 与同级项目一致；避免全局类名污染 AI 对话气泡 |

---

## 1. 已确认的约束

| # | 约束 | 对实现的直接影响 |
|---|---|---|
| C1 | Markdown 字符串是唯一数据源 | 不引入 HTML / 编辑器 AST 作为中间真相；编辑的就是同一份字符串 |
| C2 | 编辑走**源码编辑**，不做所见即所得 | 编辑器内核是文本编辑器；无 Markdown↔HTML 往返保真问题 |
| C3 | 核心与宿主解耦，不碰任何宿主 API | 核心包只依赖 React + Markdown 管线；MCode 外壳是后续薄适配层 |
| C4 | 依赖可打包为**零外部依赖的静态产物** | 不用 CSS-in-JS 运行时；重依赖走可选 peer + 动态 import + 失败降级 |
| C5 | 文档内容与视图状态分离，内容可外部持久化 | 组件不持有"必须留在内存才不丢"的状态；内容通过 `onChange`/`onSave` 外流；宿主能力接口注入，模块加载期不访问 `window` |
| C6 | AI 输出是不可信输入 | 默认不渲染原始 HTML；链接/图片协议白名单；外链 `noopener` |
| C7 | 显示为主、编辑为辅 | 默认只读；编辑是显式进入的模式 |

---

## 2. 技术选型

### 2.1 选定

| 用途 | 选型 | 版本 | 理由 |
|---|---|---|---|
| 运行时 | React + TypeScript | react 19.3.1 / typescript 6.0.3（对齐同级项目；7.x 备选） | peer 依赖，不绑版本 |
| 包管理 | pnpm（`packageManager` 锁定） | pnpm 12.x，Node >= 22.12 | 与同级项目一致 |
| 渲染宿主 | `react-markdown` | 10.1.0 | Markdown→React 管线，插件链可配，**默认不渲染原始 HTML**（满足 C6）。打包后约 118 KB min / 35.5 KB gzip |
| GFM | `remark-gfm` | 4.0.1 | 表格、任务列表、删除线、自动链接 |
| 数学公式 | `remark-math` + `rehype-katex` + `katex` | 6.0.0 / 7.0.1 / 0.19.1 | 同步渲染；katex 约 260 KB min / 77 KB gzip，**CSS 与字体由使用方引入**（见 §4.5） |
| 代码高亮（默认） | **Prism**（`prismjs`） | 1.30.0 | 同步、按需语言、体积最小、零异步。见 §2.2 |
| 代码高亮（可选） | Shiki 细粒度（`shiki/core` + `@shikijs/engine-javascript` + 显式语言/主题） | 4.7.0 | 只读长文档 / 有 SSR 或构建期时体验更好；作为 adapter |
| 管线底座 | `unified` / `remark-parse` | 11.0.5 / 11.0.0 | 自写插件用（链接白名单、代码块增强） |
| Diff | `diff`（jsdiff） | 8.x | 行级 + 词级，纯字符串比较，体积小 |
| 编辑器（阶段一） | 原生 `<textarea>`，抽象为内部 `<SourceEditor>` | — | 零依赖、IME 稳、撤销栈原生 |
| 编辑器（后续按需） | CodeMirror 6（`@codemirror/view` 6.44.3） | — | **先不引入**，仅在长文档性能不达标时替换，对外接口不变 |
| 构建 | Vite lib mode（**ESM only**） | 8.4.x | 与同级项目一致 |
| 测试 | Vitest + Testing Library + jsdom | 5.1.2 | `tests/` 目录 + `setup.ts` |

### 2.2 高亮方案：为什么默认从 Shiki 反转为 Prism

**关键前提：我们是浏览器运行时 + 流式渲染**，不是构建期或 SSR。

实测/可查数据（2026-12-21 查询）：

| 库 | 体积 | 渲染方式 | 备注 |
|---|---|---|---|
| Prism 1.30.0 | core 仅几 KB，每语言 1–10 KB，按需引入 | **同步** | 精简配置可压到个位数 KB（gzip） |
| Shiki 4.7.0 | core 解包 610 KB；`@shikijs/engine-javascript` 36 KB；oniguruma 引擎 238 KB；`@shikijs/langs` 9.5 MB；`@shikijs/themes` 1.6 MB | **异步** | 主入口懒加载全部语言/主题；文档另提供细粒度入口（`shiki/core` + 引擎 + 显式语言/主题，编译期裁剪），面向浏览器运行时 / Web Worker 等场景（该页我只读到片段，未逐句核对） |
| highlight.js 11.13.0 | 947 KB min / 316 KB gzip（全语言） | 同步 | 体积过大 |
| lowlight 3.3.0 | 949 KB min / 289 KB gzip（全语言，可按语言裁剪） | 同步 | hljs 语法树方案，React 友好，但全量偏大 |
| react-syntax-highlighter 16.1.2 | 1.58 MB min / 526 KB gzip | 同步 | 直接排除 |
| react-markdown 10.1.0 | 118 KB min / 35.5 KB gzip | — | 我们的基础渲染开销 |
| katex 0.19.1 | 260 KB min / 77 KB gzip | — | 公式开销 |

（Prism / Shiki / refractor / remark-gfm / diff 的 bundlephobia 数字查询超时未取到，上表 Prism 体积来自其官方定位描述，Shiki 用 npm 解包体积。）

**结论与理由**：

1. **流式场景下同步 > 异步**。Shiki 高亮是异步的（要初始化引擎、按语言动态 import 语法），意味着代码块必然经历"先纯文本 → 后替换成高亮"的二次跳变；Prism 同步，可以在同一帧内完成，没有二次闪烁，也不需要为每个代码块维护异步状态机。
2. **体积可控且满足 C4**。Prism 语言文件是普通 JS，可以直接打包进零依赖静态产物；Shiki 需要 `@shikijs/langs`（9.5 MB 解包）作为依赖，即使懒加载，Mini App 侧也必须 vendored 或显式裁剪语言清单。
3. **社区共识是"构建期优先 Shiki，客户端优先 Prism"**。多篇对比给出的排序是：Vite/Rsbuild 环境优先 Shiki（构建时），其次 Prism（客户端），最后 highlight.js。我们属于"客户端"，排序要反过来。
4. **Prism 的代价**：语法准确性不如 VS Code 的 TextMate 语法，复杂或很新的语法可能高亮不准；亮暗主题需要两套 CSS（我们本来就用 CSS 变量，成本低）。

**因此**：
- 默认 `codeHighlight: 'prism'`，内置一份常用语言清单（ts/js/jsx/tsx/json/bash/python/go/rust/java/sql/yaml/md/html/css），并支持 `languages` 追加。
- 保留 `codeHighlight: 'shiki' | 'none' | custom` 的可插拔接口。**Shiki 细粒度 adapter 留口子不实现**，等出现"非流式、文档已完整、可接受异步"的场景（如导出、只读长文档）再启用。
- 未识别语言 / 高亮抛错 → 降级为纯文本，绝不空白。

### 2.3 明确不选

- **Tiptap / Lexical / Slate / ProseMirror**：与 C2 冲突。
- **CSS-in-JS 运行时**：违反 C4。
- **`rehype-raw`**：违反 C6。默认不启用；确需时必须同时接 `rehype-sanitize` 6.0.0。
- **react-syntax-highlighter / highlight.js 全量 / lowlight 全量**：体积过大。
- **zustand**：阶段一不引入。状态用 props + hooks + `useImperativeHandle` 命令式句柄；仅当出现"必须在组件外命令式控制"的需求时再考虑（同级项目用它是因为标签页状态确需外部读写）。

### 2.4 工程结构（对齐同级项目 `react-antd-edit-tab`）

采纳的约定：

- **pnpm** + `packageManager` 锁定 + `engines.node >= 22.12`
- **Vite lib mode，ESM only**：`formats: ['es']`、`fileName: 'index'`、`cssFileName: 'style'`、`sourcemap: true`、`emptyOutDir: true`；`rollupOptions.external` = `react` / `react-dom` / `react/jsx-runtime`（+ 未来引入的运行时依赖）
- **package.json**：`type: module`、`sideEffects: ["**/*.css"]`、`files: ["dist", "README.md"]`、`exports` 只暴露 `"."`（types + import）与 `"./style.css"`
- **构建脚本**：`vite build && tsc -p tsconfig.build.json`（d.ts 由 tsc `emitDeclarationOnly` 产出，`rootDir: src`）
- **tsconfig**：`strict` + `noUnusedLocals` + `noUnusedParameters` + `isolatedModules` + `verbatimModuleSyntax` + `declaration` + `emitDeclarationOnly`
- **CSS Modules**（`*.module.css`）+ 以 `--rt-` 为前缀的 CSS 变量 + `prefers-color-scheme` 暗色覆盖
- **源码分层**：`src/index.ts` 统一出口（组件 + 类型 + 纯函数 + hooks）、`src/types.ts` 类型、`src/pure.ts` 纯逻辑（可单测）、宿主能力**接口注入**（模块加载期不访问 `window` / `localStorage`）
- **测试**：`tests/` + `tests/setup.ts`（`@testing-library/jest-dom/vitest`）+ `vitest.config.ts`（jsdom、globals）
- **demo**：`demo/` 独立 Vite 配置，`base: './'`、alias 指向 `src/index.ts`、GitHub Pages 部署 workflow（对验证"AI 气泡 + 编辑 + diff"很有用）
- **脚本**：`build` / `test` / `test:watch` / `lint` / `typecheck` / `demo:dev` / `demo:build` / `demo:preview` / `prepublishOnly`
- **ESLint** flat config（`@eslint/js` + `typescript-eslint`）
- **README** 用中文，API 用表格罗列

### 2.5 依赖分层（对应 C4）

```
peerDependencies（使用方提供）
  react, react-dom            必需
  katex                       可选（使用方同时引入 katex CSS 与字体）
  shiki                       可选（细粒度 adapter，动态 import，失败降级为 Prism/纯文本）
  mermaid                     可选，默认关闭（见 §7）
dependencies（打包进产物，体积可控）
  react-markdown, remark-gfm, remark-math, rehype-katex, unified, prismjs, diff
```

---

## 3. 架构分层

```
src/
  index.ts              统一出口
  types.ts              公共类型
  pure.ts               纯逻辑再导出（块切分、容错判定、URL 白名单、diff 计算）
  core/                 纯逻辑，无 React、无宿主 API
    parse.ts            Markdown → mdast（unified 管线）
    blocks.ts           顶层块切分 + 围栏/块闭合判定
    sanitize.ts         链接/图片协议白名单
    highlight.ts        Prism 按需语言注册 + 失败降级
    diff.ts             行级 / 词级 diff 计算
  components/
    MarkdownView.tsx        只读渲染
    MarkdownRichText.tsx    组合入口（模式切换）
    SourceEditor.tsx        源码编辑器抽象（阶段一 = textarea）
    SplitView.tsx           编辑 + 实时预览
    Toolbar.tsx             保存/取消/模式/字数
    DiffView.tsx            M4
    blocks/                 CodeBlock, Table, MathBlock, Link, DiagramBlock(占位)
  hooks/
    useStreamingMarkdown.ts  节流 + 块级 memo 键
    useMarkdownDocument.ts   外部持久化适配（脏标记）
    useEditorMode.ts         模式切换 + 滚动位置保持
  styles/ 或 *.module.css
  adapters/             MCode Mini App 外壳（不在第一阶段）
tests/
demo/
```

**关键点**：`core/` 不 import React、不 import 任何宿主 API —— C3 的落地方式，也是迁移到其他客户端时唯一需要保留的部分。

---

## 4. 关键设计决策

### 4.1 数据模型

```ts
type MarkdownSource = string; // 唯一真相
```

视图状态（模式、滚动位置、预览布局、折叠状态）不进文档。文档内容只通过 `onChange` / `onSave` 外流，组件不负责持久化（C5）。

### 4.2 流式渲染（核心难点）

1. **节流**：`useStreamingMarkdown(source, { throttleMs = 60 })` 把逐 token 字符串合并成 ~60ms 一帧；必要时用 `requestAnimationFrame` 对齐。
2. **块级 memo**：`blocks.ts` 按顶层块边界切段（空行分隔 + 围栏感知），每段独立 `React.memo`，key = 序号 + 内容哈希。已完成块在后续帧不重渲染。
3. **未闭合语法容错**：
   - 尾部落在**未闭合围栏**内 → 该段标记 `incomplete`，按纯文本渲染，等闭合后再高亮（避免半成品高亮反复重跑与闪烁）。
   - 未配对 `**` / `$` / `$$` → 依赖 CommonMark 宽松解析，渲染为字面量，不报错。
   - 半张表格 → 渲染为普通段落行，不产生残缺表格框。
   - 图表类（mermaid 等）→ **必须等块闭合且流式结束**才渲染，失败显示源码。
4. **升级路径**：先"整篇 parse + 块级 memo"（几千行文档 parse 在毫秒级）。实测不足再考虑增量解析或把解析/高亮搬进 Web Worker。**不要一开始就上增量**。

### 4.3 安全（对应 C6）

- **不启用 `rehype-raw`**：原始 HTML 当文本。测试锁死。
- **协议白名单**：只放行 `http` / `https` / `mailto` / `tel` 与相对路径；`javascript:` / `data:` / `vbscript:` 替换为 `#` 并标记 `data-blocked`。
- **外链**：`target="_blank" rel="noopener noreferrer"`。
- **图片**：`loading="lazy"` + `referrerPolicy="no-referrer"`；提供 `transformImageUri` 供使用方接代理/CSP。

### 4.4 编辑与模式切换（对应 C2 / C7）

- 模式：`view`（默认）/ `edit` / `split` / `diff`（M4）。
- 进入编辑用**非受控**方式灌值（`defaultValue` + ref），编辑期间**不用 props 覆盖** —— 避免光标被弹到末尾。
- 保存才回写 `onSave(next)`；取消不产生任何副作用。
- 切换模式按比例保留 `scrollTop`。
- `<SourceEditor>` 抽象：阶段一 textarea（自动高度、Tab 缩进、Ctrl+B/I/K、列表续行）；后续换 CM6 对外接口不变。
- **IME**：composition 期间抑制格式化与校验；中文输入法上屏纳入验收。

### 4.5 样式

- **CSS Modules + `--rt-*` 变量**；库产物汇总为 `dist/style.css`，使用方 `import '.../style.css'`。
- 亮暗：默认 `prefers-color-scheme`，并支持 `data-theme` 强制覆盖。
- **KaTeX 的 CSS 与字体不由本库打包**（避免字体文件把产物撑大、也避免与使用方版本冲突）：README 写明需自行引入 `katex/dist/katex.min.css`；我们只提供公式容器样式与变量。
- 提供 `className` / `style` 透传 + 变量覆盖，方便套 AI 对话气泡。

### 4.6 构建（对应 C4）

- Vite lib mode，ESM only + d.ts + `style.css`；React 为 peer。
- **零依赖打包检查**（CI 门禁）：用 esbuild 把组件 + 最小示例打成单个 HTML，产物中不得出现 `node_modules` 运行时引用；可选 peer 缺失时必须能降级运行。

---

## 5. API 草案

```tsx
import { MarkdownRichText } from 'your-pkg';
import 'your-pkg/style.css';

<MarkdownRichText
  content={md}                      // Markdown 字符串，唯一真相
  streaming={isStreaming}           // 流式中：节流 + 未闭合容错
  mode="view"                       // 'view' | 'edit' | 'split' | 'diff'
  editable={true}
  onSave={(next: string) => void}
  onChange={(next: string) => void} // 编辑期实时回调（自动保存用）
  confirmBeforeSave={false}         // M4：为 true 时保存前先进 diff 确认
  features={{
    gfm: true,
    math: true,
    codeHighlight: 'prism',         // 'prism' | 'shiki' | 'none' | custom
    languages: ['ts', 'python'],    // 追加 Prism 语言
    mermaid: false,                 // 留口子，默认关闭
  }}
  theme="auto"                      // 'light' | 'dark' | 'auto'
  className="bubble"
/>
```

配套导出：`useStreamingMarkdown`、`useMarkdownDocument`、纯函数（块切分、URL 白名单、diff 计算）、全部类型。

**保存后内容流向哪里由使用方决定**（更新消息记录 / 回写 `plan.md` / 发回模型）。组件不做这个决策。

---

## 6. 分阶段实施（第一阶段 = M0–M4）

### M0 — 脚手架（0.5 天）
按 §2.4 搭好：pnpm、Vite lib mode（ESM only）、tsconfig（strict + build 配置）、Vitest、ESLint、CSS Modules 入口、`demo/`、README 骨架。
**验收**：`pnpm build` 产出 `dist/index.js` + `index.d.ts` + `style.css`；`pnpm test` / `lint` / `typecheck` 通过；demo 能跑。

### M1 — 只读渲染 + 安全 + 主题（1–2 天）
react-markdown + remark-gfm + 自写安全插件；代码块（Prism + 复制按钮 + 语言标签 + 横向滚动）、表格、链接、图片；亮暗主题。
**验收**：
- 安全：`javascript:` 链接、`<img onerror>`、`<script>`、`data:text/html` 全部不生效；外链带 `noopener`。
- 渲染：GFM 表格/任务列表/删除线正确；未知语言降级为纯文本；高亮抛错时显示源码而非空白。
- 体积：基础产物 gzip 增量在预期内（react-markdown ≈ 35 KB gzip + Prism 常用语言）。
- 样式：亮/暗两套主题无硬编码色值。

### M2 — 流式渲染（1–2 天）
`useStreamingMarkdown` + 块级 memo + 未闭合容错。
**验收**：用真实 token 流（10–50 token/s）回放含代码块/表格/公式/加粗的长文，**无闪烁、无报错、无半成品高亮**；流式结束后与一次性渲染结果**逐字节一致**；长文档帧率不抖动。

### M3 — 编辑 + 预览 + 模式切换（2 天）
`SourceEditor`（textarea）+ `SplitView` + `Toolbar`（保存/取消/模式/字数）+ Markdown 快捷键。
**验收**：
- view → edit → 保存 → view，字符串**完全一致**（无往返丢失）。
- 编辑期间父组件重渲染不移动光标；撤销栈跨模式切换不丢。
- 中文输入法上屏正常。
- 长文档切换模式滚动位置不跳。
- 取消编辑不产生任何 `onChange`/`onSave`。

### M4 — Diff 视图（1–2 天，可选但建议做）
**为什么排在这里**：依赖 M1 的渲染与 M3 的编辑/保存钩子，**与编辑器内核无关**；若先做编辑器内核升级（M5），diff 会跟着返工，所以先做 diff。
**范围**：
- `core/diff.ts`：基于 `diff`（jsdiff）先做**行级** diff，行内再做**词级**细化；可配置忽略纯空白改动。
- **diff 的是 Markdown 源码，不是渲染后的 HTML** —— 避免公式、高亮、自动链接、表格对齐噪声干扰判断。
- 展示：默认"原文 / 新文"双栏 + 增删高亮；也支持"仅显示改动块"。两侧渲染复用 M1 的 `MarkdownView`。
- 入口：`mode="diff"`；或 `confirmBeforeSave` 让保存前先进 diff 确认（AI 改写后的人工确认场景）。
- 性能：超大文档（> 5000 行）降级为仅行级。
**验收**：增/删/改识别正确；纯空白改动可忽略；大文档 diff 不卡；diff 结果与保存内容一致（确认后落地的就是 diff 里看到的那份）。

### M5 — 性能与 CodeMirror 6（按需，不预先承诺）
先在 5000 行文档上测 M3 的编辑/预览帧率；不达标才引入 CM6，保持 `<SourceEditor>` 对外接口不变。
**验收**：5000 行输入无明显卡顿；包体积增量可接受；仍通过 §4.6 零依赖打包检查。

### M6 — MCode Mini App 外壳（不在第一阶段）
`adapters/` 写 Node `start(context)` + 静态 Client：读写 `plan.md`、**持续原子落盘**（页面可能被随时回收）、`visibilitychange` 保存视图状态、依赖全部 vendored。
**验收**：页面被回收重载后未保存内容不丢；产物无 `node_modules` 运行时引用；`publish` → `inspect` → `open` 通过。

---

## 7. Mermaid：留口子 + 接入清单（默认关闭，不排期）

**已留的口子**：
- `features.mermaid: boolean`，默认 `false`。
- `blocks/DiagramBlock.tsx` 占位组件 + 块渲染器注册表（`registerBlockRenderer('mermaid', loader)`），通过动态 `import()` 接入，缺失依赖时降级为代码块。
- 流式规则已就位：未闭合不渲染、**闭合且流式结束**才渲染、渲染失败显示源码而非空白。

**接入前需评估并记录**：
1. 体积：mermaid 打包体积较大，需确认 Mini App 产物预算。
2. 依赖与 CSP：是否需要额外沙箱/Worker。
3. 渲染时机：异步渲染 + 主题（亮/暗）切换时的重绘。
4. 失败降级：语法错误、超时、内存占用。
5. 验收项：半成品不渲染、失败显示源码、主题切换正确。

**决策时点**：M4 之后再评估，不阻塞第一阶段。

---

## 8. 明确不做

时光机/历史版本、云备份、PDF 导出、手机端快捷输入栏、打字机滚动、协同编辑（CRDT）、所见即所得。

---

## 9. 主要风险与对策

| 风险 | 影响 | 对策 |
|---|---|---|
| Prism 语法准确性不足 | 少数语言高亮不准 | 可插拔接口保留 Shiki adapter；必要时对特定语言单独替换 |
| KaTeX 字体/CSS 未被使用方引入 | 公式显示错乱 | README 明确说明；未引入时公式以源码形式可见而非消失 |
| 流式期间性能不足 | M2 体验差 | 先"整篇 parse + 块级 memo"，实测后再上增量或 Web Worker |
| TS / Vite 版本兼容 | M0 阻塞 | 对齐同级项目已验证版本（TS 6.0.3、Vite 8.4.x）；出问题回退，不影响架构 |
| 中文 IME 回归 | M3 体验受损 | textarea 优先；composition 期间抑制一切变换；纳入验收 |
| 粘贴带入脏格式 | 文档被污染 | 粘贴一律清洗为纯文本/Markdown，不接受富文本 HTML |
| Diff 在超大文档上卡顿 | M4 体验 | > 5000 行降级为仅行级 |
| 组件被误当"编辑器内核"提需求 | 范围膨胀 | §8 明确裁剪；API 保持"渲染器 + 源码编辑"的窄面 |

---

## 10. 参考与证据来源

- 同级项目结构参考：`/Volumes/970pro-1tb1/workspace/react-antd-edit-tab`（package.json、vite.config.ts、tsconfig*.json、src/{index,types,pure,store}.ts、tests/、demo/、.github/workflows/deploy-pages.yml）
- Shiki 打包与运行时建议：https://shiki.style/guide/bundles （中文镜像 https://shiki.zhcndoc.com/guide/bundles ）
- 高亮库对比（构建期 vs 客户端结论）：https://www.cnblogs.com/dingshaohua/p/19715428
- 高亮库对比（2026）：https://codecudos.com/blog/shiki-vs-prism-vs-highlightjs-2026
- 体积数据：bundlephobia（highlight.js / react-syntax-highlighter / react-markdown / katex）与 npm registry 解包体积（shiki / @shikijs/* / prismjs / highlight.js / lowlight / refractor）
- 同类项目参考（**未核实内容，仅记录待查**）：Vercel `streamdown`（面向 AI 流式 Markdown 的 React 组件，含性能优化与代码高亮分包），https://deepwiki.com/vercel/streamdown/8-performance-optimization
