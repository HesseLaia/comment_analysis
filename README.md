# 评论分析工作台：Netlify 部署版 V4

本目录是可独立部署的项目。保持黑白页面与彩色图表，保留8条真实评论的即时示例回放；新评论通过 Netlify Functions 调用 deepseek-flash。

V4新增主要处理方向、同类任务合并、人工采纳结论与完整交接导出。修改动作后恢复待复核；修改后采纳及暂不处理需说明原因。任务只在当前页面保留，请及时导出。新增 `/evaluate.html` 的18条回溯试用与计时记录，尚无人工效率测量结果。

优化范围及资源安排见 [docs/OPTIMIZATION_PLAN.md](docs/OPTIMIZATION_PLAN.md)，验证方法见 [evaluation/README.md](evaluation/README.md)，邮件备选见 [docs/EMAIL_INTRO.md](docs/EMAIL_INTRO.md)。已有线上项目只需正常推送更新，沿用原环境变量。

**不要仅把 public 文件夹拖到 Netlify Drop，当作完整实时版。**完整功能需部署 netlify/functions。推荐从 GitHub 导入，或用 Netlify CLI 同时发布页面与函数。

## 推荐：连接 GitHub，后续自动更新

1. 新建 GitHub 仓库，将本目录内文件上传到仓库根目录。根目录应能直接看到 package.json 和 netlify.toml，不要只上传压缩包。
2. Netlify 中选择导入已有项目，连接 GitHub 并选择此仓库。
3. 项目配置通常自动读取 netlify.toml。如需手填：Build command 为 `npm run build`；Publish directory 为 `public`；Functions directory 为 `netlify/functions`；Node 为24。
4. 在 Netlify 的环境变量设置中添加下面的变量，包含 Functions 运行范围及 Production 部署环境。保存后创建一次新部署。

| 变量 | 值 | 要求 |
|---|---|---|
| CHAT_API_KEY | 你自己的 DeepSeek Key | 必填，作为 secret，仅后台使用 |
| DEMO_ACCESS_CODE | 自己设定至少8位的演示访问码 | 必填；给HR的是这个码，不是API Key |
| CHAT_BASE_URL | https://api.deepseek.com | 可选，代码默认已设置 |
| CHAT_MODEL | deepseek-flash | 可选，代码默认已设置 |

密钥不放在 HTML、源码、netlify.toml 或邮件里。线上页面不再提供修改 API Key 的入口。

## 不用 GitHub：CLI 手动发布

本地需 Node.js 22或更新版本，推荐24。在本项目目录运行：

```powershell
npx netlify-cli login
npm run build
npx netlify-cli deploy --prod
```

首次按提示选择已有 Netlify 项目或新建项目；之后项目关联保存在本机 .netlify 目录。CLI 会读取 netlify.toml 的页面与函数目录。没有第三方运行依赖，不需要额外Python服务。

## 后续网页怎么更新

- **GitHub模式：**修改源文件，提交并推送到 Netlify 绑定的分支，自动重新构建部署；同一项目网址保持不变。
- **CLI模式：**在同一已关联目录再次运行 `npm run deploy`；无需每次新建项目或更换演示网址。
- 修改 Netlify 环境变量后也要创建新部署，使函数使用新值。
- 不要用仅静态拖拽的方式覆盖完整实时版，避免遗漏函数。

页面源文件在 web/；公开文件在 public/，由构建生成。改页面时改 web/，不要只改 public/，否则下次构建会覆盖。分析规则在 lib/，函数入口在 netlify/functions/。

## 发布后检查

1. Netlify 的 Functions 列表出现 analyze 和 status。
2. 用未登录的浏览器窗口打开正式网址，确认HR不需要登录Netlify；检查项目可见性。
3. 点击示例批次再回放，应立即出现8条结果，不调用模型。
4. 点击“开启实时分析”输入演示访问码，提交一条新评论，核对原文证据、主要方向和处理阶段。
5. 修改任务动作，选择“修改后采纳”并填写原因，记录后切换类别筛选再返回，确认内容保留；导出CSV核对原始建议、最终动作和复核结论。
6. 从底部指导区进入验证页，检查计时、辅助样本载入工作台、实时结果JSON导入及记录导出。邮件中放正式网址、演示访问码、简短操作说明和备用录屏。

## 演示范围与限额

- 实时每批最多5条，单条8,000字符，每批共20,000字符。
- Netlify 平台配置为每IP与站点组合每60秒最多8次分析请求；此限额不是全站共享预算或账户费用上限，平台执行也可能有短暂延迟。
- 相同输入在函数热实例中可短暂缓存15分钟，最多100条；冷启动及扩容后缓存不保证保留。
- 模型请求45秒超时，不做自动付费重试。建议在正式提交前用少量新评论验证线上适配。
- 示例始终可在浏览器直接回放；缺少环境变量、访问码错误或模型失败时，不会伪造实时分析。

## 本地检查

```powershell
npm run build
npm test
npm run dev
```

本地适配预览默认 http://127.0.0.1:4196 。不配置环境变量也可回放示例；平台限流在此本地预览中不模拟。测试使用替身模型，不调用收费API。

## 官方参考

- https://docs.netlify.com/build/functions/get-started/
- https://docs.netlify.com/build/functions/environment-variables/
- https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/
- https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/
