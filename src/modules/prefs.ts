// 本地偏好与存储读取（主题、外观、布局、排序、同步选项等）

import type { AppearanceConfig, AppearanceDensity, CloudSyncProvider, ManagerSnapshot, ThemeMode } from "../types";
import type { DesktopChatSortMode, DesktopSidebarLayout } from "./app-types";
import { getDesktopExtensionTabs } from "../extensions";
import { t } from "../i18n";
import { APPEARANCE_STORAGE_KEY, CHAT_LAST_TOUCH_MS_KEY, DEFAULT_APPEARANCE, DESKTOP_CHAT_ORDER_KEY, DESKTOP_CHAT_SORT_MODE_KEY, DESKTOP_LIST_DEFAULT_W, DESKTOP_LIST_MAX_W, DESKTOP_LIST_MIN_W, DESKTOP_RAIL_DEFAULT_W, DESKTOP_RAIL_MAX_W, DESKTOP_RAIL_MIN_W, DESKTOP_SIDEBAR_LAYOUT_KEY, ICON_THEME_DARK, ICON_THEME_LIGHT, ICON_THEME_SYSTEM, REPLY_SOUND_PRESETS, SYNC_INCLUDE_FULL_CONFIG_KEY, SYNC_INCLUDE_PROXY_KEY, THEME_STORAGE_KEY } from "./constants";
import { sameSyncOrigin } from "./core-utils";

export function loadSavedThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "system") {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return "system";
}

export function themeLabel(mode: ThemeMode): string {
  if (mode === "dark") return t("深色");
  if (mode === "light") return t("浅色");
  return t("跟随");
}

export function themeIcon(mode: ThemeMode): string {
  if (mode === "dark") return ICON_THEME_DARK;
  if (mode === "light") return ICON_THEME_LIGHT;
  return ICON_THEME_SYSTEM;
}

export function loadAppearanceConfig(): AppearanceConfig {
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APPEARANCE };
    const parsed = JSON.parse(raw) as Partial<AppearanceConfig>;
    const accent =
      typeof parsed.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(parsed.accent.trim())
        ? parsed.accent.trim()
        : DEFAULT_APPEARANCE.accent;
    const density: AppearanceDensity = parsed.density === "compact" ? "compact" : "comfortable";
    const glassBlurPx = Number.isFinite(Number(parsed.glassBlurPx))
      ? Math.max(0, Math.min(60, Math.round(Number(parsed.glassBlurPx))))
      : DEFAULT_APPEARANCE.glassBlurPx;
    return {
      accent,
      density,
      glassBlurPx,
      reduceMotion: Boolean(parsed.reduceMotion),
      performanceMode: Boolean(parsed.performanceMode),
    };
  } catch {
    return { ...DEFAULT_APPEARANCE };
  }
}

export function shouldShowOfficialSyncPanel(state: ManagerSnapshot): boolean {
  const acct = state.cloudAccount;
  if (!acct?.loggedIn || !acct.isOfficial) return false;
  const w = state.settings.webdav;
  if (!w || !w.url?.trim()) return true;
  if (w.provider === "self_hosted" && sameSyncOrigin(w.url, acct.serverUrl)) return true;
  const hasOtherCreds = Boolean(w.authToken?.trim() || w.password?.trim() || w.autoSyncEnabled);
  return !hasOtherCreds;
}

export function resolveReplySoundPreset(id?: string | null) {
  const normalized = (id || "").trim().toLowerCase();
  return REPLY_SOUND_PRESETS.find((item) => item.id === normalized) ?? REPLY_SOUND_PRESETS[0];
}

export function loadDesktopSidebarLayout(): DesktopSidebarLayout {
  const def: DesktopSidebarLayout = {
    railVisible: true,
    listVisible: true,
    railWidth: DESKTOP_RAIL_DEFAULT_W,
    listWidth: DESKTOP_LIST_DEFAULT_W,
  };
  try {
    const raw = localStorage.getItem(DESKTOP_SIDEBAR_LAYOUT_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw) as Partial<DesktopSidebarLayout>;
    return {
      railVisible: typeof p.railVisible === "boolean" ? p.railVisible : true,
      listVisible: typeof p.listVisible === "boolean" ? p.listVisible : true,
      railWidth:
        typeof p.railWidth === "number" && Number.isFinite(p.railWidth)
          ? Math.max(DESKTOP_RAIL_MIN_W, Math.min(DESKTOP_RAIL_MAX_W, Math.round(p.railWidth)))
          : DESKTOP_RAIL_DEFAULT_W,
      listWidth:
        typeof p.listWidth === "number" && Number.isFinite(p.listWidth)
          ? Math.max(DESKTOP_LIST_MIN_W, Math.min(DESKTOP_LIST_MAX_W, Math.round(p.listWidth)))
          : DESKTOP_LIST_DEFAULT_W,
    };
  } catch {
    return def;
  }
}

export function findRawSplitExtensionTab() {
  return getDesktopExtensionTabs().find((tab) => typeof tab.renderSplitStage === "function");
}

export function loadDesktopChatSortMode(): DesktopChatSortMode {
  try {
    return localStorage.getItem(DESKTOP_CHAT_SORT_MODE_KEY) === "manual" ? "manual" : "recent";
  } catch {
    return "recent";
  }
}

export function saveDesktopChatSortMode(mode: DesktopChatSortMode): void {
  try {
    localStorage.setItem(DESKTOP_CHAT_SORT_MODE_KEY, mode);
  } catch {}
}

export function loadChatLastTouchMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(CHAT_LAST_TOUCH_MS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === "number" && Number.isFinite(v) && v > 0) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function latestMessageTimestamp(messages?: Array<{ createdAtMs?: number }>): number {
  if (!messages || messages.length === 0) return 0;
  let maxTs = 0;
  for (const m of messages) {
    if (typeof m.createdAtMs === "number" && m.createdAtMs > maxTs) {
      maxTs = m.createdAtMs;
    }
  }
  return maxTs;
}

export function loadDesktopChatOrder(): string[] {
  try {
    const raw = localStorage.getItem(DESKTOP_CHAT_ORDER_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveDesktopChatOrder(order: string[]): void {
  try {
    localStorage.setItem(DESKTOP_CHAT_ORDER_KEY, JSON.stringify(order));
  } catch {}
}

export function normalizeCloudProviderUi(provider?: CloudSyncProvider | null): "self_hosted" | "webdav" {
  return provider === "webdav" ? "webdav" : "self_hosted";
}

export function loadSavedIncludeProxy(fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(SYNC_INCLUDE_PROXY_KEY);
    if (raw === "1") return true;
    if (raw === "0") return false;
  } catch {
  }
  return fallback;
}

export function loadSavedIncludeFullConfig(fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(SYNC_INCLUDE_FULL_CONFIG_KEY);
    if (raw === "1") return true;
    if (raw === "0") return false;
  } catch {
  }
  return fallback;
}

export function getCloudSyncIndicator(state: ManagerSnapshot): {
  dotClass: "online" | "connecting" | "idle";
  badgeClass: "online" | "connecting" | "offline";
  badgeText: string;
  subtitle: string;
  tooltip: string;
} | null {
  const w = state.settings.webdav;
  if (!w) return null;
  if (w.provider === "self_hosted" && w.authToken) {
    const st = state.selfHostedSyncStatus;
    const connected = Boolean(st?.connected);
    const connecting = Boolean(st?.connecting);
    const badgeText = connected
      ? t("已实时连接")
      : connecting
        ? t("连接中...")
        : t("未实时连接");
    let host = w.url || "";
    try {
      host = new URL(w.url).host || host;
    } catch {
    }
    const userLabel = w.username || "-";
    return {
      dotClass: connected ? "online" : connecting ? "connecting" : "idle",
      badgeClass: connected ? "online" : connecting ? "connecting" : "offline",
      badgeText,
      subtitle: host ? `${userLabel} · ${host}` : userLabel,
      tooltip: t(
        "自建实时同步 · {0} ({1}) · {2}",
        userLabel,
        host || "-",
        badgeText
      ),
    };
  }
  if (w.provider === "webdav" && w.autoSyncEnabled) {
    let host = w.url || "";
    try {
      host = new URL(w.url).host || host;
    } catch {
    }
    return {
      dotClass: "online",
      badgeClass: "online",
      badgeText: t("WebDAV 已启用"),
      subtitle: host || t("WebDAV 自动同步"),
      tooltip: t("WebDAV 自动同步 · {0}", host || "-"),
    };
  }
  return null;
}

