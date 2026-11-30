# 贡献指南

感谢你对 SolveGo 的兴趣！本文档将指导你如何有效地为这个项目做出贡献。

## 📌 行为准则

我们致力于建立一个友好、包容的社区。请在所有互动中：

- 尊重他人的想法和观点
- 保持建设性的反馈
- 承认他人的贡献
- 专注于项目的最佳利益

## 🚀 开始贡献

### 1. Fork 和克隆

```bash
# Fork 本仓库（在 GitHub 上点击 Fork 按钮）

# 克隆你的 fork
git clone https://github.com/YOUR_USERNAME/SolveGo.git
cd SolveGo

# 添加上游远程仓库
git remote add upstream https://github.com/Christurbo-M/SolveGo.git
```

### 2. 创建特性分支

```bash
# 更新主分支
git fetch upstream
git checkout main
git rebase upstream/main

# 创建新分支
git checkout -b feature/your-feature-name
```

分支命名规范：
- `feature/描述` - 新功能
- `bugfix/描述` - 错误修复
- `docs/描述` - 文档更新
- `refactor/描述` - 代码重构
- `perf/描述` - 性能优化

### 3. 开发工作流

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 在另一个终端运行测试（监听模式）
npm test -- --watch

# 检查代码质量
npm run lint
npm run type-check
```

### 4. 提交变更

#### 代码风格

我们使用 ESLint 和 Prettier 维护一致的代码风格。

```bash
# 自动格式化代码
npm run format

# 检查代码风格问题
npm run lint
```

#### 提交信息规范

遵循 Conventional Commits 格式：

```
<type>(<scope>): <subject>

<body>

<footer>
```

类型说明：
- `feat` - 新功能
- `fix` - 错误修复
- `docs` - 文档
- `style` - 代码风格（不改逻辑）
- `refactor` - 代码重构
- `perf` - 性能优化
- `test` - 添加测试
- `chore` - 构建或依赖更新

示例：
```bash
git commit -m "feat(popup): add dark mode toggle

- Implement dark mode toggle in popup UI
- Add theme persistence to local storage
- Update Tailwind config for dark mode

Closes #123"
```

## ✅ 测试

在提交之前，请确保：

```bash
# 运行所有测试
npm test

# 生成覆盖率报告
npm run test:coverage

# 查看测试 UI
npm run test:ui
```

### 编写测试

测试文件应放在 `tests/` 目录中，遵循命名约定：
- `*.test.ts` - 单元测试
- `*.spec.ts` - 集成测试

示例：
```typescript
import { describe, it, expect } from 'vitest';
import { calculateAnswer } from '../src/utils/calculate';

describe('calculateAnswer', () => {
  it('should return correct answer for math problems', () => {
    const result = calculateAnswer('2 + 2');
    expect(result).toBe(4);
  });
});
```

## 📝 文档

好的文档和代码一样重要。对于主要功能：

1. 在代码中添加 JSDoc 注释
2. 更新相关的 README 或 CONTRIBUTING 文档
3. 在 `docs/` 目录中添加详细说明

示例 JSDoc：
```typescript
/**
 * 识别题目类型
 * @param {string} questionText - 题目文本
 * @returns {QuestionType} 识别的题目类型
 * @throws {Error} 如果无法识别题目类型
 */
export function identifyQuestionType(questionText: string): QuestionType {
  // ...
}
```

## 🔄 Pull Request 流程

### 创建 PR

1. 推送你的分支到 fork
   ```bash
   git push origin feature/your-feature-name
   ```

2. 在 GitHub 上创建 Pull Request

3. 填写 PR 模板：
   ```markdown
   ## 描述
   简要描述你的更改

   ## 类型
   - [ ] 新功能
   - [ ] 错误修复
   - [ ] 文档更新
   - [ ] 性能优化
   - [ ] 重构

   ## 相关 Issue
   关闭 #（问题编号）

   ## 测试
   - [ ] 添加了新测试
   - [ ] 所有测试通过
   - [ ] 代码覆盖率未降低

   ## 检查清单
   - [ ] 代码遵循风格指南
   - [ ] 自我审查已完成
   - [ ] 文档已更新
   - [ ] 未添加新警告
   ```

### PR 审查过程

1. **自动检查**
   - CI/CD 管道运行测试和类型检查
   - ESLint 和 Prettier 检查

2. **代码审查**
   - 至少一个维护者进行代码审查
   - 可能会要求进行更改

3. **合并**
   - 所有检查通过后，PR 将被合并
   - 感谢你的贡献！

## 🐛 报告 Bug

发现 Bug？请创建一个 Issue 并包含：

1. **问题描述** - 清晰简洁的问题描述
2. **重现步骤** - 详细的步骤来重现问题
3. **预期行为** - 应该发生什么
4. **实际行为** - 实际发生了什么
5. **环境信息**
   - 浏览器版本
   - 扩展版本
   - 操作系统

示例：
```markdown
## 问题描述
截图搜题功能在某些页面上无法工作

## 重现步骤
1. 打开智慧树学习平台
2. 点击扩展图标
3. 选择"截图搜题"
4. 拍摄题目截图

## 预期行为
应显示搜索结果

## 实际行为
显示"识别失败"错误

## 环境信息
- Chrome 版本：120.0.6099.129
- 扩展版本：1.0.0
- 操作系统：macOS 14.2
```

## 💡 功能请求

有好的想法？请提出功能请求！

1. 创建 Issue，标题以 `[Feature Request]` 开头
2. 清晰描述功能需求
3. 解释为什么这个功能有用
4. 提供可能的实现思路（可选）

示例：
```markdown
## [Feature Request] 支持更多学习平台

## 描述
添加对"学堂在线"平台的支持

## 为什么需要
许多用户在学堂在线上学习，这将扩大使用范围

## 可能的实现
- 添加平台检测逻辑
- 实现选择器适配
```

## 🗂️ 项目架构

了解项目结构有助于更有效地贡献：

```
src/
├── components/      # 可复用 React 组件
├── pages/          # 扩展页面（popup, options, etc）
├── services/       # API 调用和业务逻辑
├── store/          # Zustand 状态管理
├── types/          # TypeScript 接口定义
├── utils/          # 工具函数
└── manifest.json   # Chrome 扩展清单
```

## 🔑 关键知识

### Chrome 扩展 API

- [Chrome Extension API 文档](https://developer.chrome.com/docs/extensions/)
- Manifest V3 是现代扩展标准
- Service Worker 替代了后台脚本

### 项目使用的库

- **React**: UI 组件库
- **Zustand**: 轻量级状态管理
- **Axios**: HTTP 请求
- **Tesseract.js**: 图像 OCR

## 📚 有用资源

- [项目主页](https://github.com/Christurbo-M/SolveGo)
- [Issue 跟踪](https://github.com/Christurbo-M/SolveGo/issues)
- [Discussions](https://github.com/Christurbo-M/SolveGo/discussions)
- [Chrome 扩展文档](https://developer.chrome.com/docs/extensions/)
- [React 文档](https://react.dev)
- [TypeScript 文档](https://www.typescriptlang.org/docs/)

## ❓ 问题？

- 查看现有的 Issues 和 Discussions
- 创建新 Issue 提问
- 在 Discussions 中开始讨论

## 🎉 感谢

感谢你的贡献！无论是代码、文档还是反馈，都对项目很有帮助。

---

**Happy Contributing! 🚀**
