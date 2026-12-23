# AI 服务草稿

此服务用于本机集成与测试，尚未部署，也未进行真实模型调用。需要 Node.js 20 或以上。

## 阿里云百炼兼容性

当前代码提供 OpenAI 和百炼北京地域两个**待实测的配置选项**，默认使用 OpenAI。百炼配置通过服务端环境变量选择，不接受前端提供的服务地址或 API Key。现阶段不能将其视为已经验证或上线的服务。

阿里云官方文档说明百炼提供 [OpenAI 兼容 Responses API](https://help.aliyun.com/zh/model-studio/compatibility-with-openai-responses-api)，北京地域的业务空间专属路径使用 `https://{WorkspaceId}.cn-beijing.maas.aliyuncs.com/compatible-mode/v1/responses`。其[结构化输出文档](https://docs.modelstudio.console.alibabacloud.com/en/model-studio/qwen-structured-output)指出 Responses 的 `text.format` 支持 JSON Schema，但仅部分模型支持严格约束，部分模型还受思考模式限制。不支持 Schema 的模型可能返回 HTTP 200 却未执行结构约束。必须保留本地验证。

这只能证明接口存在兼容能力，并未证明当前请求、模型参数、复杂文章 Schema 和输出解析可直接使用。接入仍需配置相应地域的业务空间及服务端密钥，核对模型列表、Schema 和各参数的支持范围，完成真实接口的文章、答疑、错误及限流测试。还需要服务端托管、账号认证、共享限流、预算与隐私方案。没有 API 账号或密钥时，无法完成真实调用验证；网页和 GitHub Pages 不应放置密钥。地域服务可用也不代表访客访问线路得到保证。

使用百炼时，在服务端设置 `AI_PROVIDER=dashscope`、北京业务空间的 `DASHSCOPE_WORKSPACE_ID` 和 `DASHSCOPE_API_KEY`。可通过 `DASHSCOPE_MODEL` 指定模型，默认 `qwen4-max`。工作空间 ID 只能包含小写字母、数字和连字符，目标固定为官方北京业务空间域名，避免任意外发密钥。默认配置仍是 `AI_PROVIDER=openai`，相应模型与密钥使用 `OPENAI_MODEL` 和 `OPENAI_API_KEY`。

在 PowerShell 中设置服务端环境变量后启动：

```powershell
$env:OPENAI_API_KEY = '<在此填写服务端密钥>'
$env:OPENAI_MODEL = 'gpt-4.1-mini'
$env:APP_ORIGIN = 'http://127.0.0.1:8787'
node server.mjs
```

服务默认只监听 127.0.0.1:8787，不提供静态前端。同源反向代理需将前端和 `/api/` 映射到同一可信站点；正式托管时要自行部署后端，GitHub Pages 仅提供静态文件。不要把密钥写进网页、仓库、日志或用户设备。

- `POST /api/article`，JSON 为 `{"level":"A2","topic":"pets"}`。
- `POST /api/answer`，JSON 为 `{"level":"A2","article":"I see a cat.","sentence":"I see a cat.","question":"宾语是什么？"}`。

等级只接受 A2、B1、B2、C1，分别对应现有文章合同的范围。交互层可将 A1 试读映射至 A2，并将 C1+ 映射至 C1。映射用于选文，不代表测评或正式等级认证。

服务要求 JSON 与同源 Origin，逐进程按直连 IP 限制每分钟 12 次请求，限制输入长度及调用时间，使用严格结构化响应并本地核验字段和文章原句。校验不能保证教学准确性。超出质量校验的生成结果返回 502，调用端应允许重试并告知用户，切勿展示为已生成内容。

`node --test server.test.mjs` 运行不调用外部模型的测试。

公开部署前必须另行设计身份验证、跨实例共享限流、反向代理的可信客户端地址、防自动刷接口、费用限额、监控和数据保留策略。IP 限流与 Origin 检查无法代替身份认证。真实模型适配、外网部署、费用和内容准确率尚未验证。
