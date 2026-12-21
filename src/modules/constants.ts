// 前端静态常量：平台预设、图标 SVG、存储键与尺寸阈值等
// 均为不可变配置字面量，不持有可变运行时状态。

import type { AppearanceConfig, ExternalAgentKind, GroupSharedSkill, ProviderId } from "../types";
import type { ModalMode, ProviderLogoSpec } from "./app-types";

export const TIMEZONE_PRESETS: Array<{ label: string; value: string }> = [
  { label: "跟随系统", value: "" },
  { label: "纽约", value: "America/New_York" },
  { label: "洛杉矶", value: "America/Los_Angeles" },
  { label: "伦敦", value: "Europe/London" },
  { label: "东京", value: "Asia/Tokyo" },
  { label: "新加坡", value: "Asia/Singapore" },
  { label: "上海", value: "Asia/Shanghai" },
  { label: "UTC", value: "UTC" },
];

export const ICON_PROXY_STATUS = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6"/><path d="M2.3 8h11.4"/><path d="M8 2a8.6 8.6 0 0 1 2.4 6A8.6 8.6 0 0 1 8 14a8.6 8.6 0 0 1-2.4-6A8.6 8.6 0 0 1 8 2z"/></svg>`;

export const BROADCAST_PROMPT_STORAGE_KEY = "diehao_broadcast_prompt";

export const BROADCAST_CHANNEL_STORAGE_KEY = "diehao_broadcast_channel";

export const BROADCAST_DEFAULT_PROMPT = "你好";

export const BROADCAST_PROTOCOL_PROVIDERS: readonly ProviderId[] = ["muse", "hark", "cue", "xiaodou", "dot", "gemini"];

export const UNREAD_STORAGE_KEY = "maam_unread_counts_v2";

export const PROVIDER_LOGOS: Record<string, ProviderLogoSpec> = {
  muse: { src: "/logos/muse.png", fullBleed: true },
  hark: { src: "/logos/hark.svg", fullBleed: false, monoDark: true },
  cue: { src: "/logos/cue.png", fullBleed: true },
  xiaodou: { src: "/logos/xiaodou.png", fullBleed: true },
  dot: { src: "/logos/dot.png", fullBleed: false },
  gemini: { src: "/logos/gemini.svg", fullBleed: true },
};

export const UNSUPPORTED_BUILTIN_PROVIDER_IDS = new Set(["grok", "instinct", "gemini"]);

export const GROUP_SKILL_PRESETS: Array<Omit<GroupSharedSkill, "id" | "enabled">> = [
  {
    name: "极致简洁中文",
    description: "约束各成员直接给结论和关键点，禁止寒暄和铺垫。",
    content: "统一使用简体中文回复；直接给结论、关键依据和可执行方案，禁止客套和冗余铺垫。",
  },
  {
    name: "架构与风险评审",
    description: "从稳定性、边界情况、安全性和性能四个维度输出意见。",
    content: "分析技术方案时优先检查边界情况、并发竞争、权限安全与资源占用，明确指出取舍与潜在风险。",
  },
  {
    name: "交叉事实核查",
    description: "要求先指出前序发言或前提中的漏洞，再补充新结论。",
    content: "若共享上下文或前序成员发言存在矛盾、假设漏洞或遗漏，请先指出修正，再给出补充判断。",
  },
];

export const BUILTIN_BRAIN_AGENT_ID = "00000000-0000-4000-8000-000000000b01";

export const MOBILE_BRAIN_AGENT_ID = "00000000-0000-4000-8000-000000000b02";

export const BRAIN_MODEL_PRESETS: Array<{
  presetId: string;
  label: string;
  name: string;
  baseUrl: string;
  model: string;
  supportsVision: boolean;
}> = [
  {
    presetId: "magpie",
    label: "Magpie 本地",
    name: "内置大脑",
    baseUrl: "http://127.0.0.1:3425/v1",
    model: "claude-sonnet-4",
    supportsVision: true,
  },
  {
    presetId: "openai",
    label: "OpenAI",
    name: "内置大脑",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o",
    supportsVision: true,
  },
  {
    presetId: "openrouter",
    label: "OpenRouter",
    name: "内置大脑",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "anthropic/claude-sonnet-4",
    supportsVision: true,
  },
  {
    presetId: "gemini",
    label: "Gemini 兼容",
    name: "内置大脑",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-2.5-pro",
    supportsVision: true,
  },
  {
    presetId: "deepseek",
    label: "DeepSeek",
    name: "内置大脑",
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
    supportsVision: false,
  },
  {
    presetId: "ollama",
    label: "Ollama 本地",
    name: "内置大脑",
    baseUrl: "http://127.0.0.1:11434/v1",
    model: "qwen2.5vl:7b",
    supportsVision: true,
  },
];

export const EXTERNAL_AGENT_PRESETS: Array<{
  presetId: string;
  label: string;
  kind: ExternalAgentKind;
  name: string;
  baseUrl: string;
  model: string;
  command: string;
  args: string;
  supportsVision: boolean;
}> = [
  {
    presetId: "openai",
    label: "OpenAI",
    kind: "openai_api",
    name: "GPT-4o",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o",
    command: "",
    args: "",
    supportsVision: true,
  },
  {
    presetId: "deepseek",
    label: "DeepSeek",
    kind: "openai_api",
    name: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
    command: "",
    args: "",
    supportsVision: false,
  },
  {
    presetId: "openrouter",
    label: "OpenRouter",
    kind: "openai_api",
    name: "OpenRouter-Claude",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "anthropic/claude-sonnet-4",
    command: "",
    args: "",
    supportsVision: true,
  },
  {
    presetId: "gemini",
    label: "Gemini 兼容",
    kind: "openai_api",
    name: "Gemini-2.5-Pro",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-2.5-pro",
    command: "",
    args: "",
    supportsVision: true,
  },
  {
    presetId: "ollama",
    label: "Ollama 本地",
    kind: "openai_api",
    name: "Ollama-Qwen",
    baseUrl: "http://127.0.0.1:11434/v1",
    model: "qwen2.5vl:7b",
    command: "",
    args: "",
    supportsVision: true,
  },
  {
    presetId: "claude_cli",
    label: "Claude CLI",
    kind: "local_cli",
    name: "Claude-Code",
    baseUrl: "",
    model: "",
    command: "claude",
    args: "-p",
    supportsVision: false,
  },
  {
    presetId: "codex_cli",
    label: "Codex CLI",
    kind: "local_cli",
    name: "Codex-CLI",
    baseUrl: "",
    model: "",
    command: "codex",
    args: "exec {prompt}",
    supportsVision: false,
  },
];

export const ICON_REFRESH = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>`;

export const ICON_COMPUTER_CONTROL = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`;

export const ICON_EDIT = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`;

export const ICON_TRASH = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;

export const ICON_USER_PLUS = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>`;

export const ICON_UPDATE = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;

export const ICON_SETTINGS = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;

export const ICON_THEME_DARK = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;

export const ICON_THEME_LIGHT = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="6.34" y2="6.34"/><line x1="17.66" y1="17.66" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="6.34" y1="17.66" x2="4.93" y2="19.07"/><line x1="19.07" y1="4.93" x2="17.66" y2="6.34"/></svg>`;

export const ICON_THEME_SYSTEM = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`;

export const ICON_BOLT = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;

export const ICON_SORT = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M6 12h12"/><path d="M10 18h4"/></svg>`;

export const ICON_GROUP = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7.5" r="3"/><path d="M6.8 20v-1.6A4.6 4.6 0 0 1 11.4 13.8h1.2a4.6 4.6 0 0 1 4.6 4.6V20"/><circle cx="5.2" cy="10" r="2.2"/><path d="M2 19.5v-.9a3.2 3.2 0 0 1 2.7-3.15"/><circle cx="18.8" cy="10" r="2.2"/><path d="M22 19.5v-.9a3.2 3.2 0 0 0-2.7-3.15"/></svg>`;

export const ICON_PIN = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/><line x1="12" x2="12" y1="7" y2="13"/><line x1="15" x2="9" y1="10" y2="10"/></svg>`;

export const ICON_SYNC = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`;

export const ICON_QR_SCAN = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" x2="17" y1="12" y2="12"/></svg>`;

export const ICON_COPY = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;

export const ICON_QUOTE = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6a4 4 0 0 1-4 4Z"/><path d="M20 17h-4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6a4 4 0 0 1-4 4Z"/></svg>`;

export const ICON_SEARCH = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;

export const ICON_EXPORT = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`;

export const ICON_CONTACTS = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;

export const ICON_ME = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>`;

export const ICON_PLUS = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;

export const ICON_GRIP_SIX = `<svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="3.5" r="1.3"/><circle cx="10.5" cy="3.5" r="1.3"/><circle cx="5.5" cy="8" r="1.3"/><circle cx="10.5" cy="8" r="1.3"/><circle cx="5.5" cy="12.5" r="1.3"/><circle cx="10.5" cy="12.5" r="1.3"/></svg>`;

export const ICON_CHAT_BUBBLE = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`;

export const ICON_MORE_DOTS = `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>`;

export const ICON_PANEL_LEFT_CLOSE = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="9" y1="3" x2="9" y2="21"/><polyline points="14 9 11 12 14 15"/></svg>`;

export const ICON_PANEL_RIGHT_OPEN = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="15" y1="3" x2="15" y2="21"/><polyline points="11 9 8 12 11 15"/></svg>`;

export const ICON_PANEL_RIGHT_CLOSE = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="15" y1="3" x2="15" y2="21"/><polyline points="10 9 13 12 10 15"/></svg>`;

export const ICON_CHEVRON_DOWN = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`;

export const ICON_CHEVRON_RIGHT = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`;

export const ICON_COMMUNITY = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3z"/><path d="M20 14v7h-6"/></svg>`;

export const ICON_SPONSOR = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-4.5-9.2-8.5C1 9.1 2.7 5 6.5 5c2.2 0 4 1.2 5.5 3 1.5-1.8 3.3-3 5.5-3C21.3 5 23 9.1 21.2 12.5 19 16.5 12 21 12 21z"/></svg>`;

export const ICON_WIN_MIN = `<svg width="10" height="10" viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.4"><line x1="2" y1="6" x2="10" y2="6"/></svg>`;

export const ICON_WIN_MAX = `<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="2.5" y="2.5" width="7" height="7" rx="0.8"/></svg>`;

export const ICON_WIN_CLOSE = `<svg width="10" height="10" viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><line x1="2.5" y1="2.5" x2="9.5" y2="9.5"/><line x1="9.5" y1="2.5" x2="2.5" y2="9.5"/></svg>`;

export const ICON_DASHBOARD = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>`;

export const ICON_TEMPLATE = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`;

export const ICON_HISTORY = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>`;

export const ICON_BRAIN = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/><path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4"/><path d="M17.599 6.5a3 3 0 0 0 .399-1.375"/><path d="M6.003 5.125A3 3 0 0 0 6.401 6.5"/><path d="M3.477 10.896a4 4 0 0 1 .585-.396"/><path d="M19.938 10.5a4 4 0 0 1 .585.396"/><path d="M6 18a4 4 0 0 1-1.967-.516"/><path d="M19.967 17.484A4 4 0 0 1 18 18"/></svg>`;

export const ICON_NOTEBOOK_SM = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><line x1="8" y1="7" x2="15" y2="7"/></svg>`;

export const CUSTOM_SITE_PRESETS: Array<{ name: string; shortName: string; entryUrl: string; allowedHosts: string }> = [
  { name: "ChatGPT", shortName: "GPT", entryUrl: "https://chatgpt.com/", allowedHosts: "auth.openai.com, openai.com" },
  { name: "Claude", shortName: "Claude", entryUrl: "https://claude.ai/", allowedHosts: "accounts.google.com" },
  { name: "Gemini", shortName: "Gemini", entryUrl: "https://gemini.google.com/", allowedHosts: "accounts.google.com" },
  { name: "DeepSeek", shortName: "DS", entryUrl: "https://chat.deepseek.com/", allowedHosts: "" },
  { name: "Kimi", shortName: "Kimi", entryUrl: "https://kimi.moonshot.cn/", allowedHosts: "kimi.com" },
  { name: "Grok", shortName: "Grok", entryUrl: "https://grok.com/", allowedHosts: "x.ai, accounts.x.ai" },
];

export const THEME_STORAGE_KEY = "maam_theme_mode";

export const APPEARANCE_STORAGE_KEY = "maam_appearance_v1";

export const ACCENT_PRESETS: Array<{ label: string; color: string }> = [
  { label: "紫罗兰", color: "#6d28d9" },
  { label: "科技蓝", color: "#2563eb" },
  { label: "青碧", color: "#0891b2" },
  { label: "翠绿", color: "#10b981" },
  { label: "暖橙", color: "#f97316" },
  { label: "霓虹粉", color: "#ec4899" },
  { label: "极简灰", color: "#64748b" },
];

export const DEFAULT_APPEARANCE: AppearanceConfig = {
  accent: "#2563eb",
  density: "comfortable",
  glassBlurPx: 28,
  reduceMotion: false,
  performanceMode: false,
};

export const MOBILE_COLLAPSED_GROUPS_KEY = "maam.mobile.collapsedGroups";

export const DESKTOP_COLLAPSED_GROUPS_KEY = "maam.desktop.collapsedGroups";

export const DESKTOP_PINNED_IDS_KEY = "maam.desktop.pinnedIds";

export const DESKTOP_CHAT_SORT_MODE_KEY = "maam.desktop.chatSortMode";

export const DESKTOP_CHAT_ORDER_KEY = "maam.desktop.chatOrder";

export const CHAT_LAST_TOUCH_MS_KEY = "maam.chat.lastTouchMs";

export const DESKTOP_SIDEBAR_LAYOUT_KEY = "maam_desktop_sidebar_layout_v1";

export const DESKTOP_SPLIT_SOCIAL_KEY = "maam_desktop_split_social_v1";

export const DESKTOP_SPLIT_VIEW_MODE_KEY = "maam_desktop_split_view_mode_v1";

export const DESKTOP_SPLIT_WIDTH_KEY = "maam_desktop_split_width_v1";

export const DESKTOP_SPLIT_SOCIAL_LIST_KEY = "maam_desktop_split_social_list_v1";

export const DESKTOP_SOCIAL_SWITCH_MODE_KEY = "maam_desktop_social_switch_mode_v1";

export const DESKTOP_SOCIAL_ENABLED_KEY = "maam_desktop_social_enabled_v1";

export const SYNC_INCLUDE_PROXY_KEY = "maam_sync_include_proxy";

export const SYNC_INCLUDE_FULL_CONFIG_KEY = "maam_sync_include_full_config_v1";

export const DESKTOP_RAIL_DEFAULT_W = 60;

export const DESKTOP_RAIL_MIN_W = 52;

export const DESKTOP_RAIL_MAX_W = 124;

export const DESKTOP_RAIL_COLLAPSE_THRESHOLD = 36;

export const DESKTOP_LIST_DEFAULT_W = 268;

export const DESKTOP_LIST_MIN_W = 180;

export const DESKTOP_LIST_MAX_W = 400;

export const DESKTOP_LIST_COLLAPSE_THRESHOLD = 130;

export const REPLY_SOUND_PRESETS = [
  { id: "crystal", label: "清脆琉璃", src: "/sounds/crystal.mp3" },
  { id: "pop", label: "轻快气泡", src: "/sounds/pop.mp3" },
  { id: "marimba", label: "温暖木琴", src: "/sounds/marimba.mp3" },
  { id: "piano", label: "柔和钢琴", src: "/sounds/piano.mp3" },
] as const;

export const UI_ZOOM_MIN = 70;

export const UI_ZOOM_MAX = 150;

export const UI_ZOOM_STEP = 5;

export const UI_ZOOM_PRESETS = [80, 90, 100, 110, 125] as const;

export const CHAT_PLATFORM_FILTER_KEY = "maam_chat_platform_filter_v1";

export const CHAT_FILTER_PREFS_STORAGE_KEY = "maam_chat_filter_prefs_v1";

export const MODAL_INNER_SCROLL_SELECTORS = [
  ".group-member-picker",
  ".tpl-list",
  ".ext-list",
  ".pool-list",
  ".dashboard-body",
  ".note-preview-box",
  ".group-knowledge-body",
  ".settings-tab-body",
  ".welfare-modal-scroll",
];

export const QUOTA_HOVER_DELAY_MS = 2000;

export const WELFARE_SEEN_LOTTERY_KEY = "maam_welfare_seen_lottery_v1";

export const SPONSOR_BANNER_DISMISS_KEY = "maam_sponsor_banner_dismiss_v1";

export const SPONSOR_BANNER_HIDDEN_KEY = "maam_sponsor_banner_hidden_v1";

export const SPONSOR_BANNER_DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const BRAIN_PROTOCOL_PROVIDERS: ReadonlySet<ProviderId> = new Set([
  "muse",
  "hark",
  "cue",
  "xiaodou",
  "dot",
  "gemini",
]);

export const ALL_MENTION_KEYWORDS = ["全体成员", "所有人", "全体", "all"];

export const INPUT_FORM_MODAL_KINDS: ReadonlySet<ModalMode["kind"]> = new Set([
  "add",
  "rename",
  "settings",
  "custom-provider",
  "prompt-templates",
  "proxy-pool",
  "group-knowledge",
  "note-editor",
  "welfare",
]);

