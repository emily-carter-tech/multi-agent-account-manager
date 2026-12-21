// IM 消息通道设置卡片的渲染与草稿构造

import type { AccountKey, ImChannelConfig, ImChannelKind, ImChannelRuntimeStatus, ManagerSnapshot } from "../types";
import type { ModalMode } from "./app-types";
import { escapeHtml, t, tHtml } from "../i18n";
import { localizeAccountAlias, localizeProviderShortName } from "./core-utils";

export function createDraftImChannel(kind: ImChannelKind, state: ManagerSnapshot): ImChannelConfig {
  const firstGroup = state.groupChats[0];
  const firstAcc = state.accounts.find((a) => a.authState === "authenticated") ?? state.accounts[0];
  const firstExt = state.externalAgents[0];
  const fallbackAcc: AccountKey | null = firstAcc
    ? { providerId: firstAcc.providerId, uuid: firstAcc.uuid }
    : firstExt
    ? { providerId: firstExt.kind === "openai_api" ? "api" : "cli", uuid: firstExt.id }
    : null;
  return {
    id: "",
    name: kind === "wechat_ilink" ? t("微信 iLink 助手") : t("QQ 机器人"),
    kind,
    enabled: false,
    targetKind: firstGroup ? "group" : "direct",
    targetGroupId: firstGroup?.id ?? null,
    targetAccount: fallbackAcc,
    replyMode: "summary",
    allowAllSenders: false,
    allowedSenders: [],
    wechatBaseUrl: "https://ilinkai.weixin.qq.com",
    wechatBotToken: "",
    wechatBotId: "",
    wechatUserId: "",
    wechatUpdatesBuf: "",
    qqAppId: "",
    qqClientSecret: "",
    qqSandbox: false,
  };
}

export function renderImChannelsSettingsCard(
  m: Extract<ModalMode, { kind: "settings" }>,
  state: ManagerSnapshot
): string {
  const channels = state.settings.imChannels ?? [];
  const statusMap = new Map<string, ImChannelRuntimeStatus>();
  for (const st of m.imStatuses ?? []) {
    statusMap.set(st.id, st);
  }
  const saving = Boolean(m.saving) || Boolean(m.imSaving);

  const directOptions: { val: string; label: string }[] = [];
  for (const acc of state.accounts) {
    const prov = state.providers.find((p) => p.id === acc.providerId);
    const pname = prov ? localizeProviderShortName(prov) : acc.providerId;
    directOptions.push({
      val: `${acc.providerId}::${acc.uuid}`,
      label: `${pname} · ${localizeAccountAlias(acc.alias)}`,
    });
  }
  for (const ext of state.externalAgents) {
    const pid = ext.kind === "openai_api" ? "api" : "cli";
    directOptions.push({
      val: `${pid}::${ext.id}`,
      label: `${ext.kind === "openai_api" ? "API" : "CLI"} · ${ext.name}`,
    });
  }

  const listHtml = channels.length
    ? `<div class="im-channel-list">
        ${channels
          .map((ch) => {
            const st = statusMap.get(ch.id);
            const pillCls = st?.connected ? "ok" : st?.lastError ? "err" : "";
            const pillTxt = st?.stateLabel || (ch.enabled ? t("正在运行") : t("已停用"));
            const kindLbl = ch.kind === "wechat_ilink" ? t("微信 iLink") : t("QQ 机器人");
            let targetDesc = t("绑定：未选择目标");
            if (ch.targetKind === "group" && ch.targetGroupId) {
              const g = state.groupChats.find((x) => x.id === ch.targetGroupId);
              targetDesc = g ? t("绑定：群聊「{0}」", g.name) : t("绑定：未选择目标");
            } else if (ch.targetKind === "direct" && ch.targetAccount) {
              const k = `${ch.targetAccount.providerId}::${ch.targetAccount.uuid}`;
              const matched = directOptions.find((d) => d.val === k);
              targetDesc = t("绑定：单聊「{0}」", matched ? matched.label : k);
            }
            const lastSender = st?.lastSenderId ?? "";
            const canQuickAllow =
              Boolean(lastSender) &&
              !ch.allowAllSenders &&
              !ch.allowedSenders.includes(lastSender);
            return `
              <div class="im-channel-item">
                <div class="im-channel-item-head">
                  <div class="im-channel-item-meta">
                    <strong>${escapeHtml(ch.name)}</strong>
                    <span class="shortcut-status-pill">${escapeHtml(kindLbl)}</span>
                    <span class="shortcut-status-pill ${pillCls}" title="${escapeHtml(st?.lastError ?? "")}">${escapeHtml(pillTxt)}</span>
                  </div>
                  <div class="bridge-actions-row">
                    <button class="btn mini-test-btn" data-im-toggle-id="${escapeHtml(ch.id)}" type="button" ${saving ? "disabled" : ""}>${ch.enabled ? t("停用") : t("启用")}</button>
                    <button class="btn mini-test-btn" data-im-edit-id="${escapeHtml(ch.id)}" type="button" ${saving ? "disabled" : ""}>${tHtml("编辑")}</button>
                    <button class="btn mini-test-btn danger" data-im-del-id="${escapeHtml(ch.id)}" type="button" ${saving ? "disabled" : ""}>${tHtml("删除")}</button>
                  </div>
                </div>
                <div class="im-channel-item-meta">
                  <span>${escapeHtml(targetDesc)}</span>
                  <span>·</span>
                  <span>${tHtml("已处理 {0} 条", st?.handledCount ?? 0)}</span>
                  ${
                    lastSender
                      ? `<span>·</span><span>${tHtml("最近访客：{0}", escapeHtml(lastSender))}</span>`
                      : ""
                  }
                  ${
                    canQuickAllow
                      ? `<button class="btn mini-test-btn" data-im-allow-id="${escapeHtml(ch.id)}" data-im-allow-sender="${escapeHtml(lastSender)}" type="button" ${saving ? "disabled" : ""}>${tHtml("加入白名单")}</button>`
                      : ""
                  }
                </div>
                ${st?.lastError ? `<div class="modal-hint error-hint">${escapeHtml(st.lastError)}</div>` : ""}
              </div>
            `;
          })
          .join("")}
      </div>`
    : `<div class="modal-hint">${tHtml("暂未配置外部消息通道。接入后可在微信或 QQ 里直接给叠号群聊或单聊账号发指令并接收回复。")}</div>`;

  const ed = m.imEditing;
  const editorHtml = ed
    ? (() => {
        const isWx = ed.kind === "wechat_ilink";
        const edTitle = ed.id
          ? t("编辑通道：{0}", ed.name)
          : t("新建通道：{0}", isWx ? t("微信 iLink") : t("QQ 机器人"));
        const targetSelectHtml =
          ed.targetKind === "group"
            ? `<select id="modal-im-target-select" class="modal-input" ${saving ? "disabled" : ""}>
                ${
                  state.groupChats.length
                    ? state.groupChats
                        .map(
                          (g) =>
                            `<option value="${escapeHtml(g.id)}" ${ed.targetGroupId === g.id ? "selected" : ""}>${escapeHtml(g.name)}</option>`
                        )
                        .join("")
                    : `<option value="">${tHtml("未发现可用群聊")}</option>`
                }
              </select>`
            : `<select id="modal-im-target-select" class="modal-input" ${saving ? "disabled" : ""}>
                ${
                  directOptions.length
                    ? directOptions
                        .map((d) => {
                          const cur = ed.targetAccount
                            ? `${ed.targetAccount.providerId}::${ed.targetAccount.uuid}`
                            : "";
                          return `<option value="${escapeHtml(d.val)}" ${cur === d.val ? "selected" : ""}>${escapeHtml(d.label)}</option>`;
                        })
                        .join("")
                    : `<option value="">${tHtml("未发现可用账号")}</option>`
                }
              </select>`;

        const wxHtml = `
          <div class="bridge-actions-row">
            <button id="modal-im-wx-qr-btn" class="btn mini-test-btn" type="button" ${saving || m.imWechatQrPolling ? "disabled" : ""}>${
              m.imWechatQrPolling
                ? t("正在获取二维码...")
                : ed.wechatBotToken
                ? t("重新扫码")
                : t("微信扫码绑定")
            }</button>
            <span class="shortcut-status-pill ${ed.wechatBotToken ? "ok" : ""}">${
              ed.wechatBotToken ? tHtml("微信已登录") : tHtml("尚未扫码绑定")
            }</span>
            ${ed.wechatUserId ? `<span class="modal-hint">${escapeHtml(ed.wechatUserId)}</span>` : ""}
          </div>
          ${
            m.imWechatQr
              ? `<div class="im-qr-box">
                  <img src="${escapeHtml(m.imWechatQr.qrSvgDataUrl)}" alt="WeChat QR" />
                  <div>
                    <div class="modal-hint">${escapeHtml(m.imWechatQrStatus || t("请使用微信扫描上方二维码"))}</div>
                  </div>
                </div>`
              : m.imWechatQrStatus
              ? `<div class="modal-hint ok-hint">${escapeHtml(m.imWechatQrStatus)}</div>`
              : ""
          }
          <div>
            <label class="bridge-sub-label" for="modal-im-wx-url-input">${tHtml("iLink 服务地址（默认官方）")}</label>
            <input id="modal-im-wx-url-input" class="modal-input" type="text" value="${escapeHtml(ed.wechatBaseUrl)}" ${saving ? "disabled" : ""} />
          </div>
        `;

        const qqHtml = `
          <div class="bridge-grid">
            <div>
              <label class="bridge-sub-label" for="modal-im-qq-appid-input">${tHtml("AppID")}</label>
              <input id="modal-im-qq-appid-input" class="modal-input" type="text" value="${escapeHtml(ed.qqAppId)}" ${saving ? "disabled" : ""} />
            </div>
            <div>
              <label class="bridge-sub-label" for="modal-im-qq-secret-input">${tHtml("AppSecret")}</label>
              <input id="modal-im-qq-secret-input" class="modal-input" type="password" value="${escapeHtml(ed.qqClientSecret)}" ${saving ? "disabled" : ""} />
            </div>
          </div>
          <label class="setting-row" for="modal-im-qq-sandbox-checkbox">
            <span class="setting-label">${tHtml("使用 QQ 沙箱环境")}</span>
            <input id="modal-im-qq-sandbox-checkbox" class="setting-checkbox" type="checkbox" ${ed.qqSandbox ? "checked" : ""} ${saving ? "disabled" : ""} />
          </label>
        `;

        return `
          <div class="im-channel-editor">
            <div class="setting-field-head">
              <strong>${escapeHtml(edTitle)}</strong>
              <button id="modal-im-cancel-edit-btn" class="btn mini-test-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("收起")}</button>
            </div>
            <div class="bridge-grid">
              <div>
                <label class="bridge-sub-label" for="modal-im-name-input">${tHtml("通道名称")}</label>
                <input id="modal-im-name-input" class="modal-input" type="text" value="${escapeHtml(ed.name)}" ${saving ? "disabled" : ""} />
              </div>
              <div>
                <label class="bridge-sub-label" for="modal-im-reply-mode-select">${tHtml("回复回推模式")}</label>
                <select id="modal-im-reply-mode-select" class="modal-input" ${saving ? "disabled" : ""}>
                  <option value="summary" ${ed.replyMode === "summary" ? "selected" : ""}>${tHtml("智能汇总（推荐）")}</option>
                  <option value="all" ${ed.replyMode === "all" ? "selected" : ""}>${tHtml("全部成员回复")}</option>
                </select>
              </div>
            </div>
            <div class="bridge-grid">
              <div>
                <label class="bridge-sub-label" for="modal-im-target-kind-select">${tHtml("转发目标类型")}</label>
                <select id="modal-im-target-kind-select" class="modal-input" ${saving ? "disabled" : ""}>
                  <option value="group" ${ed.targetKind === "group" ? "selected" : ""}>${tHtml("群聊")}</option>
                  <option value="direct" ${ed.targetKind === "direct" ? "selected" : ""}>${tHtml("单聊账号")}</option>
                </select>
              </div>
              <div>
                <label class="bridge-sub-label" for="modal-im-target-select">${ed.targetKind === "group" ? tHtml("目标群聊") : tHtml("目标账号")}</label>
                ${targetSelectHtml}
              </div>
            </div>
            <label class="setting-row" for="modal-im-enabled-checkbox">
              <span class="setting-label">${tHtml("启用该外部消息通道")}</span>
              <input id="modal-im-enabled-checkbox" class="setting-checkbox" type="checkbox" ${ed.enabled ? "checked" : ""} ${saving ? "disabled" : ""} />
            </label>
            ${isWx ? wxHtml : qqHtml}
            <label class="setting-row" for="modal-im-allow-all-checkbox">
              <span class="setting-label">${tHtml("放行所有发送者（关闭则仅限白名单，建议仅测试开启）")}</span>
              <input id="modal-im-allow-all-checkbox" class="setting-checkbox" type="checkbox" ${ed.allowAllSenders ? "checked" : ""} ${saving ? "disabled" : ""} />
            </label>
            <div>
              <label class="bridge-sub-label" for="modal-im-whitelist-input">${tHtml("发送者白名单（每行一个或逗号分隔 openid / wxid）")}</label>
              <textarea id="modal-im-whitelist-input" class="modal-input" rows="2" ${saving ? "disabled" : ""}>${escapeHtml(ed.allowedSenders.join("\n"))}</textarea>
            </div>
            <div class="bridge-actions-row">
              <button id="modal-im-save-btn" class="btn mini-test-btn primary" type="button" ${saving ? "disabled" : ""}>${m.imSaving ? t("保存中...") : t("保存通道")}</button>
            </div>
          </div>
        `;
      })()
    : "";

  return `
    <div class="setting-field bridge-settings-card">
      <div class="setting-field-head">
        <span class="modal-desc">${tHtml("外部消息通道（微信 iLink / QQ 机器人）")}</span>
        <div class="bridge-actions-row">
          <button id="modal-im-add-wx-btn" class="btn mini-test-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("+ 添加微信 iLink")}</button>
          <button id="modal-im-add-qq-btn" class="btn mini-test-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("+ 添加 QQ 机器人")}</button>
        </div>
      </div>
      ${listHtml}
      ${editorHtml}
      ${m.imMessage ? `<div class="modal-hint ok-hint">${escapeHtml(m.imMessage)}</div>` : ""}
    </div>
  `;
}

