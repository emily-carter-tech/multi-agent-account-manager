// 通用纯函数工具：本地化、时间/字节格式化、账号键比较、未读计数与 provider 展示

import type { ExtensionUnreadTarget } from "../extensions";
import type { AccountKey, AccountRecord, DesktopControlProgressPayload, GroupChatRecord, ManagerSnapshot, ProviderId, ProviderInfo, UpdateProgressEvent } from "../types";
import type { GlobalSearchHit } from "./app-types";
import { escapeHtml, t } from "../i18n";
import { PROVIDER_LOGOS, UI_ZOOM_MAX, UI_ZOOM_MIN, UNREAD_STORAGE_KEY, UNSUPPORTED_BUILTIN_PROVIDER_IDS } from "./constants";

export function localizeProviderName(prov: Pick<ProviderInfo, "name"> | null | undefined): string {
  const raw = prov?.name ?? "";
  return raw ? t(raw) : "";
}

export function localizeProviderShortName(prov: Pick<ProviderInfo, "shortName"> | null | undefined): string {
  const raw = prov?.shortName ?? "";
  return raw ? t(raw) : "";
}

export function localizeAccountAlias(alias: string | null | undefined): string {
  const clean = (alias ?? "").trim();
  return clean === "已登录账号" ? t("已登录账号") : (alias ?? "");
}

export function isSafeExternalHttpUrl(raw: string): boolean {
  return /^https?:\/\//i.test(raw.trim());
}

export function loadUnreadCountsMap(): Record<string, number> {
  try {
    localStorage.removeItem("maam_unread_counts_v1");
    const raw = localStorage.getItem(UNREAD_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const out: Record<string, number> = {};
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === "number" && v > 0) {
            out[k] = Math.floor(v);
          }
        }
        return out;
      }
    }
  } catch {
  }
  return {};
}

export function unreadKeyForGroup(groupId: string): string {
  return `group:${groupId}`;
}

export function unreadKeyForAccount(providerId: string, uuid: string): string {
  return `acc:${providerId}:${uuid}`;
}

export function renderUnreadBadgeHtml(count: number, cls = "wx-unread-badge"): string {
  if (count <= 0) return "";
  return `<span class="${cls}">${count > 99 ? "99+" : count}</span>`;
}

export function isUnsupportedProvider(provider?: ProviderInfo | null): boolean {
  if (!provider) return false;
  return !provider.enabled || (!provider.isCustom && UNSUPPORTED_BUILTIN_PROVIDER_IDS.has(provider.id));
}

export function isUnsupportedProviderId(
  providerId?: string | null,
  state?: ManagerSnapshot | null
): boolean {
  if (!providerId) return false;
  const prov = state?.providers.find((p) => p.id === providerId);
  if (prov) return isUnsupportedProvider(prov);
  return UNSUPPORTED_BUILTIN_PROVIDER_IDS.has(providerId);
}

export function customProviderBadgeColor(providerId: string): string {
  const palette = ["#2563eb", "#7c3aed", "#059669", "#d97706", "#db2777", "#0891b2"];
  let hash = 0;
  for (let i = 0; i < providerId.length; i += 1) {
    hash = (hash * 31 + providerId.charCodeAt(i)) >>> 0;
  }
  return palette[hash % palette.length];
}

export function makeSearchSnippet(content: string, queryLower: string): string {
  const flat = content.replace(/\s+/g, " ").trim();
  const idx = flat.toLowerCase().indexOf(queryLower);
  if (idx < 0) return flat.slice(0, 72);
  const start = Math.max(0, idx - 18);
  const end = Math.min(flat.length, idx + queryLower.length + 46);
  return `${start > 0 ? "…" : ""}${flat.slice(start, end)}${end < flat.length ? "…" : ""}`;
}

export function searchAllMessages(state: ManagerSnapshot, rawQuery: string, limit = 24): GlobalSearchHit[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];
  const hits: GlobalSearchHit[] = [];
  const provMap = new Map(state.providers.map((p) => [p.id, p]));
  const accMap = new Map(state.accounts.map((a) => [`${a.providerId}:${a.uuid}`, a]));
  const extMap = new Map((state.externalAgents ?? []).map((e) => [e.id, e]));

  for (const g of state.groupChats) {
    for (let i = g.messages.length - 1; i >= 0; i -= 1) {
      const m = g.messages[i];
      if (!m.content || !m.content.toLowerCase().includes(q)) continue;
      hits.push({
        kind: "group",
        groupId: g.id,
        msgId: m.id,
        title: g.name,
        badge: m.senderName || (m.role === "user" ? t("我") : t("群聊")),
        snippet: makeSearchSnippet(m.content, q),
        createdAtMs: m.createdAtMs,
      });
    }
  }

  for (const dc of state.cueDirectChats ?? []) {
    const pid = dc.providerId ?? "cue";
    const acc = accMap.get(`${pid}:${dc.accountUuid}`);
    const ext = extMap.get(dc.accountUuid);
    const prov = provMap.get(pid);
    const title = acc?.alias || ext?.name || dc.accountUuid;
    const badge = prov?.shortName || pid;

    for (let i = dc.messages.length - 1; i >= 0; i -= 1) {
      const m = dc.messages[i];
      if (!m.content || !m.content.toLowerCase().includes(q)) continue;
      hits.push({
        kind: "direct",
        providerId: pid,
        accountUuid: dc.accountUuid,
        topicId: null,
        msgId: m.id,
        title,
        badge,
        snippet: makeSearchSnippet(m.content, q),
        createdAtMs: m.createdAtMs,
      });
    }
    for (const topic of dc.archivedTopics ?? []) {
      for (let i = topic.messages.length - 1; i >= 0; i -= 1) {
        const m = topic.messages[i];
        if (!m.content || !m.content.toLowerCase().includes(q)) continue;
        hits.push({
          kind: "direct",
          providerId: pid,
          accountUuid: dc.accountUuid,
          topicId: topic.id,
          msgId: m.id,
          title: `${title} · ${topic.title}`,
          badge,
          snippet: makeSearchSnippet(m.content, q),
          createdAtMs: m.createdAtMs,
        });
      }
    }
  }

  hits.sort((a, b) => b.createdAtMs - a.createdAtMs);
  return hits.slice(0, limit);
}

export function darkenHex(hex: string, ratio = 0.14): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * (1 - ratio)));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * (1 - ratio)));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * (1 - ratio)));
  return `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return `rgba(37, 99, 235, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function sameSyncOrigin(a: string | undefined, b: string | undefined): boolean {
  const cleanA = (a || "").trim().replace(/\/+$/, "").toLowerCase();
  const cleanB = (b || "").trim().replace(/\/+$/, "").toLowerCase();
  return Boolean(cleanA && cleanB && cleanA === cleanB);
}

export function formatAccountExpiryLabel(ms: number | null | undefined): string {
  if (!ms || ms <= 0) return "";
  try {
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString();
  } catch {
    return "";
  }
}

export function formatDevicePlatformTag(raw: string): string {
  const clean = (raw || "").trim().toLowerCase();
  if (clean === "macos") return "macOS";
  if (clean === "windows") return "Windows";
  if (clean === "android") return "Android";
  if (clean === "ios") return "iOS";
  if (clean === "linux") return "Linux";
  return raw || "-";
}

export function formatLastSeenTime(ms: number): string {
  if (!ms || ms <= 0) return "";
  const diff = Math.max(0, Date.now() - ms);
  if (diff < 60_000) return t("刚刚");
  if (diff < 3_600_000) return t("{0} 分钟前", Math.floor(diff / 60_000));
  if (diff < 86_400_000) return t("{0} 小时前", Math.floor(diff / 3_600_000));
  return t("{0} 天前", Math.floor(diff / 86_400_000));
}

export function clampUiZoomPercent(v?: number | null): number {
  const raw = Number(v);
  if (!Number.isFinite(raw)) return 100;
  return Math.max(UI_ZOOM_MIN, Math.min(UI_ZOOM_MAX, Math.round(raw)));
}

export function loadStringSetStorage(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveStringSetStorage(key: string, values: Set<string>): void {
  try {
    localStorage.setItem(key, JSON.stringify([...values]));
  } catch {
    // ignore storage errors
  }
}

export function waitNextFramePainted(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

export function unreadKeyForExtensionTarget(target: ExtensionUnreadTarget): string {
  return target.kind === "group"
    ? unreadKeyForGroup(target.groupId)
    : unreadKeyForAccount(target.providerId, target.uuid);
}

export function resolveElementProviderId(el: HTMLElement | null, fallback: ProviderId): ProviderId {
  const pid =
    el?.dataset.providerId ||
    el?.closest<HTMLElement>("[data-provider-id]")?.dataset.providerId;
  return (pid as ProviderId) || fallback;
}

export function isCustomProviderId(providerId: string): boolean {
  return providerId.startsWith("custom-");
}

export function matchesChatFilterForHit(hit: GlobalSearchHit, filter: string): boolean {
  if (filter === "all") return true;
  if (filter === "group") return hit.kind === "group";
  if (filter === "external") {
    return hit.kind !== "group" && (hit.providerId === "api" || hit.providerId === "cli");
  }
  return hit.kind !== "group" && hit.providerId === filter;
}

export function isSameKey(a: AccountKey | null, b: AccountRecord): boolean {
  return Boolean(a && a.providerId === b.providerId && a.uuid === b.uuid);
}

export function sameAccountKey(a: AccountKey, b: AccountKey): boolean {
  return a.providerId === b.providerId && a.uuid === b.uuid;
}

export function isMobilePlatform(platform: ManagerSnapshot["platform"] | undefined): boolean {
  return platform === "android" || platform === "ios";
}

export function parseCueRoleUuid(rawUuid: string): { baseUuid: string; roleUid: string | null } {
  const trimmed = (rawUuid ?? "").trim();
  const idx = trimmed.indexOf("#");
  if (idx > 0) {
    const baseUuid = trimmed.slice(0, idx).trim();
    const roleUid = trimmed.slice(idx + 1).trim();
    return { baseUuid, roleUid: roleUid || null };
  }
  return { baseUuid: trimmed, roleUid: null };
}

export function baseMemberKey(key: AccountKey): AccountKey {
  if (key.providerId === "cue") {
    const { baseUuid } = parseCueRoleUuid(key.uuid);
    return { providerId: key.providerId, uuid: baseUuid };
  }
  return key;
}

export function findAccountPageError(
  state: ManagerSnapshot | null,
  key: AccountKey
): string | null {
  if (!state?.accountErrors) return null;
  const bk = baseMemberKey(key);
  const hit = state.accountErrors.find(
    (e) => e.providerId === bk.providerId && e.uuid === bk.uuid
  );
  return hit && hit.message.trim() ? hit.message.trim() : null;
}

export function isAccountGroupEligible(state: ManagerSnapshot, acc: AccountRecord): boolean {
  const provider = state.providers.find((p) => p.id === acc.providerId);
  if (!provider || !provider.enabled) return false;
  if (acc.authState !== "authenticated") return false;
  if (typeof acc.cookieExpiresAtMs === "number" && acc.cookieExpiresAtMs <= Date.now()) {
    return false;
  }
  if (findAccountPageError(state, acc)) return false;
  return true;
}

export function formatShortTime(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatChatDividerTime(ms: number): string {
  const d = new Date(ms);
  const now = new Date();
  const timeStr = formatShortTime(ms);
  const sameYear = d.getFullYear() === now.getFullYear();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((todayStart - targetStart) / 86_400_000);
  if (diffDays === 0) return timeStr;
  if (diffDays === 1) return t("昨天 {0}", timeStr);
  if (sameYear) return t("{0}月{1}日 {2}", d.getMonth() + 1, d.getDate(), timeStr);
  return t("{0}年{1}月{2}日 {3}", d.getFullYear(), d.getMonth() + 1, d.getDate(), timeStr);
}

export function shouldShowChatTimeDivider(prevMs: number | null, currMs: number): boolean {
  if (prevMs === null) return true;
  if (currMs - prevMs >= 5 * 60 * 1000) return true;
  const p = new Date(prevMs);
  const c = new Date(currMs);
  return (
    p.getFullYear() !== c.getFullYear() ||
    p.getMonth() !== c.getMonth() ||
    p.getDate() !== c.getDate()
  );
}

export function groupHasNeedsAuth(group: GroupChatRecord): boolean {
  return group.messages.some((m) => m.status === "needs_auth");
}

export function isExternalProviderId(providerId: ProviderId): boolean {
  return providerId === "api" || providerId === "cli";
}

export function isLocalhostApiUrl(rawUrl: string): boolean {
  const clean = rawUrl.trim();
  if (!clean) return false;
  try {
    const u = new URL(clean.includes("://") ? clean : `https://${clean}`);
    const h = u.hostname.toLowerCase();
    if (
      h === "localhost" ||
      h === "127.0.0.1" ||
      h === "::1" ||
      h === "0.0.0.0" ||
      h.endsWith(".local") ||
      h.endsWith(".localhost")
    ) {
      return true;
    }
    if (/^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)) {
      return true;
    }
  } catch {}
  return false;
}

export function isApngDataUrl(dataUrl: string): boolean {
  if (!dataUrl.startsWith("data:image/png;base64,")) return false;
  try {
    const b64 = dataUrl.slice("data:image/png;base64,".length, "data:image/png;base64,".length + 128);
    const pad = b64.length % 4 === 0 ? b64 : b64.slice(0, b64.length - (b64.length % 4));
    return atob(pad).includes("acTL");
  } catch {
    return false;
  }
}

export function renderProviderLogo(provider: ProviderInfo, extraClass = ""): string {
  const unsupportedCls = isUnsupportedProvider(provider) ? "icon-unsupported" : "";
  const cfg = PROVIDER_LOGOS[provider.id];
  if (cfg) {
    const cls = `${extraClass} ${cfg.fullBleed ? "full-bleed" : ""} ${cfg.monoDark ? "mono-dark-logo" : ""} ${unsupportedCls}`.trim();
    return `<img src="${cfg.src}" alt="${escapeHtml(provider.shortName)}" class="${cls}" draggable="false" />`;
  }
  const initial = Array.from(provider.shortName.trim())[0]?.toUpperCase() || "A";
  const color = provider.isCustom ? customProviderBadgeColor(provider.id) : "";
  const styleAttr = color ? ` style="background:${color};color:#fff"` : "";
  const tagCls = `group-provider-tag ${extraClass} ${unsupportedCls}`.trim();
  return `<span class="${escapeHtml(tagCls)}"${styleAttr}>${escapeHtml(initial)}</span>`;
}

export function renderCategoryIcon(
  state: ManagerSnapshot,
  cat: { id: string; label: string }
): string {
  if (cat.id === "api") {
    return `<span class="cat-ext-icon ext-api" aria-hidden="true">API</span>`;
  }
  if (cat.id === "cli") {
    return `<span class="cat-ext-icon ext-cli" aria-hidden="true">&gt;_</span>`;
  }
  const provider = state.providers.find((p) => p.id === cat.id);
  if (provider) {
    return renderProviderLogo(provider, "cat-logo-img");
  }
  const initial = Array.from(cat.label.trim())[0]?.toUpperCase() || "A";
  return `<span class="group-provider-tag">${escapeHtml(initial)}</span>`;
}

export function computeAvatarText(acc: AccountRecord): string {
  if (acc.autoAlias) {
    return "@";
  }
  const clean = acc.alias.trim();
  const first = Array.from(clean)[0];
  return first ? first.toUpperCase() : "#";
}

export function formatLocalDateTime(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return idx === 0 ? `${Math.round(val)} B` : `${val.toFixed(1)} ${units[idx]}`;
}

export function formatProgressSummary(evt: UpdateProgressEvent): string {
  if (evt.stage === "verifying") return t("校验中");
  if (evt.stage === "installing") return t("正在替换");
  if (evt.stage === "ready") return t("完成");
  if (evt.stage === "needs_permission") return t("待授权");
  const pct = typeof evt.percent === "number" ? `${evt.percent}%` : "";
  const transferred = evt.total
    ? `${formatBytes(evt.downloaded)} / ${formatBytes(evt.total)}`
    : evt.downloaded > 0
      ? formatBytes(evt.downloaded)
      : "";
  if (pct && transferred) return `${pct} · ${transferred}`;
  return pct || transferred;
}

export function currentProvider(state: ManagerSnapshot): ProviderInfo {
  return (
    state.providers.find((p) => p.id === state.selectedProviderId) ??
    state.providers[0]
  );
}

export function supportsAccountProxy(platform: ManagerSnapshot["platform"]): boolean {
  return (
    platform === "macos" ||
    platform === "windows" ||
    platform === "ios" ||
    platform === "android"
  );
}

export function formatDesktopControlLabel(p: DesktopControlProgressPayload): string {
  const name = p.targetName || t("助手");
  const action = p.action || t("执行中");
  return p.maxSteps > 0
    ? t("正在控制电脑（{0} · 第 {1}/{2} 步）：{3}", name, p.step, p.maxSteps, action)
    : t("正在控制电脑（{0} · 第 {1} 步）：{2}", name, p.step, action);
}

export async function copyTextWithFlash(text: string, btn: HTMLElement | null, doneLabel = t("已复制")): Promise<void> {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    if (btn) {
      const prev = btn.textContent;
      btn.textContent = doneLabel;
      setTimeout(() => {
        if (btn.isConnected && prev !== null) {
          btn.textContent = prev;
        }
      }, 1200);
    }
  } catch {
    // ignore clipboard failures in restricted views
  }
}

export function memberProviderTag(providerId: string): string {
  if (providerId === "muse") return "Muse";
  if (providerId === "hark") return "Hark";
  if (providerId === "cue") return "Cue";
  if (providerId === "xiaodou") return t("小豆");
  if (providerId === "dot") return "Dot";
  if (providerId === "gemini") return "Gemini";
  if (providerId === "api") return "API";
  if (providerId === "cli") return "CLI";
  return providerId;
}

export function hasActiveGroupRelay(group: GroupChatRecord): boolean {
  return group.messages.some(
    (m) =>
      m.role === "assistant" &&
      (m.status === "queued" ||
        m.status === "sending" ||
        m.status === "streaming" ||
        m.status === "waiting_approval")
  );
}

export function withBootTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function parseWhitelistInput(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[\n,，]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

