// 独立纯视图片段：赞助卡片、桌面 Tab、冲突提示、窗口按钮等无状态渲染函数

import type { AccountRecord, GroupChatMessage, ManagerSnapshot, SponsorItem } from "../types";
import { escapeHtml, t, tBackend, tHtml } from "../i18n";
import { ICON_ME, ICON_WIN_CLOSE, ICON_WIN_MAX, ICON_WIN_MIN } from "./constants";
import { computeAvatarText, formatShortTime } from "./core-utils";
import { logClientDiagnostic } from "./telemetry";

export function renderDesktopNoticeToast(state: ManagerSnapshot): string {
  const rawText = state.notice?.trim();
  if (!rawText) return "";
  const text = tBackend(rawText);
  const isErr = /失败|错误|异常|拒绝|无法|失效|超时|failed|error|denied|invalid|expired|timeout|forbidden/i.test(rawText);
  return `
    <div id="wx-top-toast" class="wx-top-toast ${isErr ? "is-error" : "is-info"}" role="status" aria-live="polite">
      <span class="wx-top-toast-dot" aria-hidden="true"></span>
      <span class="wx-top-toast-text" title="${escapeHtml(text)}">${escapeHtml(text)}</span>
      <button id="dismiss-notice-btn" class="wx-top-toast-close" type="button" title="${tHtml("关闭提示")}" aria-label="${tHtml("关闭提示")}">×</button>
    </div>
  `;
}

export function renderSidebarSponsorCardHtml(
  sp: SponsorItem,
  opts: { compact: boolean; mobile: boolean }
): string {
  const imgSrc = (sp.sidebarImageUrl || "").trim();
  const tone =
    sp.bannerTone === "blue" || sp.bannerTone === "emerald" || sp.bannerTone === "amber"
      ? sp.bannerTone
      : "default";
  const previewHtml =
    sp.visibility === "admin_only"
      ? `<span class="welfare-sponsor-badge tone-preview">${tHtml("仅管理员")}</span>`
      : "";
  const compactCls = opts.compact ? " is-compact" : "";

  if (imgSrc) {
    return `
      <div class="sp-zone-card is-poster${compactCls}" data-sponsor-visit="${escapeHtml(sp.linkUrl)}" data-sponsor-id="${escapeHtml(sp.id)}" data-sponsor-slot="sidebar_card" data-sponsor-coupon="${escapeHtml(sp.couponCode || "")}" role="button" tabindex="0">
        <div class="sp-zone-poster-wrap">
          <img class="sp-zone-poster-img" src="${escapeHtml(imgSrc)}" alt="${escapeHtml(sp.name)}" draggable="false" />
        </div>
        <div class="sp-zone-poster-foot">
          <span class="sp-zone-poster-meta">
            <span class="sp-zone-poster-name">${escapeHtml(sp.name)}${sp.category ? ` · ${escapeHtml(sp.category)}` : ""}</span>
            ${previewHtml}
          </span>
          <span class="sp-zone-cta">${escapeHtml(sp.ctaText || t("前往了解"))} ↗</span>
        </div>
      </div>
    `;
  }

  const initial = Array.from((sp.name || "").trim())[0]?.toUpperCase() || "★";
  const logoHtml = sp.logoUrl
    ? `<img src="${escapeHtml(sp.logoUrl)}" alt="${escapeHtml(sp.name)}" class="sp-zone-logo-img" draggable="false" />`
    : `<span>${escapeHtml(initial)}</span>`;
  const couponHtml =
    sp.couponCode && !opts.compact
      ? `<button class="sp-zone-coupon" data-sponsor-copy="${escapeHtml(sp.couponCode)}" data-sponsor-id="${escapeHtml(sp.id)}" title="${tHtml("点击复制优惠码")}" type="button"><span>${tHtml("码")}</span><code>${escapeHtml(sp.couponCode)}</code></button>`
      : `<span class="sp-zone-foot-hint">${tHtml("第三方赞助服务")}</span>`;

  return `
    <div class="sp-zone-card is-rich tone-${tone}${compactCls}" data-sponsor-visit="${escapeHtml(sp.linkUrl)}" data-sponsor-id="${escapeHtml(sp.id)}" data-sponsor-slot="sidebar_card" data-sponsor-coupon="${escapeHtml(sp.couponCode || "")}" role="button" tabindex="0">
      <div class="sp-zone-top">
        <div class="sp-zone-logo">${logoHtml}</div>
        <div class="sp-zone-title-wrap">
          <div class="sp-zone-name-row">
            <span class="sp-zone-name">${escapeHtml(sp.name)}</span>
            ${sp.category ? `<span class="sp-zone-cat">${escapeHtml(sp.category)}</span>` : ""}
            ${previewHtml}
          </div>
          ${sp.tagline ? `<div class="sp-zone-desc">${escapeHtml(sp.tagline)}</div>` : ""}
        </div>
      </div>
      <div class="sp-zone-foot">
        ${couponHtml}
        <span class="sp-zone-cta">${escapeHtml(sp.ctaText || t("前往了解"))} ↗</span>
      </div>
    </div>
  `;
}

export function renderSponsorCardsHtml(
  items: SponsorItem[],
  compact = false,
  slot: "welfare" | "proxy_pool" = "welfare"
): string {
  if (items.length === 0) {
    return `<div class="thanks-empty">${tHtml("暂无赞助信息")}</div>`;
  }
  return `
    <div class="welfare-sponsor-list ${compact ? "is-compact" : ""}">
      ${items
        .map((sp) => {
          const initial = Array.from((sp.name || "").trim())[0]?.toUpperCase() || "★";
          const logoHtml = sp.logoUrl
            ? `<img src="${escapeHtml(sp.logoUrl)}" alt="${escapeHtml(sp.name)}" class="welfare-sponsor-logo-img" draggable="false" />`
            : `<span>${escapeHtml(initial)}</span>`;
          const badgeTone = sp.badgeTone === "hot" || sp.badgeTone === "new" ? sp.badgeTone : "accent";
          const badgeHtml = sp.badge
            ? `<span class="welfare-sponsor-badge tone-${badgeTone}">${escapeHtml(sp.badge)}</span>`
            : sp.featured && !compact
              ? `<span class="welfare-sponsor-badge tone-hot">${tHtml("置顶赞助")}</span>`
              : "";
          const previewBadgeHtml =
            sp.visibility === "admin_only"
              ? `<span class="welfare-sponsor-badge tone-preview">${tHtml("仅管理员")}</span>`
              : "";
          const perksHtml =
            sp.perks && sp.perks.length > 0
              ? `<div class="welfare-perk-row">${sp.perks.map((p) => `<span class="welfare-perk-tag">${escapeHtml(p)}</span>`).join("")}</div>`
              : "";
          const couponHtml = sp.couponCode
            ? `
              <div class="welfare-coupon-box">
                <span class="welfare-coupon-label">${tHtml("优惠码")}</span>
                <code class="welfare-coupon-code">${escapeHtml(sp.couponCode)}</code>
                ${sp.couponNote ? `<span class="welfare-coupon-note">${escapeHtml(sp.couponNote)}</span>` : ""}
                <button class="mini-link-btn" data-sponsor-copy="${escapeHtml(sp.couponCode)}" data-sponsor-id="${escapeHtml(sp.id)}" type="button">${tHtml("复制")}</button>
              </div>
            `
            : `<span class="modal-hint" style="margin:0">${escapeHtml(sp.couponNote || t("点击按钮前往第三方官网"))}</span>`;
          const cardBannerUrl = (sp.posterUrl || sp.bannerUrl || "").trim();
          if (cardBannerUrl) {
            const posterCouponHtml = sp.couponCode
              ? `<div class="welfare-sponsor-poster-foot">${couponHtml}</div>`
              : "";
            return `
              <div class="welfare-sponsor-card is-poster-only ${sp.featured && !compact ? "is-featured" : ""}">
                <div class="welfare-sponsor-poster-head">
                  <span class="welfare-sponsor-poster-title">${escapeHtml(sp.name)}${sp.category ? ` · ${escapeHtml(sp.category)}` : ""}</span>
                  <div class="welfare-sponsor-poster-tags">
                    ${previewBadgeHtml}
                    <span class="sp-zone-ad-tag">${tHtml("赞助")}</span>
                  </div>
                </div>
                <button class="welfare-sponsor-poster-btn" data-sponsor-visit="${escapeHtml(sp.linkUrl)}" data-sponsor-id="${escapeHtml(sp.id)}" data-sponsor-slot="${slot}" data-sponsor-coupon="${escapeHtml(sp.couponCode || "")}" title="${escapeHtml(sp.name)}${sp.tagline ? ` · ${escapeHtml(sp.tagline)}` : ""}" type="button">
                  <img src="${escapeHtml(cardBannerUrl)}" alt="${escapeHtml(sp.name)}" class="welfare-sponsor-poster-img" draggable="false" />
                </button>
                ${posterCouponHtml}
              </div>
            `;
          }
          return `
            <div class="welfare-sponsor-card ${sp.featured && !compact ? "is-featured" : ""}">
              <div class="welfare-sponsor-top">
                <div class="welfare-sponsor-logo">${logoHtml}</div>
                <div class="welfare-sponsor-info">
                  <div class="welfare-sponsor-name-row">
                    <span class="welfare-sponsor-name">${escapeHtml(sp.name)}</span>
                    ${sp.category ? `<span class="welfare-sponsor-cat">${escapeHtml(sp.category)}</span>` : ""}
                    ${badgeHtml}
                    ${previewBadgeHtml}
                  </div>
                  ${sp.tagline ? `<div class="welfare-sponsor-tagline">${escapeHtml(sp.tagline)}</div>` : ""}
                </div>
              </div>
              ${perksHtml}
              <div class="welfare-sponsor-foot">
                ${couponHtml}
                <button class="btn primary mini-test-btn" data-sponsor-visit="${escapeHtml(sp.linkUrl)}" data-sponsor-id="${escapeHtml(sp.id)}" data-sponsor-slot="${slot}" data-sponsor-coupon="${escapeHtml(sp.couponCode || "")}" type="button">${escapeHtml(sp.ctaText || t("前往了解"))} ↗</button>
              </div>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

export function renderAppLogoSvg(className: string): string {
  return `<svg class="${className}" viewBox="0 0 512 512" aria-label="${tHtml("叠号")}" role="img"><rect x="20" y="20" width="472" height="472" rx="112" fill="#1556E8"/><rect x="127" y="130" width="302" height="210" rx="36" fill="#65DED0"/><rect x="83" y="172" width="302" height="210" rx="36" fill="#F7FAFF"/><circle cx="234" cy="247" r="33" fill="#1556E8"/><path d="M 167 333 C 167 308 190 290 220 290 H 248 C 278 290 301 308 301 333 Q 301 342 292 342 H 176 Q 167 342 167 333 Z" fill="#1556E8"/></svg>`;
}

export function renderDesktopPaneToggleGroup(): string {
  return "";
}

export function renderDesktopPoolsTab(state: ManagerSnapshot, query: string): string {
  const pools = state.proxyPools ?? [];
  const q = query.trim().toLowerCase();
  const filtered = q
    ? pools.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.proxies.some((x) => x.toLowerCase().includes(q)) ||
          (p.subscriptionUrl ?? "").toLowerCase().includes(q) ||
          (p.subscriptionNodes ?? []).some((n) => n.name.toLowerCase().includes(q)) ||
          (p.timezone ?? "").toLowerCase().includes(q)
      )
    : pools;
  const boundCountByPool = new Map<string, AccountRecord[]>();
  for (const acc of state.accounts) {
    if (acc.proxyPoolId) {
      const arr = boundCountByPool.get(acc.proxyPoolId) ?? [];
      arr.push(acc);
      boundCountByPool.set(acc.proxyPoolId, arr);
    }
  }
  const directCustomProxies = state.accounts.filter(
    (a) =>
      !a.proxyPoolId &&
      a.proxyUrl &&
      (!q ||
        a.alias.toLowerCase().includes(q) ||
        a.proxyUrl.toLowerCase().includes(q))
  );

  return `
    <div class="wx-pools-col">
      <div class="wx-pools-head-card">
        <div>
          <div class="wx-pools-title">${tHtml("全局代理池")}</div>
          <div class="wx-pools-sub">${tHtml("共 {0} 个代理池 · 自动健康检查与轮询隔离", pools.length)}</div>
        </div>
        <button id="proxy-pool-btn" class="wx-pill-btn primary" type="button">${tHtml("管理代理池")}</button>
      </div>
      ${
        filtered.length === 0
          ? `<div class="wx-empty-col">
               <div class="wx-empty-text">${q ? t("未找到匹配的代理池") : t("尚未创建代理池")}</div>
               <button class="wx-pill-btn primary" data-desktop-quick-action="proxy-pool-create" type="button">${tHtml("+ 新建代理池")}</button>
             </div>`
          : `<div class="wx-pool-list">
              ${filtered
                .map((pool) => {
                  const bound = boundCountByPool.get(pool.id) ?? [];
                  const subCount = (pool.subscriptionNodes ?? []).filter((n) => n.enabled).length;
                  const totalNodes = pool.proxies.length + subCount;
                  return `
                    <div class="wx-pool-card" data-edit-proxy-pool-id="${escapeHtml(pool.id)}">
                      <div class="wx-pool-card-top">
                        <span class="wx-pool-name">${escapeHtml(pool.name)}</span>
                        <span class="wx-brand-tag">${tHtml("{0} 节点{1}", totalNodes, subCount > 0 ? t(" · 含订阅") : "")}</span>
                      </div>
                      <div class="wx-pool-meta">
                        <span>${tHtml("时区: {0}", escapeHtml(pool.timezone || t("跟随系统")))}</span>
                        <span>${tHtml("已绑 {0} 账号", bound.length)}</span>
                      </div>
                      ${
                        bound.length > 0
                          ? `<div class="wx-pool-accounts">${bound
                              .slice(0, 4)
                              .map((a) => `<span class="wx-pool-acc-chip">${escapeHtml(a.alias)}</span>`)
                              .join("")}${bound.length > 4 ? `<span class="wx-pool-acc-chip">+${bound.length - 4}</span>` : ""}</div>`
                          : ""
                      }
                    </div>
                  `;
                })
                .join("")}
            </div>`
      }
      ${
        directCustomProxies.length > 0
          ? `<div class="wx-pool-standalone">
               <div class="wx-group-title">${tHtml("独立代理账号 ({0})", directCustomProxies.length)}</div>
               ${directCustomProxies
                 .map(
                   (a) => `
                 <div class="wx-contact-row" data-provider-id="${escapeHtml(a.providerId)}" data-switch-uuid="${escapeHtml(a.uuid)}">
                   <div class="wx-contact-avatar"><span>${escapeHtml(computeAvatarText(a))}</span></div>
                   <div class="wx-contact-meta">
                     <div class="wx-contact-name">${escapeHtml(a.alias)}</div>
                     <div class="wx-contact-sub">${escapeHtml(a.proxyUrl || "")}</div>
                   </div>
                 </div>
               `
                 )
                 .join("")}
             </div>`
          : ""
      }
    </div>
  `;
}

export function renderDesktopNotesTab(state: ManagerSnapshot, query: string): string {
  const notes = state.notes ?? [];
  const q = query.trim().toLowerCase();
  const filtered = q
    ? notes.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          (n.tags ?? []).some((tg) => tg.toLowerCase().includes(q)) ||
          (n.sourceLabel ?? "").toLowerCase().includes(q)
      )
    : notes;
  return `
    <div class="wx-pools-col">
      <div class="wx-pools-head-card">
        <div>
          <div class="wx-pools-title">${tHtml("全局笔记本")}</div>
          <div class="wx-pools-sub">${tHtml("共 {0} 篇笔记 · 支持随账号加密云同步", notes.length)}</div>
        </div>
        <button id="notes-new-btn" class="wx-pill-btn primary" type="button">${tHtml("+ 新建笔记")}</button>
      </div>
      <label class="ai-note-toggle-row ${state.settings.aiNoteAccessEnabled ? "is-on" : ""}">
        <span class="ai-note-toggle-text">
          <strong>${tHtml("允许 AI 读写笔记本")}</strong>
          <small>${state.settings.aiNoteAccessEnabled ? tHtml("已开启：单聊与群聊 AI 可读取目录、新建/追加或申请改写笔记") : tHtml("已关闭：AI 不会感知或修改你的笔记")}</small>
        </span>
        <input type="checkbox" class="setting-checkbox" data-ai-note-access-toggle="1" ${state.settings.aiNoteAccessEnabled ? "checked" : ""} />
      </label>
      ${
        filtered.length === 0
          ? `<div class="wx-empty-col">
               <div class="wx-empty-text">${q ? t("未找到匹配的笔记") : t("暂无笔记，可从 AI 回复一键收藏或点击新建")}</div>
               ${!q ? `<button class="wx-pill-btn primary" data-desktop-quick-action="new-note" type="button">${tHtml("+ 新建第一篇笔记")}</button>` : ""}
             </div>`
          : `<div class="wx-note-list">
              ${filtered
                .map((n) => {
                  const preview = n.content.replace(/\s+/g, " ").trim().slice(0, 90);
                  const tagsHtml = (n.tags ?? [])
                    .slice(0, 3)
                    .map((tg) => `<span class="wx-note-tag">#${escapeHtml(tg)}</span>`)
                    .join("");
                  return `
                    <div class="wx-note-card ${n.pinned ? "is-pinned" : ""}" data-open-note-id="${escapeHtml(n.id)}">
                      <div class="wx-note-card-top">
                        <span class="wx-note-title">${n.pinned ? `<span class="wx-note-pin" title="${tHtml("已置顶")}">★</span>` : ""}${escapeHtml(n.title)}</span>
                        <span class="wx-note-time">${escapeHtml(formatShortTime(n.updatedAtMs))}</span>
                      </div>
                      ${preview ? `<div class="wx-note-preview">${escapeHtml(preview)}</div>` : ""}
                      ${tagsHtml || n.sourceLabel ? `<div class="wx-note-meta">${tagsHtml}${n.sourceLabel ? `<span class="wx-note-src">${escapeHtml(n.sourceLabel)}</span>` : ""}</div>` : ""}
                    </div>
                  `;
                })
                .join("")}
            </div>`
      }
    </div>
  `;
}

export function renderWindowsCaptionControls(platform: ManagerSnapshot["platform"]): string {
  if (platform !== "windows") return "";
  return `
    <div class="wx-win-controls">
      <button id="win-minimize-btn" class="wx-win-btn" title="${tHtml("最小化")}" aria-label="${tHtml("最小化")}" type="button">${ICON_WIN_MIN}</button>
      <button id="win-maximize-btn" class="wx-win-btn" title="${tHtml("最大化 / 还原")}" aria-label="${tHtml("最大化")}" type="button">${ICON_WIN_MAX}</button>
      <button id="win-close-btn" class="wx-win-btn close" title="${tHtml("关闭")}" aria-label="${tHtml("关闭")}" type="button">${ICON_WIN_CLOSE}</button>
    </div>
  `;
}

export function renderUserAvatarHtml(): string {
  return `<div class="chat-user-avatar" aria-hidden="true">${ICON_ME}</div>`;
}

export function renderConflictsHtml(state: ManagerSnapshot): string {
  return state.conflicts
    .map(
      (c) => `
      <div class="conflict-box">
        <div>${tHtml("检测到 UUID 归属冲突（{0}…），请选择保留归属服务：", escapeHtml(c.uuid.slice(0, 8)))}</div>
        <div class="conflict-actions">
          ${c.providers
            .map(
              (pid) =>
                `<button class="mini-btn" data-resolve-uuid="${escapeHtml(c.uuid)}" data-resolve-provider="${escapeHtml(pid)}" type="button">${tHtml("归属 {0}", escapeHtml(pid.toUpperCase()))}</button>`
            )
            .join("")}
        </div>
      </div>
    `
    )
    .join("");
}

export function extractDiehaoWorkflowSpecs(text: string): Array<{
  name: string;
  nodes: Array<{ kind: string; title?: string; prompt?: string; [k: string]: unknown }>;
  edges?: Array<{ from: string; to: string; [k: string]: unknown }>;
  rawJson: string;
}> {
  if (!text || !text.includes("diehao-workflow")) return [];
  const results: Array<{
    name: string;
    nodes: Array<{ kind: string; title?: string; prompt?: string; [k: string]: unknown }>;
    edges?: Array<{ from: string; to: string; [k: string]: unknown }>;
    rawJson: string;
  }> = [];
  const re = /```\s*diehao-workflow\b[^\n]*\r?\n([\s\S]*?)```/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const raw = (m[1] ?? "").trim();
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw) as {
        name?: unknown;
        nodes?: unknown;
        edges?: unknown;
      };
      if (Array.isArray(parsed.nodes) && parsed.nodes.length > 0) {
        results.push({
          name: typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim() : "AI 生成工作流",
          nodes: parsed.nodes as Array<{ kind: string; title?: string; prompt?: string }>,
          edges: Array.isArray(parsed.edges) ? (parsed.edges as Array<{ from: string; to: string }>) : undefined,
          rawJson: raw,
        });
      }
    } catch {
      // ignore invalid JSON while streaming
    }
  }
  return results;
}

export function renderAiNoteActionsHtml(
  state: ManagerSnapshot,
  scope: "direct" | "group",
  targetId: string,
  msg: GroupChatMessage
): string {
  const actions = msg.noteActions ?? [];
  if (actions.length === 0) return "";
  const noteIds = new Set((state.notes ?? []).map((n) => n.id));
  const kindLabel = (k: string): string => {
    switch (k) {
      case "create":
        return t("新建笔记");
      case "append":
        return t("追加笔记");
      case "replace":
        return t("改写笔记");
      case "delete":
        return t("删除笔记");
      case "read":
        return t("读取笔记");
      default:
        return k;
    }
  };
  const statusLabel = (s: string): { text: string; cls: string } => {
    switch (s) {
      case "executed":
        return { text: t("已执行"), cls: "is-executed" };
      case "pending_approval":
        return { text: t("待确认"), cls: "is-pending" };
      case "rejected":
        return { text: t("已忽略"), cls: "is-rejected" };
      case "undone":
        return { text: t("已撤销"), cls: "is-undone" };
      default:
        return { text: t("失败"), cls: "is-error" };
    }
  };

  return `<div class="ai-note-actions-list">
    ${actions
      .map((act) => {
        const st = statusLabel(act.status);
        const canOpen = Boolean(act.noteId && noteIds.has(act.noteId) && !(act.kind === "delete" && act.status === "executed"));
        const canApprove = act.status === "pending_approval";
        const canUndo = act.status === "executed" && act.kind !== "read";
        const detail = act.error
          ? tBackend(act.error)
          : act.summary
            ? tBackend(act.summary)
            : "";
        return `
          <div class="ai-note-action-card ${st.cls}">
            <div class="ai-note-action-head">
              <span class="ai-note-kind-badge">${escapeHtml(kindLabel(act.kind))}</span>
              <span class="ai-note-action-title">${escapeHtml(act.title || t("未命名笔记"))}</span>
              <span class="ai-note-status-badge ${st.cls}">${escapeHtml(st.text)}</span>
            </div>
            ${detail ? `<div class="ai-note-action-sub">${escapeHtml(detail)}</div>` : ""}
            ${
              canApprove && act.kind === "replace" && act.content
                ? `<div class="ai-note-action-preview">${escapeHtml(act.content.slice(0, 200))}${act.content.length > 200 ? "…" : ""}</div>`
                : ""
            }
            ${
              canOpen || canApprove || canUndo
                ? `<div class="ai-note-action-ops">
                    ${canApprove ? `<button class="mini-btn primary-text" data-ai-note-approve="${escapeHtml(act.id)}" data-ai-note-scope="${escapeHtml(scope)}" data-ai-note-target="${escapeHtml(targetId)}" data-ai-note-msg="${escapeHtml(msg.id)}" type="button">${tHtml("确认执行")}</button><button class="mini-btn" data-ai-note-reject="${escapeHtml(act.id)}" data-ai-note-scope="${escapeHtml(scope)}" data-ai-note-target="${escapeHtml(targetId)}" data-ai-note-msg="${escapeHtml(msg.id)}" type="button">${tHtml("忽略")}</button>` : ""}
                    ${canOpen ? `<button class="mini-btn" data-ai-note-open="${escapeHtml(act.noteId!)}" type="button">${canApprove ? tHtml("查看原笔记") : tHtml("打开笔记")}</button>` : ""}
                    ${canUndo ? `<button class="mini-btn warn-text" data-ai-note-undo="${escapeHtml(act.id)}" data-ai-note-scope="${escapeHtml(scope)}" data-ai-note-target="${escapeHtml(targetId)}" data-ai-note-msg="${escapeHtml(msg.id)}" type="button">${tHtml("撤销")}</button>` : ""}
                  </div>`
                : ""
            }
          </div>
        `;
      })
      .join("")}
  </div>`;
}

export function getRecentMessagesForOwner(state: ManagerSnapshot, owner: string): GroupChatMessage[] {
  if (owner.startsWith("group:")) {
    const gid = owner.slice("group:".length);
    return state.groupChats.find((g) => g.id === gid)?.messages ?? [];
  }
  if (owner.startsWith("direct:")) {
    const rest = owner.slice("direct:".length);
    const firstColon = rest.indexOf(":");
    const secondColon = firstColon >= 0 ? rest.indexOf(":", firstColon + 1) : -1;
    if (firstColon > 0 && secondColon > firstColon) {
      const pid = rest.slice(0, firstColon);
      const uuid = rest.slice(firstColon + 1, secondColon);
      const topicId = rest.slice(secondColon + 1);
      const chat = (state.cueDirectChats ?? []).find(
        (c) => (c.providerId ?? "cue") === pid && c.accountUuid === uuid
      );
      if (!chat) return [];
      if ((chat.activeTopicId ?? "") === topicId) return chat.messages;
      return chat.archivedTopics?.find((t) => t.id === topicId)?.messages ?? [];
    }
  }
  return [];
}

export function renderFatalBootstrapError(error: unknown): void {
  (window as unknown as { __maamAppMounted?: boolean }).__maamAppMounted = true;
  const root = document.getElementById("app");
  const errText = String(error);
  logClientDiagnostic("ERROR", "bootstrap", errText);
  if (!root) return;
  root.innerHTML = `
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;">
      <div style="max-width:520px;width:100%;background:var(--wx-panel-bg,#fff);border:1px solid var(--wx-border,rgba(0,0,0,0.12));border-radius:14px;padding:22px 24px;box-shadow:0 12px 32px rgba(0,0,0,0.08);">
        <div style="font-size:16px;font-weight:700;margin-bottom:8px;">${tHtml("本地账号数据加载失败")}</div>
        <div style="font-size:12.5px;color:var(--wx-text-sub,#666);line-height:1.55;margin-bottom:12px;">
          ${tHtml("为防止数据被覆盖，应用已停止写入并保留原有 accounts.db / accounts.json.bak 文件。请确认没有其他进程占用或检查磁盘权限后重试。")}
        </div>
        <pre style="margin:0 0 14px;padding:10px 12px;border-radius:8px;background:rgba(220,38,38,0.08);color:#b91c1c;font-size:12px;white-space:pre-wrap;word-break:break-word;">${escapeHtml(errText)}</pre>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button id="boot-copy-err-btn" class="btn" type="button">${tHtml("复制错误信息")}</button>
          <button id="boot-retry-btn" class="btn primary" type="button">${tHtml("重试加载")}</button>
        </div>
      </div>
    </div>
  `;
  document.getElementById("boot-retry-btn")?.addEventListener("click", () => {
    window.location.reload();
  });
  document.getElementById("boot-copy-err-btn")?.addEventListener("click", () => {
    void navigator.clipboard?.writeText(errText);
  });
}

