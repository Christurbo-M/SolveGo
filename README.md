# SolveGo - AI Search Extension

<div align="center">

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18-brightgreen)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3%2B-blue)](https://www.typescriptlang.org/)

[English](./README.en.md) | 中文

开源的 Chrome 浏览器扩展，提供 AI 智能搜题功能，支持多 LLM、平台适配和自动刷课。

</div>

## 🎯 项目目标

SolveGo 旨在通过 AI 技术帮助学生快速解答课程问题，同时支持自动化完成在线学习任务，提高学习效率。

## ✨ 特性

- 🎬 **截图搜题** - 一键截图，AI 智能识别题目
- ✍️ **文本搜题** - 复制题目，快速搜索并获取答案
- 🤖 **多 LLM 支持** - OpenAI / Claude / DeepSeek / Ollama（一键切换）
- 🏫 **平台适配** - 超星学习通 / 智慧树 / WE Learn 等主流平台
- 🔄 **自动填充** - 智能识别题目框，一键自动填充答案
- ⚡ **自动刷课** - 支持视频自动播放、自动完成课程任务
- 📦 **轻量级** - <2MB Bundle，快速响应无卡顿
- 🔐 **本地存储** - 所有数据在浏览器本地，零隐私风险
- 🔓 **完全开源** - GitHub MIT 许可，社区驱动开发

## 📋 系统要求

- Node.js >= 18.0.0
- npm >= 9.0.0 或 yarn >= 3.0.0
- Chrome/Chromium 浏览器（最新版本）
- 有效的 LLM API Key（OpenAI / Claude / DeepSeek）

## 🚀 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/Christurbo-M/SolveGo.git
cd SolveGo
```

### 2. 安装依赖

```bash
npm install
```

### 3. 本地开发

```bash
npm run dev
```

然后按以下步骤加载扩展：
1. 打开 `chrome://extensions/`
2. 启用 **开发者模式**（右上角切换）
3. 点击 **加载已解压的扩展程序**
4. 选择项目的 `dist` 目录

### 4. 构建

```bash
npm run build
```

生成的扩展包在 `dist` 目录中。

## 📦 可用命令

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器（热重载） |
| `npm run build` | 构建生产版本 |
| `npm run preview` | 预览构建结果 |
| `npm test` | 运行单元测试 |
| `npm run test:ui` | 启动测试 UI 界面 |
| `npm run test:coverage` | 生成测试覆盖率报告 |
| `npm run lint` | 检查代码风格 |
| `npm run format` | 自动格式化代码 |
| `npm run type-check` | 检查 TypeScript 类型 |

## 🛠️ 技术栈

- **前端框架**：React 18
- **语言**：TypeScript 5.3+
- **构建工具**：Vite 5.0 + CRXJS（Manifest V3 支持）
- **样式**：Tailwind CSS 3.4
- **状态管理**：Zustand 4.4
- **测试框架**：Vitest 1.1
- **OCR**：Tesseract.js 5.0（图像识别）
- **HTTP 客户端**：Axios 1.6
- **工具库**：
  - Crypto-js：加密
  - Day.js：日期处理

## 🤖 支持的 LLM

| 模型 | 供应商 | 功能 |
|------|-------|------|
| GPT-4o / GPT-4 Turbo | OpenAI | 高精度解题 |
| Claude 3.5 Sonnet | Anthropic | 长上下文支持 |
| DeepSeek Chat | DeepSeek | 中文优化 |
| Ollama | 本地 | 离线使用 |

## 📁 项目结构

```
src/
├── components/       # React 组件
├── pages/           # 页面（popup, options, etc）
├── services/        # API 和业务逻辑
├── store/           # Zustand 状态管理
├── types/           # TypeScript 类型定义
├── utils/           # 工具函数
├── manifest.json    # Chrome 扩展清单
└── index.tsx        # 入口文件

tests/
├── unit/            # 单元测试
└── integration/     # 集成测试

public/
└── icons/           # 扩展图标和资源

dxstj/               # 大学搜题酱插件ß
```

## 🤝 贡献

我们欢迎各种形式的贡献！请查看 [CONTRIBUTING.md](./CONTRIBUTING.md) 了解详细信息。

### 快速贡献流程

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交变更 (`git commit -m 'Add amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 创建 Pull Request

## 📝 许可证

本项目采用 MIT License - 详见 [LICENSE](./LICENSE) 文件。

## 🙏 致谢

感谢所有贡献者和使用者的支持！

## 📞 联系方式

- Issues：[GitHub Issues](https://github.com/Christurbo-M/SolveGo/issues)
- Discussions：[GitHub Discussions](https://github.com/Christurbo-M/SolveGo/discussions)
- 邮箱：christurbo@example.com

---

**Made with ❤️ by [christurbo](https://github.com/christurbo)**
