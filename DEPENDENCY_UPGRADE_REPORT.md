# npm 依赖升级评估（2026-09-22）

检查全部 72 个直接依赖（含 devDependencies 与 npm 别名），核对 npm 官方 registry 的 latest、engines、peerDependencies，并审计完整锁文件依赖树。仅使用稳定版本。PNPM 固定 10.18.3，Node 声明维持 >=20.9.0；本机验证环境为 Node 22.23.2，不代表已经实测 Node 20。

## 逐包结果

| 包                            | 原声明        | 本次声明      | 最新稳定版 | 评估                                                                                                             |
| ----------------------------- | ------------- | ------------- | ---------- | ---------------------------------------------------------------------------------------------------------------- |
| @aws-sdk/client-s3            | ^3.1127.0     | ^3.1137.0     | 3.1137.0   | 升级：同主版本更新，安装后执行类型、构建和逻辑回归。                                                             |
| @babel/runtime                | ^7.29.7       | ^7.29.7       | 8.0.5      | 保留 Babel 7，与 @babel/core 7 及现有全局 override 配套；Babel 8 需整体迁移。                                    |
| @codemirror/lang-markdown     | ^6.5.2        | ^6.5.2        | 6.5.2      | 已是最新稳定版。                                                                                                 |
| @hookform/resolvers           | ^4.1.3        | ^5.9.1        | 5.9.1      | 升级：v5.9.1 声明支持 Zod ^3.25 和 react-hook-form ^7.55，当前表单无输入/输出转换。                              |
| @langchain/core               | ^1.2.9        | ^1.2.12       | 1.2.12     | 升级：同主版本更新，安装后执行类型、构建和逻辑回归。                                                             |
| @langchain/openai             | 1.5.8         | 1.5.8         | 1.5.13     | 保留：1.5.9 起要求 Node >=22，项目仍声明 >=20.9。                                                                |
| @modelcontextprotocol/client  | 2.0.0         | 2.0.0         | 2.0.0      | 已是最新稳定版。                                                                                                 |
| @radix-ui/react-accordion     | ^1.2.20       | ^1.2.20       | 1.2.20     | 已是最新稳定版。                                                                                                 |
| @radix-ui/react-alert-dialog  | ^1.1.23       | ^1.1.23       | 1.1.23     | 已是最新稳定版。                                                                                                 |
| @radix-ui/react-checkbox      | ^1.3.11       | ^1.3.11       | 1.3.11     | 已是最新稳定版。                                                                                                 |
| @radix-ui/react-collapsible   | ^1.1.20       | ^1.1.20       | 1.1.20     | 已是最新稳定版。                                                                                                 |
| @radix-ui/react-dialog        | ^1.1.23       | ^1.1.23       | 1.1.23     | 已是最新稳定版。                                                                                                 |
| @radix-ui/react-dropdown-menu | ^2.1.24       | ^2.1.24       | 2.1.24     | 已是最新稳定版。                                                                                                 |
| @radix-ui/react-label         | ^2.1.15       | ^2.1.15       | 2.1.15     | 已是最新稳定版。                                                                                                 |
| @radix-ui/react-popover       | ^1.1.23       | ^1.1.23       | 1.1.23     | 已是最新稳定版。                                                                                                 |
| @radix-ui/react-scroll-area   | ^1.2.18       | ^1.2.18       | 1.2.18     | 已是最新稳定版。                                                                                                 |
| @radix-ui/react-select        | ^2.3.7        | ^2.3.7        | 2.3.7      | 已是最新稳定版。                                                                                                 |
| @radix-ui/react-separator     | ^1.1.15       | ^1.1.15       | 1.1.15     | 已是最新稳定版。                                                                                                 |
| @radix-ui/react-slider        | ^1.4.7        | ^1.4.7        | 1.4.7      | 已是最新稳定版。                                                                                                 |
| @radix-ui/react-slot          | ^1.3.3        | ^1.3.3        | 1.3.3      | 已是最新稳定版。                                                                                                 |
| @radix-ui/react-switch        | ^1.3.7        | ^1.3.7        | 1.3.7      | 已是最新稳定版。                                                                                                 |
| @radix-ui/react-tabs          | ^1.1.21       | ^1.1.21       | 1.1.21     | 已是最新稳定版。                                                                                                 |
| @radix-ui/react-tooltip       | ^1.2.16       | ^1.2.16       | 1.2.16     | 已是最新稳定版。                                                                                                 |
| @types/jsonwebtoken           | ^9.0.10       | ^9.0.10       | 9.0.10     | 已是最新稳定版。                                                                                                 |
| @types/qrcode                 | ^1.5.6        | ^1.5.6        | 1.5.6      | 已是最新稳定版。                                                                                                 |
| @uiw/react-codemirror         | ^4.25.11      | ^4.25.11      | 4.25.11    | 已是最新稳定版。                                                                                                 |
| @vvo/tzdb                     | ^6.198.0      | ^6.198.0      | 6.198.0    | 已是最新稳定版。                                                                                                 |
| basic-ftp                     | ^5.3.1        | ^6.2.1        | 6.2.1      | 升级：v6 默认拒绝独立传输主机，提高 FTP bounce 防护；现有构造器和方法调用保持兼容。这类特殊 FTP 部署需另行适配。 |
| class-variance-authority      | ^0.7.1        | ^0.7.1        | 0.7.1      | 已是最新稳定版。                                                                                                 |
| clsx                          | ^2.1.1        | ^2.1.1        | 2.1.1      | 已是最新稳定版。                                                                                                 |
| date-fns                      | ^4.4.0        | ^4.4.0        | 4.4.0      | 已是最新稳定版。                                                                                                 |
| date-fns-tz                   | ^3.2.0        | ^3.2.0        | 3.2.0      | 已是最新稳定版。                                                                                                 |
| diff                          | ^8.0.4        | ^9.0.0        | 9.0.0      | 升级：当前仅使用 diffChars/diffWords/diffLines，v9 的 patch API 和 ES5 变更不涉及现有调用。                      |
| jsonwebtoken                  | ^9.0.3        | ^9.0.3        | 9.0.3      | 已是最新稳定版。                                                                                                 |
| lucide-react                  | ^0.476.0      | ^0.476.0      | 1.47.0     | 保留：0.x 到 1.x 跨越较多图标与导出变更，广泛用于工具页；需专门进行图标及视觉回归，本次不强推。                  |
| lunar-javascript              | ^1.7.7        | ^1.7.7        | 1.7.7      | 已是最新稳定版。                                                                                                 |
| mermaid                       | ^11.17.2      | ^11.17.2      | 12.0.0     | 保留：12 要求 Node >=22.12。                                                                                     |
| next                          | 16.3.4        | 16.3.5        | 16.3.5     | 升级：同主版本更新，安装后执行类型、构建和逻辑回归。                                                             |
| next-intl                     | ^4.14.2       | ^4.14.6       | 4.14.6     | 升级：同主版本更新，安装后执行类型、构建和逻辑回归。                                                             |
| next-themes                   | ^0.4.6        | ^0.4.6        | 0.4.6      | 已是最新稳定版。                                                                                                 |
| next-turnstile                | ^1.0.7        | ^1.0.7        | 1.0.7      | 已是最新稳定版。                                                                                                 |
| openai                        | ^4.104.0      | ^4.104.0      | 7.21.0     | 保留：7 要求 Node >=22；业务使用 LangChain，独立 SDK 的清理另行处理。                                            |
| pinyin-pro                    | ^3.29.3       | ^3.29.4       | 3.29.4     | 升级：同主版本更新，安装后执行类型、构建和逻辑回归。                                                             |
| qrcode                        | ^1.5.4        | ^1.5.4        | 1.5.4      | 已是最新稳定版。                                                                                                 |
| react                         | ^19.2.8       | ^19.3.0       | 19.3.0     | 升级：同主版本更新，安装后执行类型、构建和逻辑回归。                                                             |
| react-day-picker              | ^9.14.0       | ^9.14.0       | 10.0.1     | 保留：v10 删除旧 classNames/组件槽位，本地 Calendar 使用 table 样式键，需要迁移及视觉回归。                      |
| react-dom                     | ^19.2.8       | ^19.3.0       | 19.3.0     | 升级：同主版本更新，安装后执行类型、构建和逻辑回归。                                                             |
| react-hook-form               | ^7.87.0       | ^7.88.0       | 7.88.0     | 升级：同主版本更新，安装后执行类型、构建和逻辑回归。                                                             |
| react-markdown                | ^10.1.0       | ^10.1.0       | 10.1.0     | 已是最新稳定版。                                                                                                 |
| rehype-unwrap-images          | ^1.0.0        | ^1.0.0        | 1.0.0      | 已是最新稳定版。                                                                                                 |
| remark-gfm                    | ^4.0.1        | ^4.0.1        | 4.0.1      | 已是最新稳定版。                                                                                                 |
| sonner                        | ^2.0.8        | ^2.0.8        | 2.0.8      | 已是最新稳定版。                                                                                                 |
| sql-formatter                 | ^15.8.2       | ^15.8.2       | 15.8.2     | 已是最新稳定版。                                                                                                 |
| ssh2-sftp-client              | ^12.1.1       | ^12.1.1       | 12.1.1     | 已是最新稳定版。                                                                                                 |
| tailwind-merge                | ^2.6.0        | ^2.6.1        | 3.7.0      | 保留 2.x，与 Tailwind 3 配套；仅将声明下限对齐已锁定的 2.6.1。                                                   |
| tailwindcss-animate           | ^1.0.7        | ^1.0.7        | 1.0.7      | 已是最新稳定版。                                                                                                 |
| undici                        | 6.28.1        | 6.28.1        | 8.10.2     | 保留：8 要求 Node >=22.19；MCP 网络安全代码依赖 Agent/fetch。                                                    |
| vkbeautify                    | ^0.99.3       | ^0.99.3       | 0.99.3     | 已是最新稳定版。                                                                                                 |
| zod                           | ^3.25.76      | ^3.25.76      | 4.6.5      | 保留：业务表单和 API 使用 v3，v4 的错误结构、默认值及对象处理需要专项回归；独立测试别名 zod4 升级。              |
| @modelcontextprotocol/server  | 2.0.0         | 2.0.0         | 2.0.0      | 已是最新稳定版。                                                                                                 |
| @playwright/test              | ^1.63.0       | ^1.63.0       | 1.63.0     | 已是最新稳定版。                                                                                                 |
| @types/node                   | ^20.19.43     | ^20.19.43     | 26.6.2     | 保留 Node 20 类型基线，避免引入运行时不存在的 API。                                                              |
| @types/react                  | ^19.2.18      | ^19.3.0       | 19.3.0     | 升级：同主版本更新，安装后执行类型、构建和逻辑回归。                                                             |
| @types/react-dom              | ^19.2.7       | ^19.3.0       | 19.3.0     | 升级：同主版本更新，安装后执行类型、构建和逻辑回归。                                                             |
| @types/ssh2-sftp-client       | ^9.0.6        | ^9.0.6        | 9.0.6      | 已是最新稳定版。                                                                                                 |
| eslint                        | ^9.39.5       | ^9.39.5       | 10.11.0    | 保留：10 要求 Node ^20.19 / ^22.13 / >=24，高于声明的最低版本；9 已停止支持，应与运行时升级一起处理。            |
| eslint-config-next            | 16.3.4        | 16.3.5        | 16.3.5     | 升级：同主版本更新，安装后执行类型、构建和逻辑回归。                                                             |
| postcss                       | ^8.5.28       | ^8.5.28       | 8.5.28     | 已是最新稳定版。                                                                                                 |
| prettier                      | ^3.9.6        | ^3.9.8        | 3.9.8      | 升级：同主版本更新，安装后执行类型、构建和逻辑回归。                                                             |
| tailwindcss                   | ^3.4.19       | ^3.4.19       | 4.3.3      | 保留：AGENTS.md 明确要求 Tailwind 3，不主动迁移 v4。                                                             |
| typescript                    | ^5.9.3        | ^5.9.3        | 7.0.2      | 保留：5 到 7 跨两个主版本，需核对编译选项及 ESLint TypeScript 解析器支持范围，单独迁移。                         |
| zod4                          | npm:zod@4.5.4 | npm:zod@4.6.5 | 4.6.5      | 升级：同主版本更新，安装后执行类型、构建和逻辑回归。                                                             |

## overrides 与安全

升级 @codemirror/state 6.7.4 → 6.7.5、DOMPurify 3.4.14 → 3.4.15、yaml 2.9.0 → 2.9.1。新增 baseline-browser-mapping@>=2.0.0 <2.11.0 → 2.11.25，仅覆盖漏洞区间。其余 overrides 保留已有安全修复下限，不把传递依赖强行替换为不兼容的大版本。

升级前官方 audit 报告 1 项中危：GHSA-w5vr-8v7q-w6rv，路径 next → baseline-browser-mapping 2.10.21。默认 npmmirror 缺少 audit endpoint，审计已改用 npm 官方源，未修改用户全局 registry。

## 参考来源

- [npm 官方 registry](https://registry.npmjs.org/)：全部包的版本、引擎和 peer 信息。
- [Tailwind Merge v3 迁移说明](https://github.com/dcastil/tailwind-merge/blob/main/docs/changelog/v2-to-v3-migration.md)
- [DayPicker v10 迁移说明](https://daypicker.dev/upgrading)
- [basic-ftp v6 变更](https://github.com/patrickjuchli/basic-ftp/releases/tag/v6.0.0)
- [diff 发布记录](https://github.com/kpdecker/jsdiff/blob/master/release-notes.md)
- [baseline-browser-mapping 安全公告](https://github.com/advisories/GHSA-w5vr-8v7q-w6rv)

## 验证结果与边界

- 共检查 72 个直接依赖；调整 17 个依赖声明，其中 16 个实际升级，tailwind-merge 仅提高声明下限（锁文件原已为 2.6.1）。
- `corepack pnpm install --frozen-lockfile`：通过，无 peer dependency 冲突提示。
- `corepack pnpm typecheck`：通过。
- `corepack pnpm lint`：通过，0 错误、64 条警告，未对业务代码自动修复。
- `corepack pnpm exec playwright test --config playwright.unit.config.ts`：47/47 通过，不启动开发服务器。
- `corepack pnpm build`：通过，包含中英文页面、API 路由和 SEO 静态产物生成。
- 补充运行检查：Zod 3 + resolver 5 的有效/无效 URL 校验通过；diff 9 三种比较函数均可重建原始中文输入；basic-ftp 6 构造器及超时参数检查通过。
- `corepack pnpm audit --registry=https://registry.npmjs.org --json`：943 个依赖条目，0 漏洞。
- 未执行浏览器 E2E、真实 FTP/S3/OpenAI 外部连接及 Node 20 环境测试；构造器检查不代表实际 FTP 传输验收。
- 安装仍提示 ESLint 9 停止支持，以及三个传递依赖 deprecated：@ungap/structured-clone、glob、node-domexception；deprecated 与安全漏洞分别评估。
- 用户原有文本对比页面改动保留。0.1.46 提交仅包含依赖与发布文档，未推送或部署。

## 提交前复核

- 版本：0.1.46。
- 对比原锁文件，新增包条目的 Node engines 均接受 20.9.0；这是声明检查，不能替代 Node 20 运行验证。
- 核对 React、React DOM 及类型包版本一致，Zod 3 与 resolver 5 配套，Next.js 与 eslint-config-next 同步。
- 未发现阻塞本次依赖升级提交的问题；FTP 独立传输主机行为变化和未完成的外部连接、浏览器验证仍以上述边界为准。

## 0.1.47 追加复核（2026-10-08）

本节记录本次工作区中的实际依赖变更与兼容性复核，不替换上文 0.1.46 的历史检查结果，也不声称全部包已升级到当前 latest。PNPM 继续固定 `10.18.3`，Node.js 声明维持 `20.9.0+`，Tailwind CSS 保持 3.4。

### 本次直接依赖变更

| 包                              | 0.1.46 声明 | 0.1.47 声明 |
| ------------------------------- | ----------- | ----------- |
| `@aws-sdk/client-s3`            | `^3.1137.0` | `^3.1147.0` |
| `@langchain/core`               | `^1.2.12`   | `^1.2.17`   |
| `@modelcontextprotocol/client`  | `2.0.0`     | `2.3.1`     |
| `@radix-ui/react-accordion`     | `^1.2.20`   | `^1.2.21`   |
| `@radix-ui/react-alert-dialog`  | `^1.1.23`   | `^1.1.24`   |
| `@radix-ui/react-checkbox`      | `^1.3.11`   | `^1.3.12`   |
| `@radix-ui/react-collapsible`   | `^1.1.20`   | `^1.1.21`   |
| `@radix-ui/react-dialog`        | `^1.1.23`   | `^1.2.0`    |
| `@radix-ui/react-dropdown-menu` | `^2.1.24`   | `^2.1.25`   |
| `@radix-ui/react-label`         | `^2.1.15`   | `^2.1.16`   |
| `@radix-ui/react-popover`       | `^1.1.23`   | `^1.2.0`    |
| `@radix-ui/react-scroll-area`   | `^1.2.18`   | `^1.3.0`    |
| `@radix-ui/react-select`        | `^2.3.7`    | `^2.3.8`    |
| `@radix-ui/react-separator`     | `^1.1.15`   | `^1.1.16`   |
| `@radix-ui/react-slider`        | `^1.4.7`    | `^1.5.0`    |
| `@radix-ui/react-slot`          | `^1.3.3`    | `^1.4.0`    |
| `@radix-ui/react-switch`        | `^1.3.7`    | `^1.3.8`    |
| `@radix-ui/react-tabs`          | `^1.1.21`   | `^1.1.22`   |
| `@radix-ui/react-tooltip`       | `^1.2.16`   | `^1.3.0`    |
| `@uiw/react-codemirror`         | `^4.25.11`  | `^4.25.12`  |
| `basic-ftp`                     | `^6.2.1`    | `^6.2.2`    |
| `next-intl`                     | `^4.14.6`   | `^4.14.9`   |
| `react-hook-form`               | `^7.88.0`   | `^7.89.0`   |
| `sql-formatter`                 | `^15.8.2`   | `^15.9.0`   |
| `@modelcontextprotocol/server`  | `2.0.0`     | `2.3.1`     |
| `@playwright/test`              | `^1.63.0`   | `^1.64.0`   |
| `postcss`                       | `^8.5.28`   | `^8.5.29`   |
| `prettier`                      | `^3.9.8`    | `^3.9.9`    |

### 兼容性与暂缓项

- `@langchain/openai 1.6.2` 的已安装包及锁文件均声明 Node.js `>=22`；恢复固定 `1.5.8`，以保留项目现有运行时基线。
- Next.js / eslint-config-next `16.4.0` 的 ESLint 依赖范围引入 TypeScript ESLint 8.56+，其 `eslint-visitor-keys 5` 要求 Node.js `20.19+`。保留两者 `16.3.5`，通过 `eslint-config-next>typescript-eslint: 8.49.0` 固定兼容的工具链，避免重新解析锁文件时再次引入更高 Node 要求。
- 对比原锁文件，检查新增依赖包的 Node engines 是否接受 `20.9.0`；该声明检查不能替代 Node 20 实际运行验证。
- 更新 DOMPurify 至 `3.4.16`、PostCSS 至 `8.5.29`，提高 brace-expansion 的限定版本下限，并限制 sharp 0.35 的兼容补丁版本。本次未重新执行 npm 官方 audit，不能沿用 0.1.46 的零漏洞结论。

### 本次验证范围

本机使用 Node.js 22.23.2，提交前复核结果如下：

- `corepack pnpm typecheck`：通过。
- `corepack pnpm lint`：通过，0 错误、64 条现有警告。
- `corepack pnpm format:check`：通过。
- `corepack pnpm build`：通过，完成 81 个静态页面及中英文工具、API 和 SEO 路由生成。
- `corepack pnpm exec playwright test --config=playwright.unit.config.ts`：62/62 通过。
- 对比原锁文件，新增包的 Node engines 均接受 `20.9.0`。

域名检测逻辑回归覆盖输入校验、DNS 安全检查、HTTP 重定向、RDAP 解析、人机验证凭证、连接回退与超时清理。真实 IANA HTTPS 请求及 TLS 检测在 IPv6 优先、IPv4 可用的环境中成功回退。

未执行浏览器 E2E、Node 20 环境运行或真实 FTP/S3/OpenAI 服务验证；新增浏览器用例不等于已完成浏览器验收。

## Dependabot 安全修复（2026-11-12）

GitHub 当前开放 31 条告警，涉及 Next.js、Undici、DOMPurify、KaTeX 和 Zod。另用 npm 官方 registry 审计完整锁文件，发现 PostCSS Selector Parser、Glob、Minimatch 等新增告警；修复前共报告 24 项漏洞，修复后 917 个依赖条目中为 0 项。

### 修复与兼容性

- Next.js 与 eslint-config-next：`16.3.5` → `16.4.1`，保留 `typescript-eslint 8.49.0` 的兼容性 override。
- Undici：`6.28.1` → `6.29.1`，保持 6.x 的 Agent/fetch API 和 Node 20 支持。
- DOMPurify：`3.4.16` → `3.4.17`；限定 Mermaid 的 KaTeX 为 `0.18.2`，保留 Mermaid 11。
- Zod：将业务依赖 `3.25.76` 和测试别名 `4.6.5` 统一为 `4.6.7`，为完整依赖树设置修复下限；适配 MCP 的两处 `z.record` 键类型，测试直接导入 `zod`。
- 移除仓库未直接使用、且 peer 约束限制 Zod 3 的 `openai 4.104.0`；LangChain 原有的 OpenAI 6.49.0 仍由其依赖管理。
- PostCSS Selector Parser 6.x 的安全下限提高至 `6.1.5`；限定漏洞范围，将 Glob 9–14.0.1 替换为 `14.0.2`、Minimatch 7–11.0.0 替换为 `11.0.1`，保留旧版 Minimatch 3。
- PNPM 维持 `10.18.3`，Node.js 声明维持 `20.9.0+`，Tailwind CSS 维持 3.4。新增锁文件包中声明的 Node engines 均接受 20.9.0；这不能代替 Node 20 实际运行验证。

### 本次验证

本机使用 Node.js 22.23.4，未启动开发服务。

- `corepack pnpm install --frozen-lockfile`：通过，无 peer 冲突。
- `corepack pnpm typecheck`：通过。
- `corepack pnpm lint`：通过，0 错误、64 条现有警告。
- 本次修改的依赖、API 和测试文件通过 Prettier 检查。
- `corepack pnpm build`：通过，完成 81 个静态页面及中英文工具、API 和 SEO 路由生成。
- `corepack pnpm exec playwright test --config playwright.unit.config.ts`：66/66 通过，包含新增的 MCP 参数、Registry 密码剔除、API 表单 URL/Resolver 回归。
- 设置 `PLAYWRIGHT_BASE_URL=http://127.0.0.1:9`，仅运行 MCP security / protocol adapter 用例：9/9 通过；未启动服务器或浏览器。
- 使用上游实际依赖解析路径验证 Sucrase → Glob 文件发现、TypeScript ESTree → Minimatch 路径匹配，以及 Mermaid → KaTeX 的 MathML、HTML+MathML 渲染，均通过。
- `corepack pnpm audit --registry=https://registry.npmjs.org --json`：917 个依赖条目，0 漏洞。审计使用单次命令参数，不修改用户全局 registry。

未执行浏览器页面 E2E、Node 20 环境运行或真实 FTP/S3/OpenAI 服务验证。本机 C++ 标准库头文件缺失，`cpu-features` 和 SSH2 的可选原生加速未能编译；SSH2 保留 JavaScript 回退，生产构建通过。本节记录本地验证结果，GitHub 告警状态需在变更合入默认分支并重新扫描后确认。

### 安全与迁移参考

- [Next.js 安全公告](https://github.com/advisories/GHSA-673q-mjm6-r5xr)
- [Undici 安全公告](https://github.com/advisories/GHSA-xjj6-f33q-929c)
- [Zod 安全公告](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)与[官方迁移说明](https://zod.dev/v4/changelog)
- [KaTeX 安全公告](https://github.com/advisories/GHSA-238p-pmpm-9mq7)
- [Glob 安全公告](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4)与[Minimatch 安全公告](https://github.com/advisories/GHSA-g3hv-75wg-m249)

## Dependabot 安全修复（2026-12-22）

修复前，默认分支 `ad3df0c` 有 25 条未关闭告警（4 高危、21 中危），按 GHSA 去重后为 18 项。Next.js 的 7 项公告在清单和锁文件中各计一次。npm 官方源审计还识别出一项 [cross-spawn Windows 命令注入公告](https://github.com/advisories/GHSA-ghv9-86vm-4v8m)，以及同一 semver 公告影响的 7.x 版本。

### 版本选择

| 依赖                        | 原锁定版本          | 修复版本     | 说明                                                                                               |
| --------------------------- | ------------------- | ------------ | -------------------------------------------------------------------------------------------------- |
| Next.js、eslint-config-next | 16.4.1              | 16.4.5       | 同步更新框架、SWC 和 ESLint 插件，保留 typescript-eslint 8.49.0                                    |
| basic-ftp                   | 6.2.2               | 6.2.6        | 修复登录、目录解析和[目录下载](https://github.com/patrickjuchli/basic-ftp/releases/tag/v6.2.6)问题 |
| cross-spawn                 | 7.0.6               | 7.1.1        | 限定 7.x，覆盖 MCP SDK 和 ESLint 的依赖路径                                                        |
| DOMPurify                   | 3.4.17              | 3.5.0        | 保留 Mermaid 11 和 KaTeX 0.18.2                                                                    |
| Glob                        | 14.0.2              | 14.0.6       | 更新 Sucrase 的文件匹配依赖                                                                        |
| Minimatch                   | 11.0.1              | 11.0.10      | 11.0.8 仍受[缓存问题](https://github.com/advisories/GHSA-3924-r96c-gp9w)影响，保留原 3.x 分支      |
| semver                      | 6.3.1、7.7.4、7.8.5 | 6.3.2、7.8.6 | 按主版本分别限制[受影响区间](https://github.com/advisories/GHSA-rfgr-cjwv-66j6)                    |

### FTP 回归

连接测试曾反向处理“跳过证书校验”选项。测试和文件操作现在共用 FTPS 参数，默认校验证书。文件操作在认证失败时会关闭尚未交给调用方的连接，避免等待服务端超时。

使用回环地址上的隔离 FTP 服务验证正常登录、错误密码、重新连接、目录浏览、上传、下载和清理。显式 FTPS 在不信任测试证书时默认拒绝连接，信任测试证书或明确选择跳过校验后传输成功。隐式 FTPS 仅验证选项映射。未使用外部 FTP 账号。

### 验证记录

- 使用 PNPM 10.18.3 冻结安装。对最终锁文件执行 npm 官方源全量和生产依赖审计，分别检查 916 和 653 个依赖条目，均为 0 个已知漏洞。
- Node.js 22.23.4 下生产构建通过，生成 81 个静态页面。ESLint 无错误，保留 64 条警告。新增锁文件条目的 Node 引擎声明均兼容 20.9.0，未在 20.9.0 上实跑。
- macOS 上使用 Node.js 20.16.0 和 24.24.0 验证 Sucrase 文件发现与编译、TypeScript ESTree 路径匹配、KaTeX 双格式渲染、cross-spawn 子进程传参和 semver 两个主版本的范围解析。未实测 Windows。
- 首次对本机生产构建运行 Playwright，62/71 通过。8 项用例的定位器同时命中路由播报区或同名上传面板，已限定为主内容区和上传面板内的输入框。另 1 项复现了 JSON 编辑器回车保存后再次激活编辑按钮的问题，已阻止该次回车的默认动作，保留原有键盘断言。
- Node.js 20.16.0 首次收集单测时，API 表单组件引入的 next-intl ES 模块无法由测试加载器直接加载。将原有请求校验规则移入独立模块后，20.16.0 和 22.23.4 均通过 69/69 项单测。
- 最终生产构建在本机 Chromium 通过 71/71 项 Playwright 回归。通过临时测试密钥为本机 MCP 接口提供测试会话，未修改生产验证逻辑。另行检查中英文 API 表单，空 URL 被拒绝，模拟 GET 请求和响应体展示正常。
