# 英语小天才（English Genius）

英语小天才是一个**开发试验版**英语阅读和词汇学习工具，包含本地评估、分级词表、模型文章手动交接和复习。阅读等级只是未经校准的学习起点建议，不是正式 CEFR 认证、考试成绩或精确词汇量。题目、答案和模型生成的理解题尚未完成独立审核，真实读者适配性尚未验证。

网页可在本地静态服务中运行；AI 助手或模型的使用可能需要联网和账户，取决于你选择的产品。学习进度保存在当前浏览器的本地存储中，不自动跨设备同步。手动把记录、请求或文章交给外部模型时，这些内容会发送给该服务，请先检查并自行决定是否分享。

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

在「我的」完成快速或深度评估。展开「导出评估交接数据」，可复制文本或点击「下载 记录.json」。看板显示评估起点、当前阅读目标、最近三篇反馈和距离下一次**尝试**调整的篇数；每三篇完整的导入文章反馈会触发一次规则检查，结果也可能不变。指标和阈值均未校准，不能证明文章与读者匹配。

## 与 Codex 或其他 AI 助手协作

可以请本地 AI 助手**明确读取** `skills/english-genius/SKILL.md`，并按以下步骤操作。Codex 的 Skill 可按本机版本的安装方式安装；Antigravity 或其他工具是否支持该 Skill 格式尚未验证，请显式提供文件内容并自行测试。无需把凭据放进网页；模型本身可能依赖联网、账户或其自身配置。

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

更详细的错误恢复和可选网关协议见 [HANDOFF.md](HANDOFF.md)。目前没有完成真实模型联调，示例阅读仍然保留；本项目不自动替用户连接 GPT 或其他模型。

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
