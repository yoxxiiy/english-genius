# 英语小天才（English Genius）

**英语小天才**是一个纯前端、隐私优先的自适应英语分级阅读与词汇记忆工具。它结合了本地能力评估、CEFR-J / Octanove 分级词表、预生成分级题库，以及支持**本地 AI 助手（Codex CLI）与兼容接口直连**的闭环学习引擎。

> **状态说明**：本项目目前为开发试验版。内置测评与难度自适应规则尚未经过大规模标准化校准，仅供日常学习辅助，不替代官方 CEFR 认证或正式语言考试；所有学习记录与密钥均存储在本地，不上传任何第三方云端。

---

## ✨ 核心亮点

1. **千人千面的动态难度闭环**
   - 在「我的」完成快速（10 题）或深度（40 题）评估，确定初始阅读起点。
   - 每次完成精读后，系统会自动综合你的**理解题正确率、生词标记率与主观难度反馈（容易 / 合适 / 困难）**；每满 3 篇触发一次动态评估，自动微调下一阶段的目标等级（`readingTarget`）。
2. **题库秒开 + AI 定制双引擎**
   - **内置题库秒开**：预置 A1–C1 各等级分级短文与配套解析，零等待即点即读。
   - **AI 按需定制**：输入任意感兴趣的话题，即可通过 **OpenAI 兼容接口直连** 或 **本机 Codex CLI** 生成专属分级短文、理解选择题及逐句翻译语法解析。
3. **沉浸式阅读与间隔记忆（SRS）**
   - 阅读时点击生词直接加入生词本，支持逐句对照翻译与语法拆解。
   - 生词卡片内置到期时间调度，在复习面板中按熟悉度评分，持续巩固记忆。
4. **纯本地运行与防上下文污染设计**
   - 零外部数据库依赖，学习进度保存在当前浏览器 `localStorage`。
   - AI 出题采用无状态独立会话（仅传入当前画像与近期反馈快照），避免长对话导致的规则遗忘与上下文污染。

---

## 🚀 快速开始

### 环境准备
- 安装 **Node.js 20** 或更高版本。

### 1. 克隆并启动本地服务
```bash
git clone https://github.com/yoxxiiy/english-genius.git
cd english-genius
node local-server.cjs
```
启动后，在浏览器访问 **[http://127.0.0.1:18765/](http://127.0.0.1:18765/)**（保持终端运行即可；直接双击打开 `index.html` 仅可使用内置题库，无法调用本机 AI 接口）。

### 2. 开始学习与定制文章
1. **初始评估**：进入「我的」页面完成评估，查看动态难度匹配看板。
2. **题库秒开阅读**：进入「今日阅读」，系统会自动推荐当前目标等级的未读文章，也可点击 **「换一篇（题库秒开）」** 切换。
3. **AI 定制新话题**：输入你想读的话题，点击 **「✨ AI 生成今日文章」**，支持以下三种接入方式：
   - **方式一：HTTP 模型直连（推荐，响应最快）**
     展开「配置模型直连」，填入兼容 OpenAI 格式的 `Base URL`（默认 `https://api.openai.com/v1`，也支持 DeepSeek、OpenRouter 或本地 Ollama `http://127.0.0.1:11434/v1`）、`API Key` 与模型名（默认 `gpt-4o-mini`）。密钥仅保存在当前浏览器本地，不会写入代码仓库。
   - **方式二：本机 Codex CLI 零配置生成**
     不填写 API Key 时，本地服务会自动调用本机已登录的 Codex CLI 生成文章并执行本地校验（可通过环境变量 `CODEX_MODEL` 指定模型）。
   - **方式三：纯离线手动交接**
     导出 `记录.json` 后交由任意 AI 助手按 `skills/english-genius/SKILL.md` 协议生成 JSON 并粘贴导入。

---

## 🧩 作为 Codex Skill 独立使用

如果你想在终端任意目录直接唤醒英语私教进行答疑或出题，可将项目内置的 Skill 安装到全局目录：

```bash
# 将技能文件夹复制到本机 Codex 全局目录
cp -r skills/english-genius ~/.codex/skills/english-genius
```
重启或新建 Codex 会话后，输入 **`$english-genius`** 并附上导出的 `记录.json` 即可开始独立会话学习。手动生成与校验命令详见 [HANDOFF.md](HANDOFF.md)。

---

## 📂 项目结构与测试

```text
├── index.html                 # 主应用界面（评估、阅读、精读、词卡、看板）
├── local-server.cjs           # 本地静态服务与 AI 生成桥接接口（仅监听 127.0.0.1）
├── learning-engine.cjs        # 画像构建、文章校验与动态难度调整核心引擎
├── assessment-module.js       # 本地分级评估题库与计分模块
├── handoff.cjs                # 命令行学习记录导出与文章校验工具
├── data/                      # 分级词表（CEFR-J / Octanove）与预生成文章库
├── skills/english-genius/     # Codex Skill 规范（SKILL.md）与严格输出 Schema
└── tools/                     # 题目同步与审核表生成脚本
```

### 运行本地自动化测试
```bash
node --test handoff.test.cjs learning-engine.test.cjs dashboard.test.cjs
node assessment-integration-check.cjs
node test-vocabulary.cjs
```

### 开源声明与参考
- **词表来源**：遵循 [data/SOURCES.md](data/SOURCES.md) 署名要求，包含 CEFR-J Vocabulary Profile 与 Octanove C1/C2（CC BY-SA 4.0）。
- **其他文档**：接口与错误恢复见 [HANDOFF.md](HANDOFF.md)，能力盘点见 [DEVELOPMENT-STATUS.md](DEVELOPMENT-STATUS.md)，人工审核流程见 [真人审核与试测指南.md](真人审核与试测指南.md)。
