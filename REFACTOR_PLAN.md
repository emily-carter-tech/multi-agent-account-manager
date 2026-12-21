# 重构计划（REFACTOR_PLAN）

本文档记录对 `multi-agent-account-manager`（叠号）的模块化重构诊断、第一阶段已完成内容，以及第二阶段（Rust 后端）的可执行拆分方案。目标是在**不改变运行时行为**的前提下降低单文件复杂度、建立可持续的 CI 校验。

## 1. 现状诊断

仓库整体约 20.5 万行可统计源码，主要构成：

| 区域 | 规模 | 主要瓶颈 |
| --- | --- | --- |
| `src-tauri/src` (Rust) | ~128.6k 行 | `protocol_muse.rs` 10,485 行、`platform.rs` 7,034 行、`session_manager/` 共 ~50k 行（其中 `mod.rs` 4,372 行，单个 `impl SessionManager` 块 3,177 行）；`lib.rs` 内 181 个 `#[tauri::command]` 注册 |
| 前端 TypeScript | ~36.7k 行 | 重构前 `src/main.ts` 32,349 行（`renderModal` 4,635 行、`bindEvents` 10,885 行、`bootstrap` 1,102 行），无前端 CI |
| 样式 CSS | ~20.5k 行 | 重构前 `src/styles.css` 17,247 行单文件，无注释分节外的大部分区块只能靠选择器前缀辨认 |
| 其他 | ~17k 行 | `browser-extension`、`sync-server`、`website`、Kotlin/Swift 壳等 |

根因：项目早期按「单文件快速迭代」方式开发，前端状态、视图、事件绑定、常量、类型全部堆在 `main.ts` 一个模块作用域里；Rust 侧各协议实现（muse/cue/dot/gemini/hark/xiaodou）复制了大量 cookie/流式解析/额度解析逻辑，但缺少共享抽象；平台相关代码用 `#[cfg(target_os = ...)]` 在一个文件里堆叠（`platform.rs` 含 39 处 `windows`、35 处 `macos` 条件编译块）。

### 基线校验（第一阶段开始前）

- `npx tsc --noEmit`：通过
- `npm run build`：通过，产物 `dist/assets/index-fGl0ALCu.css` (269.23 kB) / `index-EP1ashkL.js` (1,052.58 kB)

## 2. 第一阶段：前端模块化（已完成）

### 2.1 样式表拆分（`src/styles.css` → `src/styles/*.css`）

`src/styles.css` 现在只保留按原顺序排列的 `@import` 入口，**顺序与原来逐字节一致**，保证 CSS 级联结果不变。原 17,247 行按功能区切分为 23 个样式文件：

| 文件 | 行数 | 内容 |
| --- | ---: | --- |
| `base.css` | 464 | CSS 变量/主题 token、reset、桌面壳与左侧 rail、通用按钮 |
| `accounts.css` | 1,011 | 账号列表/行、头像、额度条、代理标识、下载 toast |
| `modals.css` | 230 | 通用弹窗、输入框、按钮、占位舞台 |
| `mobile-shell.css` | 301 | 窄屏 `mobile-shell` 布局覆写 |
| `update.css` | 249 | 版本检查/更新弹窗与 rail 底部更新入口 |
| `account-status-settings.css` | 454 | 登录态、认证徽标、代理/通知/快捷键设置行 |
| `dark-theme.css` | 833 | `:root[data-theme="dark"]` 全量暗色覆写 |
| `groups.css` | 913 | 群列表、群聊舞台、气泡、Markdown 排版、附件 |
| `group-composer.css` | 1,043 | 群聊输入器、工作流条、@目标、知识库弹窗 |
| `group-config-sync.css` | 962 | 技能预设、角色/工作流、目标分类、同步配置块 |
| `pools-im-mobile.css` | 965 | 代理池弹窗、Cue Agent、IM 通道、移动端「我」页 |
| `wx-desktop-shell.css` | 1,685 | 微信风桌面壳：rail、筛选条、列表、额度浮层 |
| `wx-desktop-stage.css` | 1,029 | 微信风桌面壳：聊天舞台、抽屉、面板、弹窗覆写 |
| `wx-mobile.css` | 803 | 微信风移动端（`.wx-mobile`、iOS 安全区、搜索命中） |
| `topics-templates-dashboard.css` | 526 | 单聊话题、斜杠菜单、模板、仪表盘、代理池源 |
| `sync-im-settings.css` | 452 | 云同步/自建同步、桥接设置、IM 通道、Cue 子角色 |
| `notes-ai-settings-mcp.css` | 691 | 笔记、AI 笔记开关、媒体预览、设置弹窗、MCP/Brain |
| `liquid-glass-desktop.css` | 545 | 桌面端 Liquid Glass 设计系统与外观 Tab |
| `desktop-kamo.css` | 1,023 | 桌面端 Kamo 风顶栏/主列/分栏/双列设置/命令面板 |
| `liquid-glass-mobile.css` | 820 | 移动端 Liquid Glass、聊天页、底栏导航 |
| `desktop-split-account-panel.css` | 381 | 分栏模式、账号详情面板、设备列表 |
| `thanks-welfare.css` | 884 | 致谢弹窗、诊断预览、福利活动 |
| `sponsors.css` | 983 | 赞助 Banner/侧栏/卡片、代理池 IP 赞助位 |

验证：全部 23 个文件按序拼接与原 `src/styles.css` **逐字节相同**（329,824 bytes）；重构后 `npm run build` 产出的 CSS 文件名与 SHA-256 与基线完全一致（`index-fGl0ALCu.css`，`cf47d147…`）。

### 2.2 TypeScript 模块拆分（`src/main.ts` → `src/modules/*.ts`）

`src/main.ts` 从 **32,349 行降到 27,683 行**（-4,666 行，约 -14.4%），共拆出 12 个模块、4,806 行（含模块文件头注释与 import）：

| 文件 | 行数 | 职责 |
| --- | ---: | --- |
| `src/modules/app-types.ts` | 569 | `main.ts` 内部类型（`ModalMode`、`AccountDraft`、`ChatScrollState` 等 28 个 type/interface） |
| `src/modules/constants.ts` | 433 | 不可变常量：平台预设、图标 SVG（`ICON_*`）、`PROVIDER_LOGOS`、`BRAIN_MODEL_PRESETS`、存储键、尺寸阈值等 99 个常量 |
| `src/modules/telemetry.ts` | 20 | Tauri `invoke` 封装：`trackFeature`、`logClientDiagnostic` |
| `src/modules/core-utils.ts` | 573 | 通用纯函数：本地化包装、时间/字节格式化、账号键比较、未读计数、provider 展示/徽标、缩放与颜色等 55 个函数 |
| `src/modules/media-utils.ts` | 322 | 媒体/附件工具：图片 MIME 判断、HEIC 转 JPEG、剪贴板/拖拽读取、Base64、附件托盘渲染 |
| `src/modules/quota.ts` | 672 | 账号在线状态、额度条/额度详情、Cookie 过期、可用账号排序（15 个纯函数） |
| `src/modules/markdown.ts` | 556 | Markdown 渲染、围栏代码块、@提及解析、消息纯文本/复制文本、群聊输入提示 |
| `src/modules/members.ts` | 493 | 群聊成员/外部 Agent/本地 Brain 目标解析与展示辅助（27 个纯函数） |
| `src/modules/prefs.ts` | 241 | localStorage 偏好：主题、外观、侧栏布局、聊天排序/置顶、同步选项、回复音效 |
| `src/modules/view-fragments.ts` | 547 | 无状态纯视图片段：赞助卡片、桌面 Tab、冲突提示、窗口按钮、设置片段 |
| `src/modules/im-settings.ts` | 279 | IM 消息通道设置卡片与草稿构造 |
| `src/modules/modal-signatures.ts` | 101 | 弹窗视觉签名（判断快照变化是否重绘弹窗） |

拆分原则与依赖方向（无循环依赖）：

```
app-types / constants
        ↓
telemetry / core-utils
        ↓
media-utils   markdown   quota   members   prefs   view-fragments   im-settings   modal-signatures
```

- 只迁移「纯函数 / 不可变常量 / 类型 / 轻量 invoke 封装 / 无状态视图」；所有全局可变状态（`snapshot`、`modal`、`updateState`、`welfareState`、缓存 Map 等）仍留在 `main.ts`，未改变任何状态初始化顺序或读写路径。
- 每个模块的依赖闭包已校验：无未归属依赖、无对 `main.ts` 残留符号的引用、无 `let` 或可变容器被迁移。
- 已用 TypeScript AST 精确重写 `main.ts` 的 import（剔除未使用导入，满足 `noUnusedLocals`）。

验证：`npx tsc --noEmit` 通过；`npm run build` 通过（26 modules transformed，JS 1,052.49 kB / gzip 285.02 kB，与基线基本持平）。

### 2.3 CI 校验

新增 `.github/workflows/ci.yml`（push / pull_request / workflow_dispatch 触发）：

1. `npm ci --no-audit --no-fund`
2. `npx tsc --noEmit`
3. `npm run build`

### 2.4 第一阶段仍待处理（`main.ts` 内剩余高耦合区域）

- `renderModal`（4,635 行）与 `bindEvents`（10,885 行）仍留在 `main.ts`，它们直接读写 `snapshot`/`modal`/各页面草稿状态，是第二阶段前端继续拆分（可放到第 3 阶段）的重点。
- 建议下一步（前端 Phase 1.5）：把页面级草稿状态按功能收敛为 `src/modules/state/*.ts`（导出 store 与 setter），再按「单聊 / 群聊 / 设置 / 同步 / 代理池」拆分 `renderModal` 与 `bindEvents` 为 `src/modules/views/*.ts` + `src/modules/bindings/*.ts`；每步保持 `tsc` + `vite build` + 现有 CI 通过。

## 3. 第二阶段：Rust 后端拆分方案

> 原则：先抽公共层，再拆大文件；每个 PR 只动一个主题，保证 `cargo check` 通过（CI 可加 `cargo check --manifest-path src-tauri/Cargo.toml`，需在 ubuntu runner 安装 Tauri 系统依赖，或先用 `cargo fmt --check`/`clippy` 轻量卡口）。

### 3.1 协议层公共 trait 抽象（`protocol_*.rs`，合计 27,351 行，含 `protocol_client.rs` 930 行）

现状：6 个协议实现（`protocol_muse.rs` 10,485、`protocol_dot.rs` 5,009、`protocol_xiaodou.rs` 2,848、`protocol_hark.rs` 2,836、`protocol_gemini.rs` 2,681、`protocol_cue.rs` 2,562）各自实现登录校验、账号状态/额度拉取、发送并流式接收、审批/续跑、媒体下载、Cookie 读写，函数命名与签名相近但不统一（如 `auth_check` / `check_session`、`fetch_account_status`、`send_and_stream_reply`、`resolve_approval_and_resume*`）。

方案（`src-tauri/src/protocol/`）：
1. 先新增 `protocol/common/` 基础模块（不破坏现有导出，原文件用 `pub use` 兼容）：
   - `cookie.rs`：`extract_cookie_value`、`parse_set_cookie_header`、旋转 cookie 合并、cookie 规范化（目前 cue/gemini/xiaodou/dot 各有一份）
   - `sse.rs`：SSE/流式帧解析与事件迭代器工具
   - `json.rs`：JSON 路径取值、字符串/布尔兼容提取、额度数值解析
   - `media.rs`：附件转 media、mime 探测（dot 已有 `detect_image_mime` 等）
2. 定义公共 trait（建议放 `protocol/mod.rs`，先以**泛型/枚举分发**而非 `dyn`，规避 async trait object 问题）：
   ```rust
   #[async_trait::async_trait] // 或 Rust 1.85 原生 async fn in trait + 枚举分发
   pub trait ProtocolProvider {
       async fn auth_check(&self, account: &AccountRecord) -> Result<AuthState, String>;
       async fn fetch_status(&self, account: &AccountRecord) -> Result<ProviderStatus, String>;
       async fn send_stream_reply(&self, ctx: SendRequest) -> Result<SendOutcome, String>;
       async fn resolve_approval(&self, ctx: ApprovalRequest) -> Result<ApprovalOutcome, String>;
   }
   ```
   字段先按实际实现收敛为 `SendRequest { account, session, text, attachments, ... }`、`SendOutcome { text, session_id, pending_approval, ... }`；`providers.rs` 调用处改为通过统一入口分发，减少 `session_manager` 里按 providerId 的 match 分支。
3. 迁出顺序：先 dot/gemini（纯 cookie/SSE 工具多）→ cue/xiaodou → hark → muse（最复杂、放最后，避免一次性大改）。

### 3.2 `protocol_muse.rs`（10,485 行）拆分

建议改为目录模块 `protocol_muse/`，按现有函数区间与职责切分（保留 `protocol_muse/mod.rs` 的 `pub use` 对外 API 不变）：

| 新文件 | 迁出内容（当前行号） | 约行数 |
| --- | --- | ---: |
| `protocol_muse/mod.rs` | 常量、类型、`pub use`、`invalidate_account_caches` | ~400 |
| `protocol_muse/auth.rs` | `resolve_noise_ws_url`、`auth_check`、`fetch_account_status`、`fetch_gateway_creds`（226–962） | ~740 |
| `protocol_muse/pb.rs` | `PbWriter`、`PbField`、`pb_decode`（963–1126）及 protobuf 编码辅助 | ~400 |
| `protocol_muse/noise.rs` | `impl MuseNoiseConn`（1225–1895）与 WebSocket/noise 握手帧处理 | ~900 |
| `protocol_muse/media.rs` | `collect_muse_media_recursive`、widget/attachment 解析（2181–4650 中媒体/审批解析函数） | ~1,200 |
| `protocol_muse/stream.rs` | `process_muse_event_line`（5621–6417）、`stream_muse_reply_core_ext`（6563–7506）、`send_and_stream_reply*`、`send_side_chat_*`（7603–7886） | ~2,600 |
| `protocol_muse/session.rs` | `send_group_session_stream_reply`、`resolve_approval_and_resume*`、`sync_session_reply_or_approval`、`run_muse_session_followup_watcher`（7968–8817） | ~1,000 |
| `protocol_muse/studio.rs` | studio 相关请求/审批（9016–9643） | ~700 |
| `protocol_muse/tests.rs` | 现有 `mod tests`（9802–10485）及后续新增单测 | ~700 |

拆分后每个文件目标 <1,500 行；文件内部先保持私有 `pub(super)` 可见性，减少跨模块暴露面。

### 3.3 `session_manager/` 拆分

现状：`mod.rs` 4,372 行，核心为 `struct SessionManager` + 单个 `impl SessionManager`（1196–4372，3,177 行），其余子模块已按功能拆分（`accounts_proxy.rs` 2,755、`auth_providers.rs` 3,384、`group_chat.rs` 4,666、`direct_chat.rs` 5,032、`cloud_sync.rs` 4,914 等）。下一步：

1. 把 `mod.rs` 的 `impl SessionManager` 按职责拆到子模块（Rust 允许在其它模块写 `impl SessionManager`，字段可见性用 `pub(super)`）：
   - `state.rs`：`SessionManager` 字段、`InnerState`、`build_snapshot` 与索引/缓存结构
   - `commands_accounts.rs`：账号增删改、登录/切换、代理健康检查相关方法
   - `commands_groups.rs`：群聊/群任务/知识库相关方法
   - `commands_sync.rs`：同步、备份、设备管理相关方法
   - `commands_settings.rs`：设置、更新、诊断、通道配置相关方法
   - `events.rs`：事件发射、节流、前端通知 payload
2. `mod.rs` 只保留 `mod` 声明、`pub use`、`#[tauri::command]` 包装转发（`lib.rs` 里 181 个 command 也可随后拆到 `commands/` 目录按域注册 `invoke_handler`）。
3. 已有大子模块（`group_chat.rs`、`direct_chat.rs`、`webview_lifecycle.rs`、`webview_scripts.rs`）各自 >5k 行，按「纯函数/脚本模板/事件处理」拆出 `*_scripts.rs`（模板常量）与 `*_ops.rs`；`webview_scripts.rs` 主要是 JS 模板字符串，可先原样迁到独立文件不再膨胀。

### 3.4 `platform.rs`（7,034 行）拆分

`platform.rs` 混合了 8 类平台相关逻辑，且 `#[cfg]` 块交错（windows 39 处、macos 35 处）。建议改为 `src-tauri/src/platform/`：

| 新文件 | 内容（当前区间/职责） | 约行数 |
| --- | --- | ---: |
| `platform/mod.rs` | `current_platform_name`、公共 re-export | ~80 |
| `platform/timezone.rs` | `parse_account_timezone`、`build_timezone_override_init_js`（200–485） | ~300 |
| `platform/proxy.rs` | `parse_account_proxy`、模板解析、`format_account_proxy`、代理连通性探测/错误描述（486–725、5709–5837、6158–6337 等） | ~1,100 |
| `platform/sleep.rs` | `set_prevent_sleep`、`shutdown_prevent_sleep`（52–155） | ~120 |
| `platform/webview_windows.rs` | 所有 `#[cfg(windows)]` webview 创建/导航/前置/代理参数（726–1038、1972–2028 等） | ~900 |
| `platform/webview_macos.rs` | macOS `nav_delegate`、`traffic_lights`、cookie store 读写、web view 前置/圆角（1039–1960、2051–3161） | ~1,900 |
| `platform/webview_other.rs` | 非 macOS/Windows 的 webview/桌面 webview 辅助（`#[cfg(not(...))]`） | ~400 |
| `platform/cookies.rs` | cookie 导入/写入/specs（windows/macos 公共结构，3520–4306） | ~900 |
| `platform/web_session.rs` | `authenticate_macos_web_session`、窗口/会话辅助（5054–5234 等） | ~500 |
| `platform/tests.rs` | 现有 `mod tests`（6565–7034） | ~470 |

迁移时保持对外的 `platform::*` 路径不变（`pub use` 或原函数签名不变），每个子文件只暴露必要 `pub(crate)` 项；按平台条件编译分别验证（`cargo check --target x86_64-pc-windows-msvc` 与 macOS target 或 CI matrix）。

## 4. 验证与验收清单

每阶段提交前：

- [ ] 前端：`npx tsc --noEmit`、`npm run build`（CI `Frontend CI` 自动执行）
- [ ] CSS 拆分：`src/styles.css` 仅含顺序 `@import`，拼接内容与基线一致；构建后 CSS hash 不变
- [ ] Rust：`cargo fmt --check`、`cargo check --manifest-path src-tauri/Cargo.toml`（按平台加 target check）、核心协议 `cargo test`（`protocol_muse::tests` 等）
- [ ] 行为回归：启动桌面端走一遍核心路径（登录态、单聊、群聊流式回复、审批、同步、代理池、设置弹窗），确认无渲染顺序或状态差异
- [ ] 每个 PR 只做一个模块迁移，提交信息注明迁移的函数/区间与验证结果

## 5. 预期收益

- 前端：`main.ts` 从 32.3k 行降至 27.7k 行（后续把 `renderModal`/`bindEvents` 按状态收敛后再降 ~15k 行）；CSS 单文件不再阻碍样式修改与 review；每次 push 有真实的前端构建校验。
- Rust：协议层共享 cookie/SSE/media/JSON 工具后预计减少数千行重复；`protocol_muse.rs`、`platform.rs`、`session_manager/mod.rs` 全部降到可维护的单文件规模（<1,500 行级），并为后续接入新 provider 提供统一 trait 入口。
