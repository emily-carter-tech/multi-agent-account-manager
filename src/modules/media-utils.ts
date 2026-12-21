// 媒体与附件相关的纯函数工具：文件类型判断、剪贴板/拖拽读取、Base64 与图片转码

import type { DirectDraftAttachment } from "./app-types";
import { escapeHtml, t, tHtml } from "../i18n";

export function base64ToUint8Array(dataBase64: string): Uint8Array {
  const binStr = atob(dataBase64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i += 1) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return bytes;
}

export function computeMediaImgDisplaySize(
  naturalWidth: number,
  naturalHeight: number
): { width: number; height: number } {
  if (!naturalWidth || !naturalHeight || naturalWidth <= 0 || naturalHeight <= 0) {
    return { width: 260, height: 180 };
  }
  const scale = Math.min(260 / naturalWidth, 220 / naturalHeight, 1);
  return {
    width: Math.max(1, Math.round(naturalWidth * scale)),
    height: Math.max(1, Math.round(naturalHeight * scale)),
  };
}

export function formatFileBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function mediaFileExtBadge(item: { name?: string | null; url: string; mimeType?: string | null; kind: string }): string {
  const raw = (item.name || item.url.split("?")[0] || "").trim();
  const dot = raw.lastIndexOf(".");
  if (dot >= 0 && dot < raw.length - 1 && raw.length - dot <= 10) {
    return raw.slice(dot + 1).toUpperCase();
  }
  const mime = (item.mimeType || "").toLowerCase();
  if (mime.includes("pdf")) return "PDF";
  if (mime.includes("json")) return "JSON";
  if (mime.includes("markdown")) return "MD";
  if (mime.includes("csv")) return "CSV";
  if (mime.startsWith("text/")) return "TXT";
  return item.kind === "document" ? "DOC" : "FILE";
}

export function isMediaPreviewableDoc(item: {
  textPreview?: string | null;
  mimeType?: string | null;
  name?: string | null;
  url: string;
}): boolean {
  if (item.textPreview) return true;
  const mime = (item.mimeType || "").toLowerCase();
  if (
    mime.startsWith("text/") ||
    mime.includes("pdf") ||
    mime.includes("json") ||
    mime.includes("xml") ||
    mime.includes("yaml") ||
    mime.includes("csv")
  ) {
    return true;
  }
  const probe = `${item.name || ""} ${item.url.split(/[?#]/)[0] || ""}`.toLowerCase();
  return /\.(txt|md|markdown|pdf|csv|tsv|json|xml|ya?ml|log|html?|py|rs|tsx?|jsx?|css|sql|sh|toml|ini|conf)$/.test(
    probe
  );
}

export function inferImageMimeFromName(name: string): string | null {
  const dot = name.lastIndexOf(".");
  if (dot < 0) return null;
  const ext = name.slice(dot + 1).trim().toLowerCase();
  const map: Record<string, string> = {
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp",
    bmp: "image/bmp",
    svg: "image/svg+xml",
    avif: "image/avif",
    ico: "image/x-icon",
    heic: "image/heic",
    heif: "image/heif",
  };
  return map[ext] ?? null;
}

export function isHeicMimeOrName(name: string, mime: string): boolean {
  const m = mime.trim().toLowerCase();
  if (m === "image/heic" || m === "image/heif" || m === "image/heic-sequence" || m === "image/heif-sequence") {
    return true;
  }
  const lower = name.trim().toLowerCase();
  return lower.endsWith(".heic") || lower.endsWith(".heif");
}

export function replaceExtWithJpg(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? `${name.slice(0, dot)}.jpg` : `${name || "image"}.jpg`;
}

export function canPreviewImageMime(mime: string, platform: string): boolean {
  const m = mime.trim().toLowerCase();
  if (m === "image/heic" || m === "image/heif") {
    return platform === "macos" || platform === "ios";
  }
  return m.startsWith("image/");
}

export function convertBlobToJpegInBrowser(file: Blob): Promise<{ dataUrl: string; base64: string; size: number } | null> {
  return new Promise((resolve) => {
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          URL.revokeObjectURL(objUrl);
          resolve(null);
          return;
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(objUrl);
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
        URL.revokeObjectURL(objUrl);
        if (!dataUrl.startsWith("data:image/jpeg;base64,")) {
          resolve(null);
          return;
        }
        const base64 = dataUrl.slice("data:image/jpeg;base64,".length);
        resolve({
          dataUrl,
          base64,
          size: Math.floor((base64.length * 3) / 4),
        });
      } catch {
        URL.revokeObjectURL(objUrl);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      resolve(null);
    };
    img.src = objUrl;
  });
}

export function hasTransferFiles(dt: DataTransfer | null): boolean {
  if (!dt) return false;
  if (dt.files && dt.files.length > 0) return true;
  if (dt.items && Array.from(dt.items).some((it) => it.kind === "file")) return true;
  if (dt.types && Array.from(dt.types).includes("Files")) return true;
  return false;
}

export function extractClipboardFiles(cd: DataTransfer | null): File[] {
  if (!cd) return [];
  const raw: File[] = [];
  if (cd.items?.length) {
    for (const item of Array.from(cd.items)) {
      if (item.kind === "file") {
        const f = item.getAsFile();
        if (f && (f.size > 0 || f.name.trim().length > 0)) {
          raw.push(f);
        }
      }
    }
  }
  if (raw.length === 0 && cd.files?.length) {
    for (const f of Array.from(cd.files)) {
      if (f && (f.size > 0 || f.name.trim().length > 0)) {
        raw.push(f);
      }
    }
  }
  return raw.map((f, idx) => {
    const trimmedName = (f.name || "").trim();
    const hasExt = trimmedName.includes(".") && !trimmedName.endsWith(".");
    const rawSub = (f.type.split("/")[1] || "png").split(";")[0].trim().toLowerCase();
    const ext = rawSub === "jpeg" ? "jpg" : rawSub || "png";
    if (trimmedName && hasExt) return f;
    const finalName = trimmedName ? `${trimmedName}.${ext}` : `screenshot-${Date.now()}-${idx}.${ext}`;
    return new File([f], finalName, {
      type: f.type || inferImageMimeFromName(finalName) || "image/png",
    });
  });
}

export function bindComposerDropZone(stageEl: HTMLElement | null, onFiles: (files: File[]) => void): void {
  if (!stageEl) return;
  let dragDepth = 0;
  stageEl.addEventListener("dragenter", (ev) => {
    if (!hasTransferFiles(ev.dataTransfer)) return;
    ev.preventDefault();
    dragDepth += 1;
    stageEl.classList.add("chat-drop-active");
  });
  stageEl.addEventListener("dragover", (ev) => {
    if (!hasTransferFiles(ev.dataTransfer)) return;
    ev.preventDefault();
    if (ev.dataTransfer) ev.dataTransfer.dropEffect = "copy";
    stageEl.classList.add("chat-drop-active");
  });
  stageEl.addEventListener("dragleave", (ev) => {
    if (!stageEl.classList.contains("chat-drop-active")) return;
    if (ev.relatedTarget && stageEl.contains(ev.relatedTarget as Node)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) {
      stageEl.classList.remove("chat-drop-active");
    }
  });
  stageEl.addEventListener("drop", (ev) => {
    dragDepth = 0;
    stageEl.classList.remove("chat-drop-active");
    if (!hasTransferFiles(ev.dataTransfer)) return;
    ev.preventDefault();
    ev.stopPropagation();
    const dropped = extractClipboardFiles(ev.dataTransfer);
    if (dropped.length > 0) {
      onFiles(dropped);
    }
  });
}

export function readFileAsBase64(file: File): Promise<{ dataUrl: string; base64: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      const comma = dataUrl.indexOf(",");
      resolve({
        dataUrl,
        base64: comma >= 0 ? dataUrl.slice(comma + 1) : "",
      });
    };
    reader.onerror = () => reject(reader.error ?? new Error("read_failed"));
    reader.readAsDataURL(file);
  });
}

export function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function autoResizeComposerTextarea(el: HTMLTextAreaElement | null): void {
  if (!el) return;
  el.style.height = "auto";
  const next = Math.min(Math.max(el.scrollHeight, 36), 132);
  el.style.height = `${next}px`;
}

export function renderComposerAttachTray(files: DirectDraftAttachment[], removeAttr: string): string {
  if (!files || files.length === 0) return "";
  const cards = files
    .map((f, idx) => {
      if (f.previewDataUrl) {
        return `
          <div class="composer-attach-img-card">
            <img
              class="composer-attach-img-thumb"
              src="${escapeHtml(f.previewDataUrl)}"
              alt="${escapeHtml(f.name)}"
              title="${escapeHtml(f.name)}"
              data-media-preview-btn="1"
              data-media-kind="image"
              data-media-url="${escapeHtml(f.previewDataUrl)}"
              data-media-mime="${escapeHtml(f.mimeType)}"
              data-media-name="${escapeHtml(f.name)}"
            />
            <button class="composer-attach-del" ${removeAttr}="${idx}" type="button" aria-label="${tHtml("移除附件")}">×</button>
          </div>
        `;
      }
      const extBadge = mediaFileExtBadge({
        name: f.name,
        url: f.name,
        mimeType: f.mimeType,
        kind: f.isBinary ? "file" : "document",
      });
      const sizeText = formatFileBytes(f.size);
      const sizeLabel =
        f.localPath && !f.dataBase64
          ? `${sizeText ? `${sizeText} · ` : ""}${t("路径")}`
          : sizeText;
      return `
        <div class="composer-attach-file-card" title="${escapeHtml(f.localPath || f.name)}">
          <span class="composer-attach-file-ext">${escapeHtml(extBadge)}</span>
          <div class="composer-attach-file-meta">
            <span class="composer-attach-file-name">${escapeHtml(f.name)}</span>
            ${sizeLabel ? `<span class="composer-attach-file-size">${escapeHtml(sizeLabel)}</span>` : ""}
          </div>
          <button class="composer-attach-del" ${removeAttr}="${idx}" type="button" aria-label="${tHtml("移除附件")}">×</button>
        </div>
      `;
    })
    .join("");
  return `<div class="composer-attach-tray">${cards}</div>`;
}

