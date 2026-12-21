// 轻量遥测与客户端诊断上报（Tauri invoke 封装）

import { invoke } from "@tauri-apps/api/core";

export function trackFeature(feature: string): void {
  const clean = feature.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "_").slice(0, 64);
  if (!clean) return;
  void invoke("record_telemetry_feature", { feature: clean }).catch(() => {});
}

export function logClientDiagnostic(level: "INFO" | "WARN" | "ERROR", category: string, message: string): void {
  const trimmed = String(message ?? "").trim().slice(0, 500);
  if (!trimmed) return;
  void invoke("record_client_diagnostic_log", {
    level,
    category,
    message: trimmed,
  }).catch(() => {});
}

