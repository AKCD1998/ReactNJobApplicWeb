import { JOB_BRANCH } from "./branches";

const base = (import.meta.env.VITE_API_BASE_URL || "http://localhost:3003").trim().replace(/\/+$/, "");
const api = `${base}/api/reactnjob/005`;
const PDF_LIMIT = 10 * 1024 * 1024;
const PHOTO_LIMIT = 5 * 1024 * 1024;
const idempotency = new Map();
const receiptKey = `jobs005:submitted:${api}`;
const receiptLifetime = 24 * 60 * 60 * 1000;

export function hasRecentSubmission() {
  try {
    const submittedAt = localStorage.getItem(receiptKey);
    if (submittedAt === null) return false;
    const elapsed = Date.now() - Number(submittedAt);
    return elapsed >= 0 && elapsed < receiptLifetime;
  } catch {
    return false;
  }
}

export function clearRecentSubmission() {
  try { localStorage.removeItem(receiptKey); } catch { /* storage may be disabled */ }
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function pdfError(file) {
  if (!file) return "";
  if (file.size > PDF_LIMIT) return "ไฟล์ต้องมีขนาดไม่เกิน 10MB";
  const decoder = new TextDecoder();
  const head = decoder.decode(await file.slice(0, 5).arrayBuffer());
  const tail = decoder.decode(await file.slice(-1024).arrayBuffer());
  if (!/\.pdf$/i.test(file.name) || (file.type && file.type !== "application/pdf") ||
      head !== "%PDF-" || !tail.includes("%%EOF")) return "กรุณาเลือกไฟล์ PDF เท่านั้น";
  return "";
}

export function photoError(file) {
  if (!file?.size || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return "กรุณาเลือกรูป JPG, PNG หรือ WebP";
  }
  return file.size > PHOTO_LIMIT ? "รูปถ่ายต้องมีขนาดไม่เกิน 5 MB" : "";
}

export async function getRecruitmentConfig(signal) {
  const response = await fetch(`${api}/config`, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Recruitment unavailable");
  const config = await response.json();
  if (config.branch !== JOB_BRANCH || !Array.isArray(config.positions)) {
    throw new Error("Invalid recruitment configuration");
  }
  return config;
}

export async function submitApplication({ payload, file, photo }) {
  const quick = !payload;
  const path = quick ? "/apply/cv" : "/submit-application";
  const body = new FormData();
  const data = JSON.stringify({ ...payload, branch: JOB_BRANCH });
  if (quick) body.append("branch", JOB_BRANCH);
  else body.append("payload", data);
  let fileHash = "";
  if (file) {
    body.append(quick ? "cv" : "resume", new File([file], file.name, { type: "application/pdf" }));
    fileHash = toHex(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()));
  }
  const submission = [path, data, fileHash];
  if (photo) {
    body.append("photo", photo);
    submission.push(toHex(await crypto.subtle.digest("SHA-256", await photo.arrayBuffer())));
  }
  const fingerprint = toHex(await crypto.subtle.digest("SHA-256",
    new TextEncoder().encode(JSON.stringify(submission))));
  const storageKey = `jobs005:${fingerprint}`;
  let key = idempotency.get(storageKey);
  if (!key) {
    try { key = sessionStorage.getItem(storageKey); } catch { /* storage may be disabled */ }
    key ||= crypto.randomUUID();
    idempotency.set(storageKey, key);
    try { sessionStorage.setItem(storageKey, key); } catch { /* the open page can still retry */ }
  }
  const response = await fetch(`${api}${path}`, {
    method: "POST", headers: { "Idempotency-Key": key }, body, signal: AbortSignal.timeout(30000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.ok || !result.applicationId) {
    const messages = {
      "Recruitment is closed for this submission": "ขณะนี้ปิดรับสมัครสำหรับตำแหน่งนี้",
      "Invalid applicant photo": "เปิดรูปถ่ายไม่ได้ กรุณาเลือกรูป JPG, PNG หรือ WebP รูปอื่น",
      "Photo exceeds 5 MB": "รูปถ่ายต้องมีขนาดไม่เกิน 5 MB",
    };
    const message = Object.hasOwn(messages, result?.error)
      ? messages[result.error]
      : "เกิดข้อผิดพลาดในการส่งข้อมูล กรุณาลองใหม่อีกครั้ง";
    throw new Error(message);
  }
  try { localStorage.setItem(receiptKey, String(Date.now())); } catch { /* the open page can still show confirmation */ }
  return result.applicationId;
}
