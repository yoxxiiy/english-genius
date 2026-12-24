# 英语小天才（English Genius）

**英语小天才**是一个纯前端、隐私优先的自适应英语分级阅读与词汇记忆工具。它结合了本地能力评估、CEFR-J / Octanove 分级词表、预生成分级题库，以及支持**本地 AI 助手（Codex CLI）与兼容接口直连**的闭环学习引擎。

> **状态说明**：本项目目前为开发试验版。内置测评与难度自适应规则尚未经过大规模标准化校准，仅供日常学习辅助，不替代官方 CEFR 认证或正式语言考试；学习记录保存在当前浏览器本地；使用模型服务时，相关话题和学习线索会发送给所选服务商，直连密钥也会发送给该服务商。

---

## ✨ 核心亮点

1. **千人千面的动态难度闭环**
   - 在「我的」完成快速或深度评估，确定初始阅读起点。
   - 每次完成精读后，系统会自动综合你的**理解题正确率、生词标记率与主观难度反馈（容易 / 合适 / 困难）**；每满 3 篇符合条件的导入文章反馈触发一次规则检查，目标等级（`readingTarget`）可能保持不变。
2. **题库秒开 + AI 定制双引擎**
   - **内置题库秒开**：预置 A1–C1 各等级分级短文与配套解析，零等待即点即读。
   - **AI 按需定制**：输入任意感兴趣的话题，即可通过 **OpenAI 兼容接口直连** 或 **本机 Codex CLI** 生成专属分级短文、理解选择题及逐句翻译语法解析。
3. **沉浸式阅读与间隔记忆（SRS）**
   - 阅读时点击生词直接加入生词本，支持逐句对照翻译与语法拆解。
   - 生词卡片内置到期时间调度，在复习面板中按熟悉度评分，持续巩固记忆。
4. **纯本地运行与防上下文污染设计**
   - 零外部数据库依赖，学习进度保存在当前浏览器 `localStorage`。
   - AI 出题采用无状态独立会话（仅传入当前画像与近期反馈快照），减少传入的历史上下文，但不能保证完全隔离。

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
   - **方式一：HTTP 模型直连**
     展开「配置模型直连」，填入兼容 OpenAI 格式的 `Base URL`（默认 `https://api.openai.com/v1`，可尝试 DeepSeek、OpenRouter 或本地 Ollama `http://127.0.0.1:11434/v1`）、`API Key` 与模型名（默认 `gpt-4o-mini`）。密钥保存在当前浏览器本地，并通过本地服务发送给所配置的模型服务商；兼容性、费用与速度取决于服务商。
   - **方式二：本机 Codex CLI 零配置生成**
     不填写 API Key 时，本地服务会自动调用本机已登录的 Codex CLI 生成文章并执行本地校验（可通过环境变量 `CODEX_MODEL` 指定模型）。
   - **方式三：手动交接**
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

## 手动备用：与 Codex 或其他 AI 助手协作

可以将整个 `skills/english-genius` 目录复制到 `~/.codex/skills/english-genius`，重启或新建 Codex 会话后使用 `$english-genius` 调用；也可以明确要求助手读取 `skills/english-genius/SKILL.md`。新会话有助于减少当前对话历史，但不会保证与其他配置、记忆或上下文完全隔离。Antigravity 等工具的兼容性尚未验证。无需把凭据放进网页；模型本身可能依赖联网、账户或其自身配置。

1. 将下载的 `记录.json` 放在项目目录。运行 `node handoff.cjs request 记录.json 科技与生活`，把标准输出保存为 UTF-8、无 BOM 的 `请求.json`。例如使用 Node 生成文件：

   ```sh
   node -e "const c=require('node:child_process'),f=require('node:fs');f.writeFileSync('请求.json',c.execFileSync(process.execPath,['handoff.cjs','request','记录.json','科技与生活']))"
   ```

2. 请助手读取 Skill 和 `请求.json`，生成符合 `english-genius/1` 的文章对象，保存为 UTF-8、无 BOM 的 `文章.json`。请以该 Skill 定义的协议为准。
3. 运行 `node handoff.cjs check 请求.json 文章.json`。`reject` 表示格式或字段未通过；`review` 只表示未触发硬性拒绝，**不是质量通过或适配性证明**。核查警告，必要时修改文章并重新检查。
4. 网页「导入模型文章」需要包含 `request` 和 `article` 两个对象的 JSON，而不是单独粘贴 `文章.json`。可生成一个便于复制的文件：

   ```sh
   node -e "const f=require('node:fs');f.writeFileSync('导入.json',JSON.stringify({request:JSON.parse(f.readFileSync('请求.json','utf8')),article:JSON.parse(f.readFileSync('文章.json','utf8'))},null,2))"
   ```

   将 `导入.json` 内容粘贴到网页并导入，阅读页面显示的检查警告。之后标记生词、进入精读、完成理解题和难度反馈，再点击「精读完成」。

更详细的错误恢复和可选网关协议见 [HANDOFF.md](HANDOFF.md)。示例阅读仍然保留；项目不会自动连接 GPT 网页。

## 测试与项目状态

```sh
node -e "const fs=require('node:fs'),c=require('node:child_process');const t=fs.readdirSync('.').filter(x=>/\.test\.(cjs|mjs)$/.test(x));process.exit(c.spawnSync(process.execPath,['--test',...t],{stdio:'inherit'}).status ?? 1)"
node assessment-integration-check.cjs
node test-vocabulary.cjs
```

这些检查使用模拟数据，不代替真实模型、真实浏览器或真实读者验证。评估题目、内置文章及模型生成内容仍需独立审核，评分与难度规则仍需真实读者试测和校准，自动匹配不证明适合真实读者。

维护脚本位于 `tools/`：在项目根目录运行 `node tools/sync-assessment.cjs` 或 `node tools/sync-learning.cjs`，可将相应模块同步到页面；`node tools/make-review.cjs` 生成待审核题目表。同步脚本会修改 `index.html`，审核表生成脚本会覆盖同名表，请先保存已有内容。

词表来源与使用条件见 [data/SOURCES.md](data/SOURCES.md)：CEFR-J 需按来源要求署名；Octanove C1/C2 使用 CC BY-SA 4.0。它们不等于官方考试词书。

本地尚未提交或推送的修改不会出现在其他人克隆的仓库中，请以实际检出的文件为准。
