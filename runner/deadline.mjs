import { savedKeys, skippedNow } from "./providers/llm.mjs";

// deadline.mjs: a stuck AI step never blocks a video.
// ---- a stuck AI step (FIX_PLAN 2026-11-19, item 4, DECISIONS 190) ------------------------------
// Each AI step has a hard limit per try (ITV_AI_SCENES_SECONDS, default 90 s for a scene plan). The
// configured AI first, then the next saved key once, each without the long patient waits; so one
// step never waits much more than 3 minutes before the free path takes over.
export const AI_STEP_SECONDS = { scenes: 180 };
// the choices on Settings, AI (Zoltan, 2026-11-19: several videos at once are slower, so it is his to set)
export const WAIT_CHOICES = [90, 180, 300, 0];
export class DeadlineError extends Error {}
/** The limit of one AI try in seconds: the user's choice (llm.waitSeconds, 0 = no limit), else the env, else the default. */
export const aiStepSeconds = (step, env = process.env, chosen) => {
  if (chosen === 0) return Infinity;
  if (Number.isFinite(chosen) && chosen > 0) return Math.min(chosen, 3600);
  const n = Number(env[`ITV_AI_${step.toUpperCase()}_SECONDS`]);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 600) : AI_STEP_SECONDS[step];
};
// The configured AI, then the other saved keys in the chain's order, at most three tries; a key
// the skip list holds as dead (no credit, no model) is left out (first video fixes, DECISIONS 212).
export const MAX_TRIES = 3;
export function aiTries(llm, apiKey, saved = savedKeys(), skipped = skippedNow()) {
  const first = { provider: llm.provider, model: llm.model, effort: llm.effort ?? null, apiKey, patient: false };
  const live = (p) => skipped[p]?.kind !== "dead";
  const rest = saved.filter((k) => k.provider !== llm.provider && live(k.provider)).map((k) => ({ provider: k.provider, model: k.model, effort: null, apiKey: k.apiKey, patient: false }));
  const all = live(llm.provider) || !rest.length ? [first, ...rest] : rest;
  return all.slice(0, MAX_TRIES);
}
export function withDeadline(work, seconds, message) {
  let timer;
  return Promise.race([
    Promise.resolve().then(work),
    new Promise((_, no) => {
      timer = setTimeout(() => no(new DeadlineError(message)), seconds * 1000);
    }),
  ]).finally(() => clearTimeout(timer));
}

/**
 * Each try in turn, each within `seconds`: the first result wins. A try that times out or whose
 * AI gives up (`givesUp(e)`) is noted and the next one runs; any other error is thrown at once
 * (a scene table the checks refused is not a stuck AI). Returns { result, failed }; result null
 * when every try gave up, so the caller takes the free path.
 */
export async function firstInTime(tries, run, { seconds, givesUp = (e) => e instanceof DeadlineError, onGiveUp = () => {} } = {}) {
  const failed = [];
  for (let k = 0; k < tries.length; k++) {
    try {
      return { result: await withDeadline(() => run(tries[k]), seconds, `${tries[k].provider} did not finish within ${seconds} seconds`), failed };
    } catch (e) {
      if (!givesUp(e)) throw e;
      failed.push({ provider: tries[k].provider, message: e.message, timedOut: e instanceof DeadlineError });
      onGiveUp(e, tries[k], tries[k + 1] ?? null);
    }
  }
  return { result: null, failed };
}
