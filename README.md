# Summai 🤖

> **Personal AI Infrastructure for the Web.**
> 一个把"任意网页 → 结构化 AI 上下文"一步打通的浏览器扩展，是你私人 AI 工作流的入口层。

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue.svg)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![Tests](https://img.shields.io/badge/tests-104%20passing-brightgreen.svg)]()
[![Models](https://img.shields.io/badge/LLM-OpenAI%20%2B%20Claude-orange.svg)]()

---

## 🖼️ Preview

<p align="center">
  <img src="./imgs/summai-hero.svg" alt="Summai Hero — 从网页到 AI 摘要的完整数据流" width="100%">
</p>

<details>
<summary><strong>🎨 展开查看更多效果图</strong></summary>

### Popup 界面

<p align="center">
  <img src="./imgs/summai-popup-demo.svg" alt="Popup 界面演示 — 模式选择、流式输出、质量评分" width="70%">
</p>

*380×500 Popup 窗口：页面信息卡片 → 三种摘要模式 → 流式生成预览 → Token 用量与费用透明*

### 三层架构

<p align="center">
  <img src="./imgs/summai-architecture.svg" alt="三层架构图 — Application / Orchestration / Compute + Context Pipeline" width="100%">
</p>

*三层可独立替换的架构：Application 层（摘要 / 视频 / 论文）→ Orchestration 层（路由 / 流式 / 分片）→ Compute 层（OpenAI / Claude / 本地）+ Context Pipeline 底座*

### 隐私边界

<p align="center">
  <img src="./imgs/summai-privacy-flow.svg" alt="隐私边界 — 零后端、BYOK、数据不离开浏览器" width="100%">
</p>

*你的浏览器 ↔ AI Provider 直连。中间没有我们的服务器。API Key 加密存储，卸载即清除。*

### 流式协议

<p align="center">
  <img src="./imgs/summai-streaming-demo.svg" alt="流式协议 — SSE 透传、首字 &lt; 2s、可中断" width="100%">
</p>

*SSE 流式优先：内容提取 → Prompt 路由 → Token 逐个透传 → 完成。首字 < 2s，可随时中断节省成本。*

### 长文本分片

<p align="center">
  <img src="./imgs/summai-chunking.svg" alt="长文本分片 — 10 万字并行摘要、语义去重、二次精炼" width="100%">
</p>

*段落边界分片 → 并行摘要（每片用 60% context）→ 语义去重合并 → 二次精炼。10 万字长文 → ~500 字结构化摘要。*

</details>

---

## 这不仅是摘要工具，而是 AI 基础设施

大部分 AI 浏览器扩展是"套壳调用 OpenAI"——固定 Prompt、单模型、数据走自家服务器。**Summai 反过来做**：它把 LLM 当作可替换的底层算力，把浏览器变成可编程的 AI 边缘节点。

### 三层架构定位

```
┌──────────────────────────────────────────────────────┐
│  Application Layer  -  摘要 / 视频 TL;DR / 论文提炼     │
├──────────────────────────────────────────────────────┤
│  Orchestration Layer  -  Prompt 路由 / 流式协议 / 分片    │
├──────────────────────────────────────────────────────┤
│  Compute Layer  -  OpenAI / Claude / 本地模型 (路线图)   │
└──────────────────────────────────────────────────────┘
         ↑
┌──────────────────────────────────────────────────────┐
│  Context Pipeline  -  Readability + 页面类型检测 + 字幕    │
└──────────────────────────────────────────────────────┘
```

每一层都可以独立替换、扩展、组合。今天是摘要工具，明天可以是你的私人 AI Agent 触发器。

### 为什么这是"基础设施"

| 传统 AI 扩展 | Summai |
|------------|--------|
| 调用厂商 A 的 API | **抽象 LLM Provider**，OpenAI/Claude 任意切换，统一流式接口 |
| 服务器代为转发 | **零后端 / BYOK**，API Key 用户自有，从不到达我们服务器 |
| 单一固定 Prompt | **Prompt 模板系统**，按页面类型路由，支持用户自定义 |
| 短文本喂一次 | **Context Pipeline** 自动提取、清洗、评分、分片 |
| 一次性输出 | **流式协议 (SSE)** 透传，首字 < 2s，可中断 |
| 锁定单一模型 | 模型选择 + 自定义 Base URL，**兼容任意 OpenAI 协议的第三方网关**（Ollama / vLLM / Azure / 自建中转） |
| 黑盒不可观测 | 输出 token 用量、估算费用、内容质量评分，**全透明** |

---

## 核心能力

### 🧠 Context Pipeline（上下文管道）

AI 应用 80% 的价值在上下文工程。Summai 把"原始 HTML → AI-ready 文本"做成了一条可观测的管道：

- **语义提取**：`<article>` → `<main>` → `[role="main"]` → 启发式回退（5 级降级策略）
- **噪音清洗**：自动剔除 `<nav>` / `<footer>` / `<aside>` / 广告容器
- **质量评分**：0-100 分 + 三档置信度（high / medium / low），影响后续 Prompt 策略
- **元数据抽取**：作者、发布日期、阅读时长、代码块数、公式检测、引用数
- **页面类型识别**：自动识别 article / youtube / paper / github / blog / qa / newsletter 7 种类型，路由到不同 Prompt

### 🔌 Provider-Abstracted Compute（算力抽象层）

把 LLM 当作可插拔的算力：

```typescript
// 统一的 Provider 接口，未来可扩展任意兼容协议
type ApiProvider = 'openai' | 'claude'  // | 'local' | 'gemini' | ...

interface StreamCallbacks {
  onToken: (token: string) => void      // 流式 token 透传
  onComplete: (result: SummaryResult) => void
  onError: (error: SummaryError) => void
}
```

- **OpenAI 兼容协议**：支持任意 OpenAI 兼容协议的网关（Azure OpenAI、Ollama、vLLM、LM Studio、第三方中转）
- **Anthropic 原生协议**：直连 Claude API
- **BYOK**：API Key 本地混淆存储，仅在你自己的浏览器中使用
- **费用透明**：每条摘要附带 input/output token 数 + 预估成本

### 🌊 Streaming-First Protocol（流式优先协议）

所有 LLM 调用走 SSE 流式协议，UX 和基础设施双重收益：

- **首字 < 2s**：用户感知接近实时
- **可中断**：AbortController 透传，节省 token 成本
- **断点友好**：网络抖动时已生成的 token 不丢失
- **未来可观测**：流式架构是 Agent / 工具调用 / 多步推理的基础

### 🧩 Chunking & Merge（长上下文分片）

不在前端硬塞 prompt，而是工程化处理超长内容：

```
原文 → 段落边界分片 → 并行摘要 → 合并摘要 → 二次精炼
```

支持 10 万字长文，每片使用模型 context 的 60%，合并阶段做语义去重。这是 RAG 之外的另一种"无向量库"长文本方案。

### 🏪 Local-First State（本地优先状态）

- **chrome.storage.local**：所有数据留在用户设备
- **Zustand store**：3-slice 架构（settings / history / generation），自动持久化
- **URL-based dedup**：同一页面只保留最新摘要
- **离线可用**：历史、设置、缓存的提取结果无网也能查

### 🔒 Privacy Boundary（隐私边界）

```
你的浏览器                我们（无）         AI Provider
    │                                          │
    │──── API Key（加密存储，仅 Background 可读）─→│
    │                                          │
    │──── 提取的页面内容 ───────────────────────→│
    │                                          │
    │←── 流式摘要 token ───────────────────────│
```

- ❌ 没有后端服务器
- ❌ 不收集任何遥测
- ❌ 不上传统计数据
- ✅ API Key 用 XOR + base64 混淆存储（防明文泄露）
- ✅ 设置页 Key 自动遮蔽（仅显示后 4 位）
- ✅ 卸载扩展即清除所有数据

---

## 安装

### Chrome Web Store
*(即将上架)*

### 开发者模式加载

```bash
git clone https://github.com/user/summai.git
cd summai
npm install
npm run build
```

在 Chrome 中：
1. 打开 `chrome://extensions/`
2. 开启 **开发者模式**
3. 点击 **加载已解压的扩展程序**
4. 选择 `build/chrome-mv3-prod/` 目录

---

## 使用

| 操作 | 说明 |
|------|------|
| 点击扩展图标 | 打开 Popup，选择模式后生成 |
| `Alt+Shift+S` | 一键生成当前页面摘要 |
| `Alt+Shift+H` | 打开历史记录 |
| 在 Side Panel | 完整摘要 + 元信息 + 导出 |

**三种摘要模式**：
- `brief` — 一段话概括（< 100 字）
- `bullet` — 要点列表（3-5 条）
- `detailed` — 按章节详细展开

---

## 技术栈

| 层 | 选型 |
|---|---|
| Extension Framework | [Plasmo](https://docs.plasmo.com/) (Manifest V3) |
| UI | React 18 + Tailwind CSS |
| State | Zustand（3-slice + 自动持久化） |
| Content Extraction | @mozilla/readability + Cheerio |
| LLM Protocol | OpenAI Chat Completions / Anthropic Messages (SSE) |
| Test | Vitest + Testing Library |
| Build | Parcel (via Plasmo) |

---

## 项目结构

```
src/
├── background.ts             # Service Worker，消息路由 + API 代理
├── popup/                    # Popup UI（6 种状态机）
├── sidepanel/                # Chrome Side Panel API
├── settings/                 # 多 API 配置 + 高级设置
├── onboarding/               # 首次引导
├── contents/                 # Content Scripts
│   ├── extractor.ts          # 通用页面提取
│   ├── youtube-detector.ts   # YouTube 字幕提取
│   └── page-type.ts          # 页面类型识别
├── lib/                      # 核心：crypto/prompts/extract/chunking/...
├── store/                    # Zustand slices
├── hooks/                    # React 抽象
├── types/                    # 完整类型定义
└── __tests__/                # 104 tests / 7 suites / 全部通过
```

---

## 开发

```bash
npm install            # 安装依赖
npm run dev            # 开发模式（HMR）
npm test               # 运行测试
npm run test:coverage  # 覆盖率报告
npm run typecheck      # 类型检查
npm run build          # 生产构建
npm run package        # 打包 Chrome Web Store ZIP
```

---

## 路线图

### v1.0 (当前)
- ✅ 通用网页摘要（3 模式）
- ✅ 流式输出 + 中断
- ✅ 多 Provider 抽象（OpenAI + Claude）
- ✅ BYOK + 加密存储
- ✅ 长文本分片
- ✅ 摘要历史 + 全文搜索 + 多格式导出
- ✅ YouTube 字幕摘要
- ✅ 页面类型自动识别

### v1.1
- 🚧 自定义 Prompt 模板（高级用户可编辑系统提示词）
- 🚧 多语言 UI（中/英）
- 🚧 摘要对比（同一页面不同时间）

### v2.0 — 走向真正的 AI 基础设施
- 📋 本地模型支持（WebLLM / Chrome Built-in AI）
- 📋 工具调用（Tool Use）：摘要 → 一键发送到 Notion / Obsidian / Logseq
- 📋 批量 Agent：标签页组 / 播放列表批量处理
- 📋 向量化记忆：基于历史摘要构建个人知识库（RAG）
- 📋 MCP 协议适配：成为 Model Context Protocol 的浏览器端点

---

## 贡献

1. Fork → Feature Branch → Pull Request
2. 提交规范遵循 [Conventional Commits](https://www.conventionalcommits.org/)
3. 新功能必须搭配测试（项目当前覆盖率 ≥ 80%）

---

## License

MIT

---

> **Summai** = **Summ**ary + **AI**
> 读作 "萨迈" /sʌˈmaɪ/
> 让 AI 真正为你工作，而不是反过来。
