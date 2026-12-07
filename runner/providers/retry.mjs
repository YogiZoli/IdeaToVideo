// retry.mjs: patience with a busy service (Zoltan, 2026-10-06: the run must
// be reliable). A voice is read sentence by sentence or block by block: one
// overloaded answer (5xx), one rate limit (429) or one dropped connection
// used to fail the whole narration. Now such a call waits and tries again,
// about three minutes in all, and the bar says so. A refused key, a refused
// request or an unknown voice is not tried again: waiting does not fix it.
// A 429 is read first (readLimit, DECISIONS 206): a used-up quota is never
// tried again, a rate limit at most twice, about a minute in all.

/** An error worth waiting for: the service may answer a little later. */
export class BusyError extends Error {
  constructor(message, { status } = {}) {
    super(message);
    this.name = "BusyError";
    this.status = status;
    this.transient = true;
  }
}

/**
 * A used-up quota or credit: waiting does not fix it (DECISIONS 206). Never tried again, and a
 * job that meets it stops at once instead of trying its next item.
 */
export class QuotaError extends Error {
  constructor(message, { status, detail = "" } = {}) {
    super(message);
    this.name = "QuotaError";
    this.status = status;
    this.quota = true;
    this.detail = detail;
  }
}

/** Seconds between tries (about three minutes in all), for an overloaded service (5xx) or no connection. */
export const WAITS = [3, 8, 15, 25, 35, 45, 60];
/** A rate limit (429 that is not a used-up quota): at most two short waits, about a minute in all. */
export const RATE_WAITS = [10, 30];
const RATE_CAP = 30;

// "20s", "1.5s" (Google's RetryInfo) or a number of seconds or an HTTP date (Retry-After)
function seconds(v) {
  if (v === null || v === undefined || v === "") return null;
  const m = /^\s*(\d+(?:\.\d+)?)\s*s?\s*$/.exec(String(v));
  if (m) return Number(m[1]);
  const t = Date.parse(String(v));
  return Number.isFinite(t) ? Math.max(0, (t - Date.now()) / 1000) : null;
}

/**
 * What a 429 (or 402) really says, in one place for every service (DECISIONS 206).
 * `quota`: no quota at all (a limit of 0), a daily quota used up, or no credit: it will not pass
 * by waiting. `rate`: too many calls in a short time, it passes. `retryAfter`: seconds the service
 * asked for, from Retry-After or Google's RetryInfo. `detail`: the quota's id and limit, for the log
 * (never a key: the caller passes a redacted body).
 */
export function readLimit(status, body = "", headers = null) {
  if (status !== 429 && status !== 402) return { kind: null, retryAfter: null, detail: "" };
  let j = null;
  try {
    j = JSON.parse(body);
  } catch {
    j = null;
  }
  const err = j?.error ?? j ?? {};
  const message = String(err.message ?? err.detail?.message ?? err.msg ?? (typeof err.detail === "string" ? err.detail : "") ?? "");
  const details = Array.isArray(err.details) ? err.details : [];
  const violations = details.flatMap((d) => (Array.isArray(d?.violations) ? d.violations : []));
  const ids = violations.map((v) => [v.quotaId, v.quotaMetric, v.subject].filter(Boolean).join(" ")).join("; ");
  const values = violations.map((v) => v.quotaValue).filter((v) => v !== undefined && v !== null).map(String);
  const retryInfo = details.find((d) => d?.retryDelay)?.retryDelay;
  const retryAfter = seconds(headers?.get?.("retry-after")) ?? seconds(retryInfo);
  const google = err.status === "RESOURCE_EXHAUSTED" || violations.length > 0;
  const limit = /limit:\s*(\d+)/i.exec(message)?.[1];
  const said = `${message} ${ids} ${String(err.code ?? "")} ${String(err.status ?? "")} ${String(j?.detail?.status ?? "")}`;
  const zero = limit === "0" || values.includes("0");
  const daily = /per ?day|perday|daily/i.test(said);
  // Google says "check your plan and billing details" for a per minute limit too: only the limit
  // and the quota's id tell them apart. Other services name it in words.
  const words = !google && /quota_exceeded|out of quota|no quota|insufficient|credit|balance|billing|payment|top.?up|plan (limit|exceeded)|usage limit/i.test(said);
  const kind = status === 402 || zero || daily || words ? "quota" : "rate";
  const detail = [ids, limit !== undefined ? `limit ${limit}` : "", retryAfter !== null ? `retry after ${Math.round(retryAfter)} s` : ""].filter(Boolean).join(", ");
  return { kind, retryAfter, detail, zero, daily, message: message.slice(0, 200) };
}

/**
 * The error for a 429 or 402: a QuotaError (`quota` says what to do, in one plain sentence) or a
 * BusyError marked as a rate limit (`rate`). Anything else: null, the caller decides.
 */
export function limitError(status, body, headers, { quota, rate }) {
  const r = readLimit(status, body, headers);
  if (r.kind === "quota") return new QuotaError(typeof quota === "function" ? quota(r) : quota, { status, detail: r.detail });
  if (r.kind === "rate") return Object.assign(new BusyError(typeof rate === "function" ? rate(r) : rate, { status }), { rate: true, retryAfter: r.retryAfter, detail: r.detail });
  return null;
}

const defaultSleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Runs fn until it answers, or a non-transient error, or the waits run out.
 * onRetry({ attempt, of, waitSeconds, status, message }) before each wait.
 */
export async function patiently(fn, { label = "The service", onRetry = () => {}, sleep = defaultSleep, waits = WAITS, budget = null } = {}) {
  let rated = 0;
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (e) {
      // a used-up quota (QuotaError) and a refused request are not transient: thrown at once
      if (!e?.transient) throw e;
      // a rate limit: at most two short waits, the service's own Retry-After when it gives one
      const rate = !!e.rate || e.status === 429;
      const n = rate ? RATE_WAITS.length : waits.length;
      const k = rate ? rated : i;
      if (k >= n) throw e;
      let wait = rate ? Math.min(RATE_CAP, Math.max(1, Math.ceil(e.retryAfter ?? RATE_WAITS[k]))) : waits[i];
      // `budget` ({ seconds }): shared by the calls of one job, so a job never waits longer in all
      if (budget) {
        if (budget.seconds < 1) throw e;
        wait = Math.min(wait, Math.floor(budget.seconds));
        budget.seconds -= wait;
      }
      if (rate) rated++;
      const why = e.status ? `HTTP ${e.status}` : "no connection";
      const message = rate ? `${label} says to slow down (${why}, a rate limit). Trying again in ${wait} s (${k + 1} of ${n}).` : `${label} is busy (${why}). Trying again in ${wait} s (${k + 1} of ${n}).`;
      try {
        onRetry({ attempt: k + 1, of: n, waitSeconds: wait, status: e.status ?? "network", rate, detail: e.detail ?? "", message });
      } catch {
        // a listener never breaks the call
      }
      await sleep(wait * 1000);
    }
  }
}

/** Is this HTTP status worth a wait? */
export const busyStatus = (status) => status === 429 || status === 408 || status >= 500;
