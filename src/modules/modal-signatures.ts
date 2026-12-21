// 弹窗视觉签名计算：用于判断快照变化时是否需要重绘弹窗

import type { ManagerSnapshot } from "../types";

export function groupModalVisualSignature(s: ManagerSnapshot): string {
  return JSON.stringify({
    selectedProviderId: s.selectedProviderId,
    activeGroupId: s.activeGroupId,
    notice: s.notice,
    conflicts: s.conflicts,
    providers: s.providers.map((p) => [p.id, p.enabled, p.shortName]),
    accounts: s.accounts.map((a) => [
      a.providerId,
      a.uuid,
      a.alias,
      a.authState,
      a.avatarUrl,
      a.cookieExpiresAtMs,
      a.cookieSessionOnly,
    ]),
    accountErrors: s.accountErrors,
    externalAgents: (s.externalAgents ?? []).map((e) => [
      e.id,
      e.kind,
      e.name,
      e.model,
      e.command,
    ]),
    groupChats: s.groupChats.map((g) => [
      g.id,
      g.name,
      g.members.length,
      g.messages.length,
      g.messages.slice(-5).map((m) => [m.id, m.status, m.content.length, m.media?.length ?? 0]),
    ]),
  });
}

export function accountModalVisualSignature(s: ManagerSnapshot): string {
  const acct = s.cloudAccount;
  return JSON.stringify({
    officialServerUrl: s.officialServerUrl ?? "",
    cloudAccount: acct
      ? [
          acct.loggedIn,
          acct.username,
          acct.isOfficial,
          acct.serverUrl,
          acct.planExpiresAtMs,
          acct.maxDevices,
        ]
      : null,
  });
}

export function brainModalVisualSignature(s: ManagerSnapshot): string {
  return JSON.stringify({
    accounts: s.accounts.map((a) => [a.providerId, a.uuid, a.alias, a.authState]),
    externalAgents: (s.externalAgents ?? []).map((e) => [
      e.id,
      e.name,
      e.kind,
      e.model,
      e.hostDeviceId ?? "",
    ]),
    mcpServers: (s.settings.mcpServers ?? []).map((m) => [m.id, m.name, m.enabled, m.transport]),
    remoteControlSyncAllowed: Boolean(s.remoteControlSyncAllowed),
  });
}

export function syncModalVisualSignature(s: ManagerSnapshot): string {
  const wd = s.settings.webdav;
  const acct = s.cloudAccount;
  const sh = s.selfHostedSyncStatus;
  return JSON.stringify({
    accountsCount: s.accounts.length,
    cloudAccount: acct
      ? [acct.loggedIn, acct.username, acct.isOfficial, acct.serverUrl, acct.planExpiresAtMs]
      : null,
    webdav: wd
      ? [
          wd.provider,
          wd.url,
          wd.username,
          wd.autoSyncEnabled,
          wd.lastSyncAtMs,
          wd.lastSyncStatus,
        ]
      : null,
    selfHosted: sh
      ? [sh.connected, sh.connecting, sh.latestSeq, sh.lastError]
      : null,
  });
}

export function externalAgentsModalVisualSignature(s: ManagerSnapshot): string {
  return JSON.stringify(
    (s.externalAgents ?? []).map((e) => [e.id, e.kind, e.name, e.baseUrl, e.model, e.command, e.hostDeviceId ?? ""])
  );
}

