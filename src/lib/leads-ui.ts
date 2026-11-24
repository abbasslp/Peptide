/** Shared keys / events for age gate + email capture (modal + footer). */

export const ACCESS_STORAGE_KEY = "drs-access-ok";
export const ACCESS_OK_EVENT = "drs-access-ok";

export const EMAIL_STORAGE_KEY = "drs-email-capture";
export const EMAIL_SUBMITTED_EVENT = "drs-email-submitted";

export type EmailCaptureState = "submitted" | "dismissed";

export function hasAccessOk(): boolean {
  try {
    return localStorage.getItem(ACCESS_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function markAccessOk() {
  try {
    localStorage.setItem(ACCESS_STORAGE_KEY, "1");
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(ACCESS_OK_EVENT));
}

export function readEmailCaptureState(): EmailCaptureState | null {
  try {
    const v = localStorage.getItem(EMAIL_STORAGE_KEY);
    if (v === "submitted" || v === "dismissed") return v;
  } catch {
    // ignore
  }
  return null;
}

export function markEmailCapture(value: EmailCaptureState) {
  try {
    localStorage.setItem(EMAIL_STORAGE_KEY, value);
  } catch {
    // ignore
  }
  if (value === "submitted") {
    window.dispatchEvent(new CustomEvent(EMAIL_SUBMITTED_EVENT));
  }
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
