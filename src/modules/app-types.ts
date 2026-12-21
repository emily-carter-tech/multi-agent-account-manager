// 前端内部类型定义（第一阶段模块化从 main.ts 拆出）
// 仅包含类型，运行时会被完全擦除。

import type { AccountKey, AccountRecord, BrowserBridgeStatus, CloudSyncConfigQrResult, CloudSyncProvider, CommunityQrInfo, ComputerUseApprovalMode, DesktopPermissionStatus, DesktopQueueStatus, DiagnosticPreview, DiagnosticSubmitResult, ExportSyncBundleResponse, ExternalAgentKind, GatewayRoutingStrategy, GroupAutomationConfig, GroupChatRecord, GroupMemberRole, GroupRelayTemplateStep, GroupSharedSkill, ImChannelConfig, ImChannelRuntimeStatus, ImWechatQrStartResult, LanSyncShareInfo, LocalGatewayPoolTestResult, LocalGatewayStatus, LocalMcpStatus, McpToolTestResult, McpTransportKind, ProviderId, ProxyTestResult, SelfHostedDeviceInfo, SiteAdaptersSnapshot, SpecialThanksInfo, SubscriptionNode, SyncImportSummary } from "../types";

export type BatchCookieItemDraft = {
  alias: string;
  rawCookies: string;
};

export type BatchImportAccountsUiResult = {
  total: number;
  succeeded: number;
  failed: number;
  results: Array<{
    index: number;
    alias: string;
    ok: boolean;
    uuid?: string;
    error?: string;
  }>;
};

export type AccountDraft = {
  draft: string;
  proxyDraft: string;
  proxyViaRelayDraft?: boolean;
  proxyPoolIdDraft: string;
  proxyPoolNodeIdDraft: string;
  timezoneDraft: string;
  cookieDraft?: string;
  cookieImporting?: boolean;
  batchMode?: boolean;
  batchTextDraft?: string;
  batchFiles?: BatchCookieItemDraft[];
  batchResult?: BatchImportAccountsUiResult | null;
  error?: string;
  saving?: boolean;
  proxyTesting?: boolean;
  proxyRotating?: boolean;
  proxyTestResult?: ProxyTestResult | null;
  confirmClear?: boolean;
  lightweightChat?: boolean;
};

export type ProxyPoolNodeTestResult = {
  nodeId?: string;
  proxy: string;
  ok: boolean;
  latencyMs: number;
  message: string;
};

export type ProxyPoolSubLatency = {
  ok: boolean;
  latencyMs: number;
  message: string;
};

export type AccountProxyHealthResult = {
  providerId: ProviderId;
  uuid: string;
  configured: boolean;
  ok: boolean;
  latencyMs: number | null;
  message: string;
  routeLabel?: string;
};

export type SettingsTab = "general" | "appearance" | "automation" | "broadcast" | "notifications" | "integrations" | "network";

export type ModalMode =
  | { kind: "none" }
  | ({ kind: "add"; providerId: ProviderId } & AccountDraft)
  | ({ kind: "rename"; account: AccountRecord } & AccountDraft)
  | { kind: "remove"; account: AccountRecord }
  | {
      kind: "proxy-pool";
      poolId: string | null;
      createOnly?: boolean;
      nameDraft: string;
      proxiesDraft: string;
      timezoneDraft: string;
      bypassTunDraft: boolean;
      dynamicRotatingDraft: boolean;
      selectedAccounts: AccountKey[];
      sourceTab: "sub" | "manual";
      subUrlDraft: string;
      subFilterDraft: string;
      subNodes: SubscriptionNode[];
      subFetching?: boolean;
      subError?: string;
      subTestMap?: Record<string, ProxyPoolSubLatency>;
      testTargetProviderId?: string;
      testing?: boolean;
      testResults?: ProxyPoolNodeTestResult[];
      saving?: boolean;
      error?: string;
      relayEnabledDraft: boolean;
      relayPoolIdDraft: string;
      relayNodeIdDraft: string;
      relayManualUrlDraft: string;
      relayBypassTunDraft: boolean;
      relayEnableIpv6Draft: boolean;
      relaySaving?: boolean;
      relayError?: string;
      relaySavedMsg?: string;
      ipSponsorsOpen?: boolean;
    }
  | {
      kind: "group";
      group?: GroupChatRecord;
      nameDraft: string;
      selectedMembers: AccountKey[];
      error?: string;
      saving?: boolean;
    }
  | {
      kind: "group-knowledge";
      group: GroupChatRecord;
      tab: "context" | "skills" | "roles" | "templates" | "automation" | "adapters";
      contextDraft: string;
      skillsDraft: GroupSharedSkill[];
      rolesDraft: GroupMemberRole[];
      skillNameDraft: string;
      skillDescDraft: string;
      skillContentDraft: string;
      editingSkillId: string | null;
      editingTemplateId: string | null;
      tplNameDraft: string;
      tplDescDraft: string;
      tplStepsDraft: GroupRelayTemplateStep[];
      autoDraft: GroupAutomationConfig;
      adaptersSnap?: SiteAdaptersSnapshot | null;
      adaptersJsonDraft: string;
      adaptersLoaded?: boolean;
      error?: string;
      saving?: boolean;
    }
  | {
      kind: "brain";
      tab: "model" | "computer" | "mcp" | "gateway";
      nameDraft: string;
      baseUrlDraft: string;
      apiKeyDraft: string;
      modelDraft: string;
      providerPresetDraft: string;
      supportsVisionDraft: boolean;
      fetchedModels: string[];
      fetchingModels?: boolean;
      cuEnabledDraft: boolean;
      cuApprovalModeDraft: ComputerUseApprovalMode;
      cuMaxStepsDraft: number;
      cuBlocklistDraft: string;
      cuAllowRemoteControlDraft: boolean;
      cuSerializeShellFileDraft: boolean;
      cuQueueStatus?: DesktopQueueStatus | null;
      localBrainIdDraft: string;
      localBrainKeysDraft: string[];
      cuPerms?: DesktopPermissionStatus | null;
      localMcpEnabledDraft: boolean;
      localMcpPortDraft: number;
      localMcpStatus?: LocalMcpStatus | null;
      mcpNameDraft: string;
      mcpTransportDraft: McpTransportKind;
      mcpCommandDraft: string;
      mcpArgsDraft: string;
      mcpUrlDraft: string;
      mcpTokenDraft: string;
      mcpTestingId?: string | null;
      mcpTestResults: Record<string, McpToolTestResult>;
      gwEnabledDraft: boolean;
      gwPortDraft: number;
      gwAllowLanDraft: boolean;
      gwShowKey?: boolean;
      gwStatus?: LocalGatewayStatus | null;
      gwEditingPoolId?: string | null;
      gwPoolNameDraft: string;
      gwPoolAliasDraft: string;
      gwPoolStrategyDraft: GatewayRoutingStrategy;
      gwPoolKeysDraft: string[];
      gwPoolTestingId?: string | null;
      gwPoolTestResults: Record<string, LocalGatewayPoolTestResult>;
      error?: string;
      saving?: boolean;
    }
  | {
      kind: "external-agents";
      editingId: string | null;
      formKind: ExternalAgentKind;
      nameDraft: string;
      baseUrlDraft: string;
      apiKeyDraft: string;
      modelDraft: string;
      commandDraft: string;
      argsDraft: string;
      workdirDraft: string;
      providerPresetDraft: string;
      supportsVisionDraft: boolean;
      enableComputerUseDraft: boolean;
      fetchedModels: string[];
      fetchingModels?: boolean;
      error?: string;
      saving?: boolean;
    }
  | {
      kind: "chat-filter-config";
      orderDraft: string[];
      hiddenDraft: string[];
    }
  | { kind: "delete-group"; group: GroupChatRecord }
  | { kind: "notes-mobile"; query: string }
  | {
      kind: "note-editor";
      noteId: string | null;
      titleDraft: string;
      contentDraft: string;
      tagsDraft: string;
      pinnedDraft: boolean;
      sourceLabelDraft: string | null;
      previewMode: boolean;
      error?: string;
      saving?: boolean;
    }
  | {
      kind: "note-picker";
      target: "direct" | "group";
      query: string;
    }
  | {
      kind: "settings";
      tab: SettingsTab;
      minimizeToTray: boolean;
      preventSleep: boolean;
      telemetryEnabled: boolean;
      diagSummary: string;
      diagPreview?: DiagnosticPreview | null;
      diagBusy?: boolean;
      diagResult?: DiagnosticSubmitResult | null;
      diagError?: string | null;
      globalShortcut: string;
      autoApprove: boolean;
      isolateSameProxyKeepAlive: boolean;
      maxWarmDesktopViews: number;
      idleReclaimMins: number;
      silentSyncIntervalMins: number;
      enableProtocolTransport: boolean;
      uiZoomPercent: number;
      downloadDirectory: string;
      pickingDownloadDirectory?: boolean;
      replyNotificationEnabled: boolean;
      replySoundEnabled: boolean;
      replySoundPreset: string;
      replySoundVolume: number;
      replySoundCustomName: string | null;
      replySoundCustomDataUrl: string | null;
      clearReplySoundCustom: boolean;
      notifyOnlyWhenBackground: boolean;
      bridgeEnabled: boolean;
      bridgePort: number;
      bridgeMaxSteps: number;
      bridgeRequireApproval: boolean;
      bridgeStatus?: BrowserBridgeStatus | null;
      bridgeSaving?: boolean;
      bridgeMessage?: string | null;
      imStatuses?: ImChannelRuntimeStatus[];
      imEditing?: ImChannelConfig | null;
      imSaving?: boolean;
      imMessage?: string | null;
      imWechatQr?: ImWechatQrStartResult | null;
      imWechatQrStatus?: string | null;
      imWechatQrPolling?: boolean;
      translationEngine: string;
      translationTargetLang: string;
      translationSecondaryLang: string;
      translationMuseUuids: string[];
      broadcastChannel: string;
      broadcastPrompt: string;
      broadcastSending?: boolean;
      broadcastProgress?: { total: number; done: number; succeeded: number; failed: number; errors: string[] } | null;
      error?: string;
      saving?: boolean;
    }
  | {
      kind: "sync";
      tab: "lan" | "webdav" | "file";
      includeProxy: boolean;
      includeFullConfig: boolean;
      selectedAccountKeys: string[];
      accountPickerExpanded: boolean;
      relayEnabled: boolean;
      relayUrlDraft: string;
      lanSharePassDraft: string;
      lanShareInfo?: LanSyncShareInfo | null;
      lanShareBusy?: boolean;
      lanPullAddrDraft: string;
      lanPullPassDraft: string;
      lanPullBusy?: boolean;
      lanScanBusy?: boolean;
      cloudMode: "official" | "self_hosted" | "webdav";
      cloudProvider: CloudSyncProvider;
      cloudDraftsByProvider?: Partial<
        Record<
          "official" | CloudSyncProvider,
          {
            url: string;
            username: string;
            password: string;
            filename: string;
            authHeaderName: string;
            authToken: string;
            gistId: string;
            slotId: string;
          }
        >
      >;
      webdavUrlDraft: string;
      webdavUserDraft: string;
      webdavPassDraft: string;
      webdavFilenameDraft: string;
      cloudAuthHeaderDraft: string;
      cloudAuthTokenDraft: string;
      cloudGistIdDraft: string;
      cloudSlotIdDraft: string;
      webdavSyncPassDraft: string;
      webdavAutoEnabled: boolean;
      webdavAutoPullStartup: boolean;
      cloudAutoPushOnAuth: boolean;
      cloudAutoPullOnResume: boolean;
      webdavAutoIntervalMins: number;
      webdavAutoIncludeProxy: boolean;
      webdavAutoIncludeFullConfig: boolean;
      selfHostedAuthMode: "login" | "register";
      selfHostedPassDraft: string;
      selfHostedInviteDraft: string;
      selfHostedRealtimeEnabled: boolean;
      selfHostedAuthBusy?: boolean;
      selfHostedPullEventsBusy?: boolean;
      selfHostedDevicesBusy?: boolean;
      selfHostedDevicesOpen?: boolean;
      selfHostedDevices?: SelfHostedDeviceInfo[] | null;
      selfHostedRevokingId?: string | null;
      selfHostedLogoutBusy?: boolean;
      webdavTestBusy?: boolean;
      webdavPushBusy?: boolean;
      webdavPullBusy?: boolean;
      webdavAutoSaving?: boolean;
      cloudConfigQr?: CloudSyncConfigQrResult | null;
      cloudConfigQrBusy?: boolean;
      cloudConfigImportDraft: string;
      cloudConfigImportBusy?: boolean;
      webdavHint?: string;
      fileExportPassDraft: string;
      fileExportResult?: ExportSyncBundleResponse | null;
      fileExportBusy?: boolean;
      fileImportJsonDraft: string;
      fileImportFileName?: string;
      fileImportPassDraft: string;
      fileImportBusy?: boolean;
      importSummary?: SyncImportSummary | null;
      copyHint?: string;
      error?: string;
    }
  | { kind: "update" }
  | { kind: "community"; loading: boolean; data: CommunityQrInfo | null; error?: string }
  | { kind: "thanks"; loading: boolean; data: SpecialThanksInfo | null; error?: string }
  | {
      kind: "sponsors";
      category: string;
      loading: boolean;
      error?: string;
    }
  | {
      kind: "welfare";
      tab: "lottery" | "wins";
      loading: boolean;
      joining?: boolean;
      refreshingPro?: boolean;
      claimingWinId?: string;
      revealedWinIds?: string[];
      emailDraft: string;
      emailCodeDraft: string;
      emailSending?: boolean;
      emailBinding?: boolean;
      emailHint?: string;
      message?: string;
      error?: string;
    }
  | { kind: "sponsor" }
  | { kind: "cue-auth"; providerId?: ProviderId; uuid: string }
  | {
      kind: "custom-provider";
      nameDraft: string;
      shortNameDraft: string;
      entryUrlDraft: string;
      allowedHostsDraft: string;
      saving?: boolean;
      error?: string;
    }
  | {
      kind: "prompt-templates";
      editingId: string | null;
      shortcutDraft: string;
      titleDraft: string;
      contentDraft: string;
      saving?: boolean;
      error?: string;
    }
  | {
      kind: "dashboard";
      providerFilter: string;
      statusFilter: "all" | "alerts" | "available";
      refreshingAll?: boolean;
    }
  | {
      kind: "media-preview";
      mediaKind: "image" | "video" | "audio" | "document" | "file";
      url: string;
      localPath?: string | null;
      mimeType?: string | null;
      name: string;
      textPreview?: string | null;
      sizeBytes?: number | null;
      loading?: boolean;
      loadedText?: string | null;
      loadedBlobUrl?: string | null;
      pdfPages?: string[] | null;
      pdfPageCount?: number | null;
      error?: string | null;
    }
  | {
      kind: "command-palette";
      query: string;
    }
  | {
      kind: "account";
      authTab: "login" | "register";
      username: string;
      password: string;
      confirmPassword: string;
      inviteCode: string;
      serverUrl: string;
      showAdvancedServer: boolean;
      proCode: string;
      busy: boolean;
      proBusy: boolean;
      devicesBusy: boolean;
      revokingDeviceId: string | null;
      devices: SelfHostedDeviceInfo[] | null;
      maxDevices: number;
      error?: string;
      hint?: string;
    };

export type DirectDraftAttachment = {
  name: string;
  mimeType: string;
  size: number;
  isBinary: boolean;
  textContent?: string;
  dataBase64?: string;
  previewDataUrl?: string;
  localPath?: string;
  extractedText?: string;
};

export type XiaodouQrState = {
  uuid: string;
  token: string;
  qrDataUrl: string;
  status: "loading" | "new" | "scanned" | "confirmed" | "expired" | "refused" | "error";
  message?: string;
};

export type ProviderLogoSpec = { src: string; fullBleed: boolean; monoDark?: boolean };

export interface GlobalSearchHit {
  kind: "group" | "direct";
  groupId?: string;
  providerId?: string;
  accountUuid?: string;
  topicId?: string | null;
  msgId: string;
  title: string;
  badge: string;
  snippet: string;
  createdAtMs: number;
}

export type MobileTab = "messages" | "contacts" | "me";

export type DesktopSidebarLayout = {
  railVisible: boolean;
  listVisible: boolean;
  railWidth: number;
  listWidth: number;
};

export type ChatFilterPrefs = {
  order: string[];
  hidden: string[];
};

export type DesktopTab = "chats" | "contacts" | "pools" | "notes" | (string & {});

export type DesktopSplitViewMode = "both" | "left" | "right";

export type DesktopSocialSwitchMode = "split" | "rail";

export type DesktopChatSortMode = "manual" | "recent";

export type ChatScrollState = {
  scrollTop: number;
  atBottom: boolean;
};

export type AccountPresenceState = "online" | "low" | "limited" | "offline" | "unknown";

export type SidebarQuotaTone = "normal" | "extra" | "low" | "limited";

export interface SidebarQuotaSummary {
  tone: SidebarQuotaTone;
  barPct: number | null;
  wideText: string;
  narrowText: string;
  resetText: string;
  title: string;
}

export type ChatFilterPill = {
  id: string;
  label: string;
  count: number;
  hasUnread: boolean;
  hasAlert: boolean;
};

export type QuotaStatus = "normal" | "extra" | "low" | "critical";

export type CookieExpiryTone = "normal" | "warn" | "critical" | "expired" | "session";

export interface CookieExpiryDisplay {
  tone: CookieExpiryTone;
  shortText: string;
  detailText: string;
  tooltip: string;
}

export type DirectShellConfig = {
  providerId: ProviderId;
  uuid: string;
  displayName: string;
  avatarHtml: string;
  badgeHtml: string;
  subHtml: string;
  presenceDotHtml?: string;
  modeSegHtml?: string;
  quotaPillHtml?: string;
  limitBannerHtml?: string;
  cueAgentBarHtml?: string;
  extraHeaderActionsHtml: string;
  drawerHtml?: string;
  emptyTitle: string;
  emptyDesc: string;
  isModal: boolean;
  canSwitchWebView: boolean;
  logoutBtnHtml?: string;
};

