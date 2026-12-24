# 本地试验与模型交接

这是开发试验版，不是发布包。网页与本地校验使用现有 Node.js，不需要模型凭据；所选 AI 助手可能需要联网或账户。浏览器“我的”页完成评估后，展开“导出评估交接数据”，可复制文本或点击“下载 记录.json”。数据包含评估、阅读生词与反馈，向外部模型发送前自行检查。

在项目目录执行 `node local-server.cjs`，然后在同一台机器的浏览器打开 `http://127.0.0.1:18765/`；保持终端运行。若该端口已被占用，先排查占用，不要终止不明进程。此服务仅绑定本机，且只提供开发页面及其词表数据。

完成评估后可在「今日阅读」输入话题并点击「AI 生成今日文章」。如果填写直连 Key，本机服务将请求发送到指定的 OpenAI 兼容服务；否则优先使用服务进程的 `LLM_API_KEY` 等环境变量，再回退到已安装并登录的 Codex CLI。浏览器 Key 保存于同源本地存储，可在面板清除；环境变量不会随之清除。不要在不信任的设备上保存密钥。具体配置和隐私边界见 README。

模型须提供逐句翻译与简短语法解析，内容仍需人工核查。网络、账户、模型能力或额度不足时可使用下面的手动方式；通过 `file:` 打开页面不能使用本机接口。输出在导入前做格式和有限的难度代理检查，警告不能证明适配或评估有效性。生成耗时受网络、输出长度和模型影响，不能保证 2–5 秒完成。

## 手动交接备用

在项目目录运行：

```powershell
node -e "const c=require('node:child_process'),f=require('node:fs');f.writeFileSync('请求.json',c.execFileSync(process.execPath,['handoff.cjs','request','记录.json','猫']))"
```

明确要求 Codex 读取 `skills/english-genius/SKILL.md`，或将其中要求交给用户选择的其他模型；不要假定其他助手能自动识别该 Skill。提供 `请求.json`，将模型返回的 `english-genius/1` 文章对象保存为 UTF-8、无 BOM 的 `文章.json`（不要包括 Markdown 代码围栏）。旧的 `server/reading-package.schema.json` 属于另一种协议，不是网页导入格式。然后执行：

```powershell
node handoff.cjs check 请求.json 文章.json
```

拒绝时根据错误重新生成。`review` 只是没有触发硬性格式错误；词表覆盖、句长、语法及话题警告仍需人工检查，不能代表读者适配。将请求和文章合并为 `{"request":请求对象,"article":文章对象}`，粘贴到阅读页“导入模型文章”处。例如：

```powershell
node -e "const f=require('node:fs');f.writeFileSync('导入.json',JSON.stringify({request:JSON.parse(f.readFileSync('请求.json','utf8')),article:JSON.parse(f.readFileSync('文章.json','utf8'))},null,2))"
```

网页重新依据当前画像检查，未触发拒绝时显示警告并尝试保存在浏览器；仍需人工检查。导入不会自动调用模型或重试。模型未按格式回答时请重新要求输出 JSON。可选 `sentences` 数组提供逐句 `text`、`translation` 和 `grammar`，text 必须与网页拆出的原句完全一致；缺失时页面明确提示未提供。

网页可记录导入文章的理解练习、标词和难度反馈；“我的”页面显示最近三条及下一次尝试调整的进度。每三次完整反馈触发一次未经校准的规则检查，不一定改变目标；模型答案未经审核，建议不能当作可靠等级。词卡反馈会安排未来到期时间，点击“复习到期词汇”可查看并重新评分；这些间隔是开发期规则，尚无真实试测。数据保存在浏览器本地，清除浏览器数据可能丢失。

## 可选的模型网关接口

`node model-adapter.mjs <网关URL> 请求.json` 会向用户自行提供的网关 POST 原样 `english-genius/1` 请求，网关必须返回符合上述 article 格式的 JSON；成功时输出可直接粘贴到网页的包含 request、article、check 的 JSON。非本机网关要求 HTTPS，禁止重定向，有超时和响应大小限制。若网关要求 Bearer 认证，用户可自行在进程环境设置 `ENGLISH_GENIUS_GATEWAY_TOKEN`；代码不创建或保存凭据。不要向不信任的网关发送画像。该接口不等同于 OpenAI、ChatGPT 或任何具体模型厂商的 API，必须由用户实现或选择符合协议的网关，尚未与真实网关联调。调用失败时先检查网关可用性、协议及 JSON；不会自动重试。

Codex 使用者可将整个 `skills/english-genius` 文件夹复制到 `~/.codex/skills/english-genius`，新建 Codex 会话后使用 `$english-genius` 调用。新会话减少当前对话历史，但不保证配置、记忆或其他上下文完全隔离。该 Skill 不是可直接上传即自动接通的 GPT 包；其他模型兼容性需单独验证。
