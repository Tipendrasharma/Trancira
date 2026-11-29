// Carries what the visitor entered on the landing page over to the dashboard.
//
// - A File cannot be serialised, so it only lives in memory. It survives normal in-app
//   navigation (landing -> login -> dashboard), but not a full page reload.
// - A link is also kept in sessionStorage, so it survives a reload or an OAuth redirect.
// - Anything older than 30 minutes is ignored.

const KEY = 'pending_ingest';
const TTL_MS = 30 * 60 * 1000;

let memory = null; // { url, file, language, createdAt }

export function setPendingIngest({ url = null, file = null, language = null }) {
  memory = { url, file, language, createdAt: Date.now() };
  try {
    if (url) sessionStorage.setItem(KEY, JSON.stringify({ url, language, createdAt: memory.createdAt }));
    else sessionStorage.removeItem(KEY);
  } catch {
    /* storage blocked: the in-memory copy still works */
  }
}

// Returns the pending input once, then clears it.
export function takePendingIngest() {
  let pending = memory;
  memory = null;

  if (!pending) {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) pending = JSON.parse(raw);
    } catch {
      pending = null;
    }
  }

  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }

  if (!pending || Date.now() - pending.createdAt > TTL_MS) return null;
  return pending;
}