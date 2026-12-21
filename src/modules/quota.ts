// 账号额度、在线状态与 Cookie 过期展示逻辑（纯函数，不直接依赖全局状态）

import type { AccountRecord, ManagerSnapshot, QuotaDetail } from "../types";
import type { AccountPresenceState, CookieExpiryDisplay, CookieExpiryTone, QuotaStatus, SidebarQuotaSummary, SidebarQuotaTone } from "./app-types";
import { escapeHtml, t, tBackend, tHtml } from "../i18n";
import { findAccountPageError, formatLocalDateTime, isCustomProviderId, localizeProviderShortName } from "./core-utils";

export function findBestAvailableAccount(
  state: ManagerSnapshot,
  providerId: string,
  excludeUuid?: string
): AccountRecord | null {
  const candidates = state.accounts.filter((a) => {
    if (a.providerId !== providerId) return false;
    if (excludeUuid && a.uuid === excludeUuid) return false;
    if (a.authState !== "authenticated") return false;
    if (findAccountPageError(state, a)) return false;
    const presence = resolveAccountPresence(state, a);
    if (presence.state === "limited" || presence.state === "offline") return false;
    return true;
  });
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    const ra = typeof a.quotaPercent === "number" ? Math.max(0, 100 - a.quotaPercent) : 50;
    const rb = typeof b.quotaPercent === "number" ? Math.max(0, 100 - b.quotaPercent) : 50;
    return rb - ra;
  });
  return candidates[0];
}

export function collectDashboardAlertItems(state: ManagerSnapshot): Array<{
  acc: AccountRecord;
  providerName: string;
  issueType: "logged_out" | "limited" | "cookie_expired" | "cookie_expiring" | "error";
  issueText: string;
  replacement: AccountRecord | null;
}> {
  const enabledProviders = new Map(
    state.providers.filter((p) => p.enabled).map((p) => [p.id, p])
  );
  const items: Array<{
    acc: AccountRecord;
    providerName: string;
    issueType: "logged_out" | "limited" | "cookie_expired" | "cookie_expiring" | "error";
    issueText: string;
    replacement: AccountRecord | null;
  }> = [];

  for (const acc of state.accounts) {
    const prov = enabledProviders.get(acc.providerId);
    if (!prov) continue;
    const pageError = findAccountPageError(state, acc);
    const presence = resolveAccountPresence(state, acc);
    const cookieInfo = formatCookieExpiry(acc);

    if (prov.isCustom) {
      if (pageError) {
        items.push({
          acc,
          providerName: localizeProviderShortName(prov),
          issueType: "error",
          issueText: tBackend(pageError),
          replacement: findBestAvailableAccount(state, acc.providerId, acc.uuid),
        });
      }
      continue;
    }

    if (acc.authState === "logged_out") {
      items.push({
        acc,
        providerName: localizeProviderShortName(prov),
        issueType: "logged_out",
        issueText: t("登录已失效"),
        replacement: findBestAvailableAccount(state, acc.providerId, acc.uuid),
      });
    } else if (pageError) {
      items.push({
        acc,
        providerName: localizeProviderShortName(prov),
        issueType: "error",
        issueText: tBackend(pageError),
        replacement: findBestAvailableAccount(state, acc.providerId, acc.uuid),
      });
    } else if (presence.state === "limited") {
      items.push({
        acc,
        providerName: localizeProviderShortName(prov),
        issueType: "limited",
        issueText: t("额度耗尽{0}", presence.resetText ? ` (${presence.resetText})` : ""),
        replacement: findBestAvailableAccount(state, acc.providerId, acc.uuid),
      });
    } else if (cookieInfo && (cookieInfo.tone === "expired" || cookieInfo.tone === "critical")) {
      items.push({
        acc,
        providerName: localizeProviderShortName(prov),
        issueType: cookieInfo.tone === "expired" ? "cookie_expired" : "cookie_expiring",
        issueText: cookieInfo.shortText,
        replacement: findBestAvailableAccount(state, acc.providerId, acc.uuid),
      });
    }
  }
  return items;
}

export function resolveAccountPresence(
  state: ManagerSnapshot,
  acc: AccountRecord
): {
  state: AccountPresenceState;
  label: string;
  resetText: string;
} {
  const pageError = findAccountPageError(state, acc);
  if (isCustomProviderId(acc.providerId)) {
    if (pageError) {
      return {
        state: "offline",
        label: t("异常"),
        resetText: "",
      };
    }
    return {
      state: "online",
      label: t("已就绪"),
      resetText: "",
    };
  }
  if (acc.authState === "logged_out" || Boolean(pageError)) {
    return {
      state: "offline",
      label: pageError ? t("异常") : t("需重登"),
      resetText: "",
    };
  }
  const quotaState = resolveQuotaState(acc);
  const resetText = formatShortResetText(acc.quotaDetail?.planSubtext ?? null);
  if (quotaState.status === "critical") {
    return {
      state: "limited",
      label: quotaState.label || t("已限额"),
      resetText,
    };
  }
  if (quotaState.status === "low") {
    return {
      state: "low",
      label: quotaState.label || t("偏低"),
      resetText,
    };
  }
  if (acc.authState === "authenticated") {
    return {
      state: "online",
      label: t("在线可聊"),
      resetText,
    };
  }
  return {
    state: "unknown",
    label: t("待检测"),
    resetText,
  };
}

export function renderPresencePip(presence: { state: AccountPresenceState; label: string; resetText: string }): string {
  const title = presence.resetText
    ? `${presence.label} · ${presence.resetText}`
    : presence.label;
  if (presence.state === "limited") {
    return `<span class="wx-presence-dot limited" title="${escapeHtml(title)}">${tHtml("限")}</span>`;
  }
  if (presence.state === "offline") {
    return `<span class="wx-presence-dot offline" title="${escapeHtml(title)}">!</span>`;
  }
  if (presence.state === "low") {
    return `<span class="wx-presence-dot low" title="${escapeHtml(title)}"></span>`;
  }
  if (presence.state === "online") {
    return `<span class="wx-presence-dot online" title="${escapeHtml(title)}"></span>`;
  }
  return `<span class="wx-presence-dot unknown" title="${escapeHtml(title)}"></span>`;
}

export function formatCompactSidebarReset(raw: string | null): string {
  const short = formatShortResetText(raw);
  if (!short) return "";
  if (!/(重置|有效|后|天|小时|分|秒|reset|expire|valid|\d)/i.test(short)) {
    return "";
  }
  return short.replace(/^约\s*/, "").trim();
}

export function buildSidebarQuotaSummary(
  acc: AccountRecord,
  presence: { state: AccountPresenceState; label: string; resetText: string },
  quotaState: { status: QuotaStatus; label: string; extraDepleted: boolean }
): SidebarQuotaSummary | null {
  if (presence.state === "offline") return null;
  const d = acc.quotaDetail;
  const hasAnyQuota = Boolean(
    d || (acc.quotaText && acc.quotaText.trim()) || typeof acc.quotaPercent === "number"
  );
  if (!hasAnyQuota) return null;

  const tone: SidebarQuotaTone =
    presence.state === "limited"
      ? "limited"
      : quotaState.status === "extra"
        ? "extra"
        : quotaState.status === "low" || presence.state === "low"
          ? "low"
          : "normal";

  const resetText = formatCompactSidebarReset(d?.planSubtext ?? null);

  if (tone === "limited") {
    const limitedLabel =
      quotaState.label && quotaState.label !== t("用尽") ? quotaState.label : t("已限额");
    return {
      tone: "limited",
      barPct: 100,
      wideText: limitedLabel,
      narrowText: t("已限额"),
      resetText,
      title: [acc.quotaText ? tBackend(acc.quotaText) : limitedLabel, d?.planSubtext ? tBackend(d.planSubtext) : ""].filter(Boolean).join(" · "),
    };
  }

  if (d) {
    const extraIsCap = Boolean(d.extraLabel && /月|周|monthly|weekly/i.test(d.extraLabel));
    if (extraIsCap) {
      const primaryPct =
        typeof d.planUsedPercent === "number"
          ? Math.max(0, Math.min(100, d.planUsedPercent))
          : null;
      const secondaryPct =
        typeof d.extraUsedPercent === "number"
          ? Math.max(0, Math.min(100, d.extraUsedPercent))
          : null;
      const primaryKey = /5小时|5h/i.test(d.planLabel) ? "5h {0}%" : "日 {0}%";
      const secondaryKey = /周|weekly/i.test(d.extraLabel || "") ? "周 {0}%" : "月 {0}%";
      const parts: string[] = [];
      if (primaryPct !== null) parts.push(t(primaryKey, primaryPct));
      if (secondaryPct !== null) parts.push(t(secondaryKey, secondaryPct));
      const fallback = tBackend(splitQuotaValue(d.planValue).main || acc.quotaText || "");
      const wideText = parts.length > 0 ? parts.join(" · ") : fallback;
      const narrowText = primaryPct !== null ? t(primaryKey, primaryPct) : fallback;
      return {
        tone,
        barPct: primaryPct,
        wideText,
        narrowText,
        resetText,
        title: [acc.quotaText ? tBackend(acc.quotaText) : wideText, d.planSubtext ? tBackend(d.planSubtext) : ""].filter(Boolean).join(" · "),
      };
    }

    if (quotaState.status === "extra") {
      const shortExtra = formatShortExtraText(d, quotaState.extraDepleted) || t("用额外");
      const extraPct =
        typeof d.extraUsedPercent === "number"
          ? Math.max(0, Math.min(100, d.extraUsedPercent))
          : null;
      return {
        tone: "extra",
        barPct: extraPct ?? 100,
        wideText: shortExtra,
        narrowText: extraPct !== null ? t("额外 {0}%", extraPct) : t("用额外"),
        resetText: formatCompactSidebarReset(d.extraSubtext ?? d.planSubtext ?? null),
        title:
          [
            d.extraLabel ? tBackend(d.extraLabel) : "",
            d.extraValue ? tBackend(d.extraValue) : "",
            d.extraSubtext ? tBackend(d.extraSubtext) : "",
          ].filter(Boolean).join(" · ") || shortExtra,
      };
    }

    if (typeof d.planUsedPercent === "number") {
      const usedPct = Math.max(0, Math.min(100, d.planUsedPercent));
      const hasUsableExtra =
        Boolean(d.extraLabel || d.extraValue || d.extraUsedPercent !== null) &&
        !quotaState.extraDepleted;
      const baseText = t("已用 {0}%", usedPct);
      const wideText = hasUsableExtra ? `${baseText} · ${t("+额外")}` : baseText;
      return {
        tone,
        barPct: usedPct,
        wideText,
        narrowText: `${usedPct}%`,
        resetText,
        title: [acc.quotaText ? tBackend(acc.quotaText) : wideText, d.planSubtext ? tBackend(d.planSubtext) : ""].filter(Boolean).join(" · "),
      };
    }

    const parsedMain = tBackend(splitQuotaValue(d.planValue).main || acc.quotaText || "");
    const pct =
      typeof acc.quotaPercent === "number"
        ? Math.max(0, Math.min(100, acc.quotaPercent))
        : null;
    return {
      tone,
      barPct: pct,
      wideText: parsedMain,
      narrowText: parsedMain,
      resetText,
      title: [acc.quotaText ? tBackend(acc.quotaText) : parsedMain, d.planSubtext ? tBackend(d.planSubtext) : ""].filter(Boolean).join(" · "),
    };
  }

  const remPct =
    typeof acc.quotaPercent === "number"
      ? Math.max(0, Math.min(100, acc.quotaPercent))
      : null;
  const usedBar = remPct !== null ? Math.max(0, Math.min(100, 100 - remPct)) : null;
  const text =
    (acc.quotaText ? tBackend(acc.quotaText.trim()) : "") || (usedBar !== null ? t("已用 {0}%", usedBar) : "");
  if (!text) return null;
  return {
    tone,
    barPct: usedBar,
    wideText: text,
    narrowText: usedBar !== null ? `${usedBar}%` : text,
    resetText: "",
    title: text,
  };
}

export function renderSidebarQuotaStrip(acc: AccountRecord, summary: SidebarQuotaSummary | null): string {
  if (!summary) return "";
  const barHtml =
    summary.barPct !== null
      ? `<span class="wx-quota-bar ${summary.tone}"><i style="width:${summary.barPct}%"></i></span>`
      : "";
  const resetHtml = summary.resetText
    ? `<span class="wx-quota-reset">${escapeHtml(summary.resetText)}</span>`
    : "";
  return `
    <div class="wx-quota-strip ${summary.tone}" data-quota-hover-provider="${escapeHtml(acc.providerId)}" data-quota-hover-uuid="${escapeHtml(acc.uuid)}">
      ${barHtml}
      <span class="wx-quota-text wx-quota-text-wide">${escapeHtml(summary.wideText)}</span>
      <span class="wx-quota-text wx-quota-text-narrow">${escapeHtml(summary.narrowText)}</span>
      ${resetHtml}
    </div>
  `;
}

export function splitQuotaValue(raw: string): { main: string; note: string | null } {
  const m = raw.trim().match(/^(.*?)\s*[（(]([^）)]+)[）)]\s*$/);
  if (m && m[1].trim()) {
    return { main: m[1].trim(), note: m[2].trim() };
  }
  return { main: raw.trim(), note: null };
}

export function resolveQuotaState(acc: AccountRecord): {
  status: QuotaStatus;
  label: string;
  extraDepleted: boolean;
} {
  if (acc.quotaDetail) {
    const d = acc.quotaDetail;
    const planUsed = d.planUsedPercent;
    const planVal = d.planValue || "";
    const planDepleted =
      (planUsed !== null && planUsed >= 100) ||
      planVal.includes("用尽") ||
      planVal.includes("DEPLETED");
    const planLow =
      !planDepleted &&
      ((planUsed !== null && planUsed >= 85) ||
        planVal.includes("偏低") ||
        planVal.includes("LOW"));
    const hasExtra = Boolean(
      d.extraLabel || d.extraValue || d.extraUsedPercent !== null
    );
    const extraUsed = d.extraUsedPercent;
    const extraVal = d.extraValue || "";
    const extraDepleted =
      hasExtra &&
      ((extraUsed !== null && extraUsed >= 100) ||
        extraVal.includes("用尽") ||
        extraVal.includes("耗尽") ||
        extraVal.includes("DEPLETED") ||
        /剩余\s*0(\s|个|口|$)/.test(extraVal));
    const extraLow =
      hasExtra &&
      !extraDepleted &&
      ((extraUsed !== null && extraUsed >= 85) ||
        extraVal.includes("偏低") ||
        extraVal.includes("LOW"));
    const extraIsCap = Boolean(d.extraLabel && /月|周|monthly|weekly/i.test(d.extraLabel));

    if (extraIsCap) {
      if (planDepleted) {
        return {
          status: "critical",
          label: /5小时|5h/i.test(d.planLabel) ? t("已限额") : t("日满"),
          extraDepleted,
        };
      }
      if (extraDepleted) {
        return {
          status: "critical",
          label: d.extraLabel && /周|weekly/i.test(d.extraLabel) ? t("周满") : t("月满"),
          extraDepleted,
        };
      }
      if (planLow || extraLow) {
        return { status: "low", label: t("偏低"), extraDepleted };
      }
      return { status: "normal", label: "", extraDepleted };
    }

    if (planDepleted) {
      if (!hasExtra || extraDepleted) {
        return { status: "critical", label: t("用尽"), extraDepleted };
      }
      if (extraLow) {
        return { status: "low", label: t("偏低"), extraDepleted };
      }
      return { status: "extra", label: t("用额外"), extraDepleted };
    }
    if (planLow) {
      if (!hasExtra || extraDepleted) {
        return { status: "low", label: t("偏低"), extraDepleted };
      }
      return { status: "normal", label: "", extraDepleted };
    }
    return { status: "normal", label: "", extraDepleted };
  }

  if (acc.quotaPercent === 0 || Boolean(acc.quotaText?.includes("用尽"))) {
    return { status: "critical", label: t("用尽"), extraDepleted: false };
  }
  if (
    (typeof acc.quotaPercent === "number" && acc.quotaPercent <= 15) ||
    Boolean(acc.quotaText?.includes("偏低"))
  ) {
    return { status: "low", label: t("偏低"), extraDepleted: false };
  }
  return { status: "normal", label: "", extraDepleted: false };
}

export function scoreAccountAvailability(
  acc: AccountRecord,
  pageError?: string | null
): {
  tier: number;
  score: number;
  available: boolean;
} {
  if (acc.authState === "logged_out" || pageError) {
    return { tier: 0, score: -1, available: false };
  }
  const q = resolveQuotaState(acc);
  if (q.status === "critical") {
    return { tier: 1, score: 0, available: false };
  }
  const d = acc.quotaDetail;
  if (d) {
    if (d.planUsedPercent === null && /无限|UNLIMITED/i.test(d.planValue)) {
      return { tier: 6, score: 100, available: true };
    }
    const extraIsCap = Boolean(d.extraLabel && /月|周|monthly|weekly/i.test(d.extraLabel));
    if (q.status === "extra") {
      const extraRem =
        typeof d.extraUsedPercent === "number" ? Math.max(0, 100 - d.extraUsedPercent) : 50;
      return { tier: 2, score: 200 + extraRem, available: true };
    }
    let rem =
      typeof d.planUsedPercent === "number"
        ? Math.max(0, 100 - d.planUsedPercent)
        : typeof acc.quotaPercent === "number"
          ? acc.quotaPercent
          : 50;
    if (extraIsCap && typeof d.extraUsedPercent === "number") {
      rem = Math.min(rem, Math.max(0, 100 - d.extraUsedPercent));
    }
    return { tier: q.status === "low" ? 3 : 5, score: rem, available: true };
  }
  if (typeof acc.quotaPercent === "number") {
    return { tier: q.status === "low" ? 3 : 5, score: acc.quotaPercent, available: true };
  }
  if (acc.authState === "authenticated") {
    return { tier: 4, score: 50, available: true };
  }
  return { tier: 2, score: 50, available: true };
}

export function compareAccountAvailability(
  a: AccountRecord,
  b: AccountRecord,
  state?: ManagerSnapshot | null
): number {
  const sa = scoreAccountAvailability(a, state ? findAccountPageError(state, a) : null);
  const sb = scoreAccountAvailability(b, state ? findAccountPageError(state, b) : null);
  if (sb.tier !== sa.tier) return sb.tier - sa.tier;
  return sb.score - sa.score;
}

export function formatShortResetText(raw: string | null): string {
  const clean = (raw ?? "").trim();
  if (!clean) return "";
  const m = clean.match(/^(?:每周限额将在|周限额重置时间[:：]?|将在)\s*(.+?)\s*$/);
  if (m && m[1]) {
    const inner = m[1].trim();
    const zhReset = inner.endsWith("重置") ? inner : t("{0}重置", inner);
    return tBackend(zhReset);
  }
  return tBackend(clean);
}

export function formatShortExtraText(
  detail: QuotaDetail,
  extraDepleted: boolean
): string | null {
  if (
    !detail.extraLabel &&
    !detail.extraValue &&
    detail.extraUsedPercent === null
  ) {
    return null;
  }
  const prefix =
    detail.extraLabel && /月|monthly/i.test(detail.extraLabel)
      ? t("月")
      : detail.extraLabel && /周|weekly/i.test(detail.extraLabel)
        ? t("周")
        : t("额外");
  if (extraDepleted) {
    return t("{0} 100% · 已耗尽", prefix);
  }
  const parsed = splitQuotaValue(detail.extraValue ?? "");
  const pctPart =
    typeof detail.extraUsedPercent === "number"
      ? `${detail.extraUsedPercent}%`
      : tBackend(parsed.main.replace(/^已使用\s*/, "").trim());
  const rawNote = parsed.note
    ? parsed.note
        .replace(/个?口令$/, "")
        .replace(/\s*tokens?$/i, "")
        .trim()
    : "";
  const remMatch = rawNote.match(/^剩余\s*(.+)$/);
  const notePart = remMatch ? t("余 {0}", remMatch[1].trim()) : tBackend(rawNote);
  if (pctPart && notePart) {
    return `${prefix} ${pctPart} · ${notePart}`;
  }
  if (notePart) {
    return `${prefix} · ${notePart}`;
  }
  if (pctPart) {
    return `${prefix} ${pctPart}`;
  }
  return detail.extraLabel ? tBackend(detail.extraLabel) : t("额外额度");
}

export function formatCookieExpiry(acc: AccountRecord): CookieExpiryDisplay | null {
  if (isCustomProviderId(acc.providerId) || acc.authState === "logged_out") return null;

  if (typeof acc.cookieExpiresAtMs === "number") {
    const diffMs = acc.cookieExpiresAtMs - Date.now();
    const absStr = formatLocalDateTime(acc.cookieExpiresAtMs);
    if (diffMs <= 0) {
      return {
        tone: "expired",
        shortText: t("Cookie 已过期"),
        detailText: t("Cookie 已于 {0} 过期（需重新登录或刷新）", absStr),
        tooltip: t("Cookie 过期时间：{0}", absStr),
      };
    }

    const days = Math.floor(diffMs / 86_400_000);
    const hours = Math.floor((diffMs % 86_400_000) / 3_600_000);
    const mins = Math.max(1, Math.floor((diffMs % 3_600_000) / 60_000));

    const shortText =
      days >= 365
        ? t("Cookie 约 {0} 年", (days / 365).toFixed(1).replace(/\.0$/, ""))
        : days >= 1
          ? t("Cookie 剩 {0} 天", days)
          : hours >= 1
            ? t("Cookie 剩 {0} 小时", hours)
            : t("Cookie 剩 {0} 分钟", mins);

    const fullRem =
      days >= 1 && hours > 0
        ? t("{0} 天 {1} 小时", days, hours)
        : days >= 1
          ? t("{0} 天", days)
          : hours >= 1
            ? t("{0} 小时 {1} 分钟", hours, mins)
            : t("{0} 分钟", mins);

    const tone: CookieExpiryTone =
      diffMs <= 24 * 3_600_000
        ? "critical"
        : diffMs <= 7 * 86_400_000
          ? "warn"
          : "normal";

    return {
      tone,
      shortText,
      detailText: t("Cookie 有效期至 {0}（剩余 {1}）", absStr, fullRem),
      tooltip: t("Cookie 有效期至 {0}", absStr),
    };
  }

  if (acc.cookieSessionOnly) {
    return {
      tone: "session",
      shortText: t("仅本次会话有效"),
      detailText: t("会话级 Cookie（关闭应用后可能需重新登录）"),
      tooltip: t("浏览器会话级 Cookie，未设置固定过期时间"),
    };
  }

  return null;
}

export function renderQuotaDetailPanel(
  detail: QuotaDetail,
  status: QuotaStatus,
  extraDepleted: boolean
): string {
  const shortVal =
    typeof detail.planUsedPercent === "number"
      ? `${detail.planUsedPercent}%`
      : tBackend(splitQuotaValue(detail.planValue).main);
  const clamped =
    typeof detail.planUsedPercent === "number"
      ? Math.max(0, Math.min(100, detail.planUsedPercent))
      : null;
  const barHtml =
    clamped !== null
      ? `<div class="quota-bar-track ${status}"><div class="quota-bar-fill ${status} ${clamped > 0 ? "has-fill" : ""}" style="width:${clamped}%"></div></div>`
      : `<div class="quota-compact-spacer"></div>`;

  const rawReset = tBackend(detail.planSubtext ?? "");
  const shortReset = formatShortResetText(detail.planSubtext ?? null);
  const shortExtra = formatShortExtraText(detail, extraDepleted);
  const fullExtraTitle = [
    detail.extraLabel ? tBackend(detail.extraLabel) : "",
    detail.extraValue ? tBackend(detail.extraValue) : "",
    detail.extraSubtext ? tBackend(detail.extraSubtext) : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const metaHtml =
    shortReset || shortExtra
      ? `
        <div class="quota-compact-meta">
          <span class="quota-sub-text" title="${escapeHtml(rawReset)}">${escapeHtml(shortReset)}</span>
          ${shortExtra ? `<span class="quota-extra-pill ${status}" title="${escapeHtml(fullExtraTitle)}">${escapeHtml(shortExtra)}</span>` : ""}
        </div>
      `
      : "";

  return `
    <div class="quota-compact-main">
      <span class="quota-plan-label ${status}">${escapeHtml(tBackend(detail.planLabel))}</span>
      ${barHtml}
      <span class="quota-val ${status}">${escapeHtml(shortVal)}</span>
    </div>
    ${metaHtml}
  `;
}

