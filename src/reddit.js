/**
 * Fast Reddit user posts & comments fetcher.
 * Uses Arctic Shift API as primary (parallel, low-latency, full JSON)
 * with PullPush API as automatic fallback.
 */

const ARCTIC_SHIFT_BASE = 'https://arctic-shift.photon-reddit.com/api';
const PULLPUSH_BASE = 'https://api.pullpush.io/reddit/search';
const DEFAULT_TIMEOUT_MS = 12000;

// Simple in-memory TTL cache + in-flight deduplication for instant repeat lookups
const cache = new Map();
const inFlight = new Map();
const CACHE_TTL_MS = 60_000;

export function clearCache(username) {
  if (!username) {
    const size = cache.size;
    cache.clear();
    return { cleared: size };
  }
  const clean = normalizeUsername(username).toLowerCase();
  let count = 0;
  for (const [key] of cache) {
    try {
      const parsed = JSON.parse(key);
      if (parsed.username === clean) {
        cache.delete(key);
        count++;
      }
    } catch {
      // ignore
    }
  }
  return { cleared: count, username: clean };
}

export function normalizeUsername(input) {
  if (!input || typeof input !== 'string') return '';
  return input.trim().replace(/^\/?u\//i, '').replace(/[^a-zA-Z0-9_-]/g, '');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Repull/1.0',
        'Accept': 'application/json',
      },
    });
    if (!res.ok) {
      let detail = '';
      try {
        const body = await res.json();
        detail = body?.error || body?.message || '';
      } catch {
        // ignore non-JSON error body
      }
      const err = new Error(detail ? `HTTP ${res.status} (${new URL(url).hostname}): ${detail}` : `HTTP ${res.status} from ${new URL(url).hostname}`);
      err.status = res.status;
      const retryAfter = Number(res.headers.get('retry-after'));
      if (Number.isFinite(retryAfter) && retryAfter > 0) {
        err.retryAfterMs = Math.min(retryAfter * 1000, 3000);
      }
      throw err;
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function isRetryable(err) {
  return err.name === 'AbortError' || !err.status || err.status === 429 || err.status >= 500;
}

async function fetchWithRetry(url, retries = 2) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fetchJson(url);
    } catch (err) {
      lastErr = err;
      if (!isRetryable(err) || attempt === retries) {
        throw err;
      }
      const delayMs = err.retryAfterMs ?? (450 * (attempt + 1) + Math.floor(Math.random() * 200));
      await sleep(delayMs);
    }
  }
  throw lastErr;
}

function normalizePost(p) {
  const isDeleted = Boolean(
    p.selftext === '[deleted]' ||
    p.selftext === '[removed]' ||
    p.author === '[deleted]' ||
    p.removed_by_category != null ||
    p.removal_reason != null
  );
  return {
    kind: 'post',
    id: p.id,
    author: p.author,
    subreddit: p.subreddit,
    title: p.title || '',
    body: p.selftext || '',
    url: p.url || '',
    permalink: p.permalink
      ? `https://www.reddit.com${p.permalink}`
      : `https://www.reddit.com/r/${p.subreddit}/comments/${p.id}/`,
    score: p.score ?? 0,
    num_comments: p.num_comments ?? 0,
    created_utc: p.created_utc,
    is_nsfw: Boolean(p.over_18),
    is_deleted: isDeleted,
    domain: p.domain || '',
  };
}

function normalizeComment(c) {
  const isDeleted = Boolean(
    c.body === '[deleted]' ||
    c.body === '[removed]' ||
    c.author === '[deleted]' ||
    c.removal_reason != null
  );
  return {
    kind: 'comment',
    id: c.id,
    author: c.author,
    subreddit: c.subreddit,
    title: c.link_title || '',
    body: c.body || '',
    url: '',
    permalink: c.permalink
      ? `https://www.reddit.com${c.permalink}`
      : `https://www.reddit.com/r/${c.subreddit}/comments/${(c.link_id || '').replace('t3_', '')}/_/${c.id}/`,
    score: c.score ?? 0,
    num_comments: 0,
    created_utc: c.created_utc,
    is_nsfw: Boolean(c.over_18),
    is_deleted: isDeleted,
    link_id: c.link_id || '',
  };
}

async function fetchFromArcticShift(type, username, { limit = 100, sort = 'desc', before, after }) {
  const endpoint = type === 'posts' ? 'posts/search' : 'comments/search';
  const params = new URLSearchParams({
    author: username,
    limit: String(Math.min(Math.max(Number(limit) || 100, 1), 100)),
    sort: sort === 'asc' ? 'asc' : 'desc',
  });
  if (before) params.set('before', String(before));
  if (after) params.set('after', String(after));

  const json = await fetchWithRetry(`${ARCTIC_SHIFT_BASE}/${endpoint}?${params}`, 2);
  const rows = Array.isArray(json?.data) ? json.data : [];
  return type === 'posts' ? rows.map(normalizePost) : rows.map(normalizeComment);
}

async function fetchFromPullPush(type, username, { limit = 100, sort = 'desc', before, after }) {
  const endpoint = type === 'posts' ? 'submission' : 'comment';
  const params = new URLSearchParams({
    author: username,
    size: String(Math.min(Math.max(Number(limit) || 100, 1), 100)),
    sort: sort === 'asc' ? 'asc' : 'desc',
  });
  if (before) params.set('before', String(before));
  if (after) params.set('after', String(after));

  const json = await fetchWithRetry(`${PULLPUSH_BASE}/${endpoint}/?${params}`, 1);
  const rows = Array.isArray(json?.data) ? json.data : [];
  return type === 'posts' ? rows.map(normalizePost) : rows.map(normalizeComment);
}

async function fetchWithFallback(type, username, opts) {
  try {
    const data = await fetchFromArcticShift(type, username, opts);
    return { source: 'arctic-shift', data };
  } catch (err) {
    // Don't fall back on 400/404 validation errors; only fall back on rate limits, 5xx, or network issues
    if (err.status && err.status >= 400 && err.status < 500 && err.status !== 429) {
      throw err;
    }
    try {
      const data = await fetchFromPullPush(type, username, opts);
      return { source: 'pullpush', data, fallbackReason: err.message };
    } catch (fallbackErr) {
      if (fallbackErr.status === 429 || err.status === 429) {
        const rateErr = new Error('Upstream Reddit archive APIs are temporarily rate-limiting requests (HTTP 429). Please wait a few seconds and try again.');
        rateErr.status = 429;
        throw rateErr;
      }
      throw fallbackErr;
    }
  }
}

async function fetchUserProfile(username) {
  const params = new URLSearchParams({ author: username });
  const json = await fetchWithRetry(`${ARCTIC_SHIFT_BASE}/users/search?${params}`, 1);
  const row = Array.isArray(json?.data) ? json.data[0] : null;
  if (!row?._meta) return null;
  return {
    author: row.author || username,
    total_karma: row._meta.total_karma ?? null,
    post_karma: row._meta.post_karma ?? null,
    comment_karma: row._meta.comment_karma ?? null,
    num_posts: row._meta.num_posts ?? null,
    num_comments: row._meta.num_comments ?? null,
  };
}

/**
 * Pull posts and/or comments for a Reddit username in parallel.
 */
export async function pullUser(rawUsername, options = {}) {
  const username = normalizeUsername(rawUsername);
  if (!username || username.length < 2 || username.length > 30) {
    throw new Error('Please provide a valid Reddit username (2-30 characters).');
  }

  const {
    type = 'all', // 'all' | 'posts' | 'comments'
    limit = 100,
    sort = 'desc',
    beforePosts,
    beforeComments,
    before,
    after,
    useCache = true,
  } = options;

  const cacheKey = JSON.stringify({ username: username.toLowerCase(), type, limit, sort, beforePosts, beforeComments, before, after });
  if (useCache) {
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return { ...cached.value, cached: true, elapsedMs: 0 };
    }
  }

  if (inFlight.has(cacheKey)) {
    return inFlight.get(cacheKey);
  }

  const runPromise = (async () => {
    const startedAt = Date.now();
    const tasks = [];

    if (type === 'all' || type === 'posts') {
      tasks.push(
        fetchWithFallback('posts', username, {
          limit,
          sort,
          before: beforePosts ?? before,
          after,
        }).then((res) => ({ key: 'posts', res }))
      );
    }

    if (type === 'all' || type === 'comments') {
      tasks.push(
        fetchWithFallback('comments', username, {
          limit,
          sort,
          before: beforeComments ?? before,
          after,
        }).then((res) => ({ key: 'comments', res }))
      );
    }

    const profilePromise = fetchUserProfile(username).catch(() => null);
    const [settled, profile] = await Promise.all([
      Promise.allSettled(tasks),
      profilePromise,
    ]);
    const out = {
      username,
      profile,
      posts: [],
      comments: [],
      sources: {},
      warnings: [],
      cached: false,
      elapsedMs: Date.now() - startedAt,
    };

    let successCount = 0;
    let firstErr = null;

    for (const item of settled) {
      if (item.status === 'fulfilled') {
        const { key, res } = item.value;
        out[key] = res.data;
        out.sources[key] = res.source;
        successCount++;
      } else {
        firstErr = firstErr || item.reason;
        out.warnings.push(item.reason?.message || 'Partial fetch failed');
      }
    }

    if (successCount === 0 && firstErr) {
      throw firstErr;
    }

    if (useCache && out.warnings.length === 0) {
      cache.set(cacheKey, { ts: Date.now(), value: out });
      if (cache.size > 100) {
        const oldestKey = cache.keys().next().value;
        cache.delete(oldestKey);
      }
    }

    return out;
  })();

  inFlight.set(cacheKey, runPromise);
  try {
    return await runPromise;
  } finally {
    inFlight.delete(cacheKey);
  }
}
