# 英语小天才（English Genius）

英语小天才是一个**开发试验版**英语阅读和词汇学习工具，包含本地评估、分级词表、模型文章手动交接和复习。阅读等级只是未经校准的学习起点建议，不是正式 CEFR 认证、考试成绩或精确词汇量。题目、答案和模型生成的理解题尚未完成独立审核，真实读者适配性尚未验证。

网页可在本地静态服务中运行；AI 助手或模型的使用可能需要联网和账户，取决于你选择的产品。学习进度保存在当前浏览器的本地存储中，不自动跨设备同步。生成或手动交接时，选定的模型服务会接收请求中的话题与学习线索，请先检查并自行决定是否分享。

## 本地开始

需要 Node.js 20 或以上。如果从 GitHub 获取项目：

```sh
git clone https://github.com/yoxxiiy/english-genius.git
cd english-genius
```

远程仓库不包含尚未提交或推送的本地改动。进入实际项目目录后运行：

```sh
node local-server.cjs
```

在同一台设备的浏览器打开 `http://127.0.0.1:18765/`，并保持终端运行。如果端口已被占用，先检查占用情况。也可尝试直接打开 `index.html`；`file:` 与 `http:` 下的浏览器存储可能互不相通。

完成评估后，在「今日阅读」输入话题并点击「✨ AI 生成今日文章」。有三种方式：

1. **HTTP 直连**：展开「配置模型直连」，填写 OpenAI 兼容服务的 Base URL、API Key 和模型名称。默认地址为 `https://api.openai.com/v1`，模型为 `gpt-4o-mini`；服务会请求对应的 `/chat/completions`。必须确认服务商支持 JSON 对象响应。本机 Ollama 等服务可填写 `http://127.0.0.1:11434/v1`；由于目前通过非空 Key 启用直连，无认证的本机服务仍需填写非空占位值，兼容性需自行验证。请求超时为 30 秒，若内容未通过校验最多重试一次。速度和费用由服务商、模型和网络决定，不能保证 2–5 秒。
2. **本机 Codex**：没有配置 Key 时使用本机已安装且已登录的 Codex CLI；可通过进程环境变量 `CODEX_MODEL` 选择模型。耗时取决于网络和模型，不能保证固定时间。
3. **手动备用**：在不启动服务的静态页面也可使用下方手动交接和 JSON 导入；是否需要联网取决于所选模型。

直连优先使用浏览器填写的 Key 和对应的地址、模型；若浏览器 Key 为空，则使用进程环境变量 `LLM_API_KEY`、`LLM_BASE_URL`、`LLM_MODEL`，没有环境 Key 才回退 Codex。环境变量不是自动从 `.env` 文件加载的。浏览器中的 Key 单独保存在当前来源的 `localStorage`，不会写入学习记录或代码仓库，但同源脚本和能访问浏览器配置的人员可能读取它；可在面板中清除。它只先发往本机服务，随后由本机服务发送给你配置的模型服务商；话题和学习线索也会发送给该服务商。不要把 Key 或请求发给不信任的服务。HTTP 模式失败时不会自动改用 Codex，避免意外切换模型；可清除浏览器和环境配置后重试或使用手动方式。不同服务商的接口和模型尚未真实联调。

直接打开 `file:` 的静态页面不能调用本机接口。自动检查显示的警告仍需人工核查，不代表适合读者。

文章生成要求提供逐句翻译和简短语法解析，结果需人工核查。耗时受模型、输出长度和网络影响，不能保证 15 秒内完成。

在「我的」完成快速或深度评估。展开「导出评估交接数据」，可复制文本或点击「下载 记录.json」。看板显示评估起点、当前阅读目标、最近三篇反馈和距离下一次**尝试**调整的篇数；每三篇完整的导入文章反馈会触发一次规则检查，结果也可能不变。指标和阈值均未校准，不能证明文章与读者匹配。

项目内置 A1–C1 各两篇原创练习文章，无需等待模型生成。阅读页优先选择当前目标等级中尚未读完的文章，也可点击「换一篇（题库秒开）」；读完后会循环，并可使用 AI 定制新话题。文章及题目尚未经过独立审核，等级是试验性标注，不是读者适配或正式 CEFR 水平的证明。当前内置库不覆盖 C2，可使用手动导入或 AI 定制。

## 手动备用：与 Codex 或其他 AI 助手协作

可以将整个 `skills/english-genius` 目录复制到 `~/.codex/skills/english-genius`，重启或新建 Codex 会话后使用 `$english-genius` 调用；也可以明确要求助手读取 `skills/english-genius/SKILL.md`。新会话有助于减少当前对话历史，但不会保证与其他配置、记忆或上下文完全隔离。Antigravity 等工具的兼容性尚未验证。无需把凭据放进网页；模型本身可能依赖联网、账户或其自身配置。

1. 将下载的 `记录.json` 放在项目目录。运行 `node handoff.cjs request 记录.json 科技与生活`，把标准输出保存为 UTF-8、无 BOM 的 `请求.json`。例如使用 Node 生成文件：

   ```sh
   node -e "const c=require('node:child_process'),f=require('node:fs');f.writeFileSync('请求.json',c.execFileSync(process.execPath,['handoff.cjs','request','记录.json','科技与生活']))"
   ```

2. 请助手读取 Skill 和 `请求.json`，生成符合 `english-genius/1` 的文章对象，保存为 UTF-8、无 BOM 的 `文章.json`。不要用旧服务端的 `server/reading-package.schema.json` 代替这一协议。
3. 运行 `node handoff.cjs check 请求.json 文章.json`。`reject` 表示格式或字段未通过；`review` 只表示未触发硬性拒绝，**不是质量通过或适配性证明**。核查警告，必要时修改文章并重新检查。
4. 网页「导入模型文章」需要包含 `request` 和 `article` 两个对象的 JSON，而不是单独粘贴 `文章.json`。可生成一个便于复制的文件：

   ```sh
   node -e "const f=require('node:fs');f.writeFileSync('导入.json',JSON.stringify({request:JSON.parse(f.readFileSync('请求.json','utf8')),article:JSON.parse(f.readFileSync('文章.json','utf8'))},null,2))"
   ```

   将 `导入.json` 内容粘贴到网页并导入，阅读页面显示的检查警告。之后标记生词、进入精读、完成理解题和难度反馈，再点击「精读完成」。

更详细的错误恢复和可选网关协议见 [HANDOFF.md](HANDOFF.md)。示例阅读仍然保留；项目不会自动连接 GPT 网页。

## 测试与项目状态

```sh
node --test handoff.test.cjs learning-engine.test.cjs
node --test dashboard.test.cjs
node assessment-integration-check.cjs
node test-vocabulary.cjs
```

这些检查使用模拟数据，不代替真实模型、真实浏览器或真实读者验证。未完成事项见 [DEVELOPMENT-STATUS.md](DEVELOPMENT-STATUS.md)，审核及试测材料见 [真人审核与试测指南.md](真人审核与试测指南.md)。

维护脚本位于 `tools/`：在项目根目录运行 `node tools/sync-assessment.cjs` 或 `node tools/sync-learning.cjs`，可将相应模块同步到页面；`node tools/make-review.cjs` 生成待审核题目表。同步脚本会修改 `index.html`，审核表生成脚本会覆盖同名表，请先保存已有内容。`server/` 是保留了现存测试和配置的旧服务草稿，未接入当前网页，不能作为已验证的在线服务。

词表来源与使用条件见 [data/SOURCES.md](data/SOURCES.md)：CEFR-J 需按来源要求署名；Octanove C1/C2 使用 CC BY-SA 4.0。它们不等于官方考试词书。

本地尚未提交或推送的修改不会出现在其他人克隆的仓库中，请以实际检出的文件为准。
