// 群聊成员/外部 Agent/本地 Brain 的目标解析与展示辅助（纯函数）

import type { AccountKey, AccountRecord, ExternalAgentRecord, GroupChatMessage, GroupChatRecord, ManagerSnapshot, ProviderId } from "../types";
import { escapeHtml, t, tHtml } from "../i18n";
import { BRAIN_PROTOCOL_PROVIDERS, BUILTIN_BRAIN_AGENT_ID, MOBILE_BRAIN_AGENT_ID } from "./constants";
import { baseMemberKey, findAccountPageError, isCustomProviderId, isExternalProviderId, isLocalhostApiUrl, isMobilePlatform, localizeAccountAlias, localizeProviderShortName, memberProviderTag, parseCueRoleUuid, sameAccountKey } from "./core-utils";

export function collectAllChatEntryIds(state: ManagerSnapshot | null | undefined): string[] {
  if (!state) return [];
  const ids: string[] = [];
  for (const g of state.groupChats) ids.push(`group:${g.id}`);
  for (const acc of state.accounts) ids.push(`acc:${acc.providerId}:${acc.uuid}`);
  for (const ext of getDirectListExternalAgents(state)) ids.push(`ext:${ext.id}`);
  return ids;
}

export function isRemoteHostedAgent(state: ManagerSnapshot, ext: ExternalAgentRecord): boolean {
  const hostId = ext.hostDeviceId?.trim();
  if (!hostId) return false;
  const localId = state.localDeviceId?.trim();
  if (localId) return hostId !== localId;
  return isMobilePlatform(state.platform);
}

export function getRemoteHostStatus(
  state: ManagerSnapshot,
  ext: ExternalAgentRecord
):
  | { isRemote: false }
  | { isRemote: true; allowed: boolean; hostName: string; online: boolean; remoteControlEnabled: boolean } {
  if (!isRemoteHostedAgent(state, ext)) return { isRemote: false };
  const allowed = Boolean(state.remoteControlSyncAllowed);
  const host = allowed ? (state.remoteHosts ?? []).find((h) => h.deviceId === ext.hostDeviceId) : undefined;
  const online = Boolean(allowed && host && Date.now() - host.lastSeenMs <= 120_000);
  const remoteControlEnabled = Boolean(allowed && host?.remoteControlEnabled);
  const hostName = ext.hostDeviceName || host?.deviceName || t("远程电脑");
  return { isRemote: true, allowed, hostName, online, remoteControlEnabled };
}

export function getBrainProviderShortLabel(providerId: ProviderId, state?: ManagerSnapshot): string {
  if (providerId === "muse") return "Muse";
  if (providerId === "hark") return "Hark";
  if (providerId === "cue") return "Cue";
  if (providerId === "xiaodou") return t("小豆");
  if (providerId === "dot") return "Dot";
  if (providerId === "gemini") return "Gemini";
  const prov = state?.providers.find((p) => p.id === providerId);
  return prov ? localizeProviderShortName(prov) : providerId;
}

export function makeBrainKeyForAccount(providerId: ProviderId, uuid: string): string {
  return `${providerId}:${uuid}`;
}

export function makeBrainKeyForExternalAgent(ext: ExternalAgentRecord): string {
  return `${ext.kind === "local_cli" ? "cli" : "api"}:${ext.id}`;
}

export function getBrainEligibleProtocolAccounts(
  state: ManagerSnapshot,
  selectedKeys: string[] = []
): AccountRecord[] {
  const pickedSet = new Set(selectedKeys);
  const eligible = state.accounts.filter((a) => {
    const key = makeBrainKeyForAccount(a.providerId, a.uuid);
    if (pickedSet.has(key)) return true;
    return a.authState !== "logged_out";
  });
  return eligible.sort((a, b) => {
    const aAuth = a.authState === "authenticated" ? 0 : 1;
    const bAuth = b.authState === "authenticated" ? 0 : 1;
    if (aAuth !== bAuth) return aAuth - bAuth;
    const aProto = BRAIN_PROTOCOL_PROVIDERS.has(a.providerId) ? 0 : 1;
    const bProto = BRAIN_PROTOCOL_PROVIDERS.has(b.providerId) ? 0 : 1;
    if (aProto !== bProto) return aProto - bProto;
    return a.alias.localeCompare(b.alias);
  });
}

export function resolveLocalBrainTarget(
  state: ManagerSnapshot,
  rawKey: string
):
  | {
      kind: "account";
      key: string;
      providerId: ProviderId;
      uuid: string;
      tag: string;
      label: string;
    }
  | {
      kind: "external";
      key: string;
      providerId: "api" | "cli";
      uuid: string;
      tag: string;
      label: string;
    }
  | null {
  const idx = rawKey.indexOf(":");
  if (idx <= 0) return null;
  const prefix = rawKey.slice(0, idx).trim();
  const id = rawKey.slice(idx + 1).trim();
  if (!id) return null;
  if (prefix === "api" || prefix === "cli") {
    const ext = (state.externalAgents ?? []).find((e) => e.id === id);
    if (!ext) return null;
    if (isMobilePlatform(state.platform) && ext.kind === "local_cli") return null;
    const providerId = ext.kind === "local_cli" ? "cli" : "api";
    return {
      kind: "external",
      key: makeBrainKeyForExternalAgent(ext),
      providerId,
      uuid: ext.id,
      tag: providerId === "cli" ? "CLI" : "API",
      label: ext.name,
    };
  }
  const acc = state.accounts.find(
    (a) => a.providerId === prefix && a.uuid === id
  );
  if (!acc) return null;
  return {
    kind: "account",
    key: makeBrainKeyForAccount(acc.providerId, acc.uuid),
    providerId: acc.providerId,
    uuid: acc.uuid,
    tag: getBrainProviderShortLabel(acc.providerId, state),
    label: localizeAccountAlias(acc.alias),
  };
}

export function getConfiguredLocalBrainKeys(state: ManagerSnapshot): string[] {
  const raw = state.settings.computerUse?.localBrainAgentKeys ?? [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const k of raw) {
    const resolved = resolveLocalBrainTarget(state, k);
    if (resolved && !seen.has(resolved.key)) {
      seen.add(resolved.key);
      out.push(resolved.key);
    }
  }
  return out;
}

export function getLocalBrainCandidates(state: ManagerSnapshot): ExternalAgentRecord[] {
  const isMobile = isMobilePlatform(state.platform);
  return (state.externalAgents ?? []).filter((ext) => {
    if (ext.kind !== "openai_api") return false;
    if (isRemoteHostedAgent(state, ext)) return false;
    if (isMobile && isLocalhostApiUrl(ext.baseUrl)) {
      return false;
    }
    return true;
  });
}

export function getConfiguredLocalBrainAgent(state: ManagerSnapshot): ExternalAgentRecord | undefined {
  const candidates = getLocalBrainCandidates(state);
  const pickedId = state.settings.computerUse?.localBrainAgentId;
  if (pickedId) {
    const matched = candidates.find((a) => a.id === pickedId);
    if (matched) return matched;
  }
  const preferredId = isMobilePlatform(state.platform)
    ? MOBILE_BRAIN_AGENT_ID
    : BUILTIN_BRAIN_AGENT_ID;
  return candidates.find((a) => a.id === preferredId);
}

export function getConfiguredLocalBrainSummary(state: ManagerSnapshot): string {
  const keys = getConfiguredLocalBrainKeys(state);
  const targets = keys
    .map((k) => resolveLocalBrainTarget(state, k))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  const lb = getConfiguredLocalBrainAgent(state);
  if (targets.length === 1 && !lb) {
    return `${targets[0].tag} · ${targets[0].label}`;
  }
  if (targets.length > 0) {
    const total = targets.length + (lb && !keys.includes(makeBrainKeyForExternalAgent(lb)) ? 1 : 0);
    if (total === 1) return `${targets[0].tag} · ${targets[0].label}`;
    return t("已选 {0} 个 Agent（{1} 等）", total, targets[0].label);
  }
  if (lb) {
    return `${lb.name} · ${lb.model || t("已配置")}`;
  }
  return "";
}

export function getLocalBrainChannelId(state: ManagerSnapshot): string {
  return isMobilePlatform(state.platform) ? MOBILE_BRAIN_AGENT_ID : BUILTIN_BRAIN_AGENT_ID;
}

export function getLocalBrainPrimaryTarget(state: ManagerSnapshot) {
  const keys = getConfiguredLocalBrainKeys(state);
  return keys
    .map((k) => resolveLocalBrainTarget(state, k))
    .find((x): x is NonNullable<typeof x> => Boolean(x)) ?? null;
}

export function buildVirtualLocalBrainAgent(state: ManagerSnapshot): ExternalAgentRecord | null {
  const channelId = getLocalBrainChannelId(state);
  if ((state.externalAgents ?? []).some((e) => e.id === channelId)) {
    return null;
  }
  const keys = getConfiguredLocalBrainKeys(state);
  if (keys.length === 0) return null;
  const targets = keys
    .map((k) => resolveLocalBrainTarget(state, k))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  if (targets.length === 0) return null;
  const isMobile = isMobilePlatform(state.platform);
  const first = targets[0];
  const modelText =
    first.kind === "account" && first.providerId === "muse"
      ? t("Muse 旁聊 · {0}", first.label)
      : targets.length > 1
        ? t("已选 {0} 个 Agent（{1} 等）", targets.length, first.label)
        : `${first.tag} · ${first.label}`;
  return {
    id: channelId,
    kind: "openai_api",
    name: isMobile ? t("本机内置大脑") : t("内置大脑"),
    baseUrl: "",
    apiKey: "",
    model: modelText,
    command: "",
    args: [],
    workdir: null,
    createdAtMs: 0,
    providerPreset: "brain-channel",
    supportsVision: true,
    enableComputerUse: !isMobile && Boolean(state.settings.computerUse?.enabled),
    hostDeviceId: state.localDeviceId || null,
    hostDeviceName: null,
  };
}

export function getDirectListExternalAgents(state: ManagerSnapshot): ExternalAgentRecord[] {
  const list = [...(state.externalAgents ?? [])];
  const virtualBrain = buildVirtualLocalBrainAgent(state);
  if (virtualBrain) {
    list.unshift(virtualBrain);
  }
  return list;
}

export function findDirectExternalAgentById(
  state: ManagerSnapshot,
  id: string | undefined | null
): ExternalAgentRecord | undefined {
  if (!id) return undefined;
  const exact = (state.externalAgents ?? []).find((e) => e.id === id);
  if (exact) return exact;
  const virtualBrain = buildVirtualLocalBrainAgent(state);
  return virtualBrain && virtualBrain.id === id ? virtualBrain : undefined;
}

export function renderExternalAgentLocationBadges(
  state: ManagerSnapshot,
  ext: ExternalAgentRecord
): string {
  const remote = getRemoteHostStatus(state, ext);
  if (remote.isRemote) {
    const cls = remote.online
      ? remote.remoteControlEnabled
        ? "ok"
        : "warn"
      : "offline";
    const statusText = remote.online
      ? remote.remoteControlEnabled
        ? t("远程在线")
        : t("未开远程权限")
      : t("离线");
    return `<span class="ext-host-tag">💻 ${escapeHtml(remote.hostName)}</span><span class="ext-remote-pill ${cls}">${escapeHtml(statusText)}</span>`;
  }
  const isMobile = isMobilePlatform(state.platform);
  const localChannelId = getLocalBrainChannelId(state);
  const localBrain = getConfiguredLocalBrainAgent(state);
  const brainKeys = getConfiguredLocalBrainKeys(state);
  const primaryTarget = getLocalBrainPrimaryTarget(state);
  if (ext.id === localChannelId) {
    const modePill =
      primaryTarget?.kind === "account" && primaryTarget.providerId === "muse"
        ? `<span class="ext-remote-pill ok">${tHtml("Muse 旁聊")}</span>`
        : primaryTarget?.kind === "account"
          ? `<span class="ext-remote-pill ok">${tHtml("协议直连")}</span>`
          : "";
    return `<span class="ext-local-pill">${tHtml("本机大脑")}</span>${modePill}`;
  }
  if (isMobile && ext.id === BUILTIN_BRAIN_AGENT_ID) {
    return `<span class="ext-host-tag">💻 ${tHtml("电脑端大脑")}</span>`;
  }
  if (!isMobile && ext.id === MOBILE_BRAIN_AGENT_ID) {
    return `<span class="ext-host-tag">📱 ${tHtml("手机端大脑")}</span>`;
  }
  if (localBrain?.id === ext.id || brainKeys.includes(makeBrainKeyForExternalAgent(ext))) {
    return `<span class="ext-local-pill">${tHtml("本机大脑")}</span>`;
  }
  if (ext.hostDeviceId && state.localDeviceId && ext.hostDeviceId === state.localDeviceId) {
    return `<span class="ext-local-pill">${tHtml("本机")}</span>`;
  }
  return "";
}

export function findAccountRecord(state: ManagerSnapshot, key: AccountKey | null): AccountRecord | undefined {
  if (!key || isExternalProviderId(key.providerId)) return undefined;
  const bk = baseMemberKey(key);
  return state.accounts.find((a) => a.providerId === bk.providerId && a.uuid === bk.uuid);
}

export function findExternalAgent(state: ManagerSnapshot, key: AccountKey | null): ExternalAgentRecord | undefined {
  if (!key || !isExternalProviderId(key.providerId)) return undefined;
  return (state.externalAgents ?? []).find((e) => e.id === key.uuid);
}

export function resolveMemberMeta(
  state: ManagerSnapshot,
  key: AccountKey
): {
  key: AccountKey;
  isExternal: boolean;
  acc?: AccountRecord;
  ext?: ExternalAgentRecord;
  alias: string;
  providerShort: string;
  loggedOut: boolean;
  pageError: string | null;
  warm: boolean;
} {
  if (isExternalProviderId(key.providerId)) {
    const ext = findExternalAgent(state, key);
    return {
      key,
      isExternal: true,
      ext,
      alias: ext?.name ?? key.uuid.slice(0, 6),
      providerShort: key.providerId === "api" ? "API" : "CLI",
      loggedOut: !ext,
      pageError: null,
      warm: Boolean(ext),
    };
  }
  const acc = findAccountRecord(state, key);
  const pInfo = state.providers.find((p) => p.id === key.providerId);
  const loggedOut = !acc || (!isCustomProviderId(key.providerId) && acc.authState === "logged_out");
  const { roleUid } = key.providerId === "cue" ? parseCueRoleUuid(key.uuid) : { roleUid: null };
  const cueRole = roleUid ? (acc?.cueAgents ?? []).find((p) => p.agentUid === roleUid) : undefined;
  const baseAlias = acc?.alias ?? key.uuid.slice(0, 6);
  const displayAlias = cueRole?.name ? `${cueRole.name}·${baseAlias}` : baseAlias;
  return {
    key,
    isExternal: false,
    acc,
    alias: displayAlias,
    providerShort: pInfo?.shortName ?? key.providerId.toUpperCase(),
    loggedOut,
    pageError: loggedOut ? null : findAccountPageError(state, key),
    warm: state.warmAccounts.some((w) => sameAccountKey(w, baseMemberKey(key))),
  };
}

export function resolveMemberCategory(
  state: ManagerSnapshot,
  key: AccountKey
): { id: string; label: string } {
  if (key.providerId === "api") {
    return { id: "api", label: "OpenAI API" };
  }
  if (key.providerId === "cli") {
    return { id: "cli", label: t("本地 CLI") };
  }
  const pInfo = state.providers.find((p) => p.id === key.providerId);
  return {
    id: pInfo?.id ?? key.providerId,
    label: pInfo?.shortName ?? key.providerId.toUpperCase(),
  };
}

export function groupByMemberCategory<T extends { key: AccountKey }>(
  state: ManagerSnapshot,
  items: T[]
): Array<{ id: string; label: string; items: T[] }> {
  const buckets = new Map<string, { id: string; label: string; items: T[] }>();
  for (const item of items) {
    const cat = resolveMemberCategory(state, item.key);
    let bucket = buckets.get(cat.id);
    if (!bucket) {
      bucket = { ...cat, items: [] };
      buckets.set(cat.id, bucket);
    }
    bucket.items.push(item);
  }
  const orderedIds: string[] = [
    ...state.providers.map((p) => p.id),
    "api",
    "cli",
  ];
  const result: Array<{ id: string; label: string; items: T[] }> = [];
  for (const id of orderedIds) {
    const b = buckets.get(id);
    if (b && b.items.length > 0) {
      result.push(b);
      buckets.delete(id);
    }
  }
  for (const b of buckets.values()) {
    if (b.items.length > 0) {
      result.push(b);
    }
  }
  return result;
}

export function resolveGroupMessageSenderName(state: ManagerSnapshot, msg: GroupChatMessage): string {
  if (msg.sender && isExternalProviderId(msg.sender.providerId)) {
    return findExternalAgent(state, msg.sender)?.name || msg.senderName;
  }
  if (msg.sender) {
    const meta = resolveMemberMeta(state, msg.sender);
    if (meta.acc) return meta.alias;
  }
  return msg.senderName;
}

export function getLatestRoundCompletedReplies(
  state: ManagerSnapshot,
  group: GroupChatRecord
): { userText: string; replies: Array<{ speaker: string; text: string }> } | null {
  let lastUserIdx = -1;
  for (let i = group.messages.length - 1; i >= 0; i -= 1) {
    if (group.messages[i].role === "user") {
      lastUserIdx = i;
      break;
    }
  }
  if (lastUserIdx < 0) return null;
  const replies = group.messages
    .slice(lastUserIdx + 1)
    .filter((m) => m.role === "assistant" && m.status === "done" && m.content.trim().length > 0)
    .map((m) => ({
      speaker: resolveGroupMessageSenderName(state, m),
      text: m.content.trim(),
    }));
  if (replies.length === 0) return null;
  return { userText: group.messages[lastUserIdx].content.trim(), replies };
}

export function computeGroupMemberAliasesForRender(
  state: ManagerSnapshot,
  activeGroup: GroupChatRecord
): string[] {
  const memberEntries = activeGroup.members.map((m) => {
    const meta = resolveMemberMeta(state, m);
    return {
      key: m,
      providerShort: meta.providerShort,
      alias: meta.alias,
    };
  });
  return Array.from(
    new Set(
      memberEntries.flatMap((m) => {
        const tag = memberProviderTag(m.key.providerId);
        const shortId = m.key.uuid.slice(0, 6);
        const variants = [
          `${m.alias}(${tag})`,
          `${tag}:${m.alias}`,
          m.alias,
        ];
        if (m.providerShort && m.providerShort !== tag) {
          variants.unshift(`${m.alias}(${m.providerShort})`);
        }
        if (shortId) {
          variants.unshift(`${m.alias}(${tag}#${shortId})`, `${m.alias}#${shortId}`);
        }
        return variants;
      })
    )
  );
}

export function resolveEffectiveActiveGroup(state: ManagerSnapshot): GroupChatRecord | undefined {
  return (
    (state.activeGroupId
      ? state.groupChats.find((g) => g.id === state.activeGroupId)
      : undefined) ?? state.groupChats[0]
  );
}

