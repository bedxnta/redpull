const form = document.getElementById('pull-form');
const usernameInput = document.getElementById('username-input');
const limitSelect = document.getElementById('limit-select');
const pullBtn = document.getElementById('pull-btn');
const pullBtnLabel = document.getElementById('pull-btn-label');
const inputError = document.getElementById('input-error');

const statusBar = document.getElementById('status-bar');
const metricsGrid = document.getElementById('metrics-grid');
const controls = document.getElementById('controls');
const resultsEl = document.getElementById('results');

const filterInput = document.getElementById('filter-input');
const subredditSelect = document.getElementById('subreddit-select');
const sortSelect = document.getElementById('sort-select');
const loadMoreWrap = document.getElementById('load-more-wrap');
const loadMoreBtn = document.getElementById('load-more-btn');
const exportJsonBtn = document.getElementById('export-json');
const exportCsvBtn = document.getElementById('export-csv');

const state = {
  username: '',
  posts: [],
  comments: [],
  tab: 'all',
  sources: {},
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(utc) {
  if (!utc) return '';
  return new Date(utc * 1000).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function showInputError(msg) {
  if (!msg) {
    inputError.classList.add('hidden');
    inputError.textContent = '';
    return;
  }
  inputError.textContent = msg;
  inputError.classList.remove('hidden');
}

function renderBanner(type, message) {
  statusBar.classList.remove('hidden');
  if (type === 'error') {
    statusBar.innerHTML = `
      <div class="flex items-start justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
        <div class="flex items-center gap-2.5">
          <svg class="w-4 h-4 text-rose-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path stroke-linecap="round" d="M12 8v4m0 4h.01" />
          </svg>
          <span>${escapeHtml(message)}</span>
        </div>
        <button type="button" id="retry-btn" class="font-mono text-[11px] px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 shrink-0 transition-colors">
          Retry
        </button>
      </div>
    `;
    document.getElementById('retry-btn')?.addEventListener('click', () => fetchBatch({ append: false }));
    return;
  }

  if (type === 'warning') {
    statusBar.innerHTML = `
      <div class="flex items-center gap-2.5 rounded-xl border border-amber-500/30 bg-amber-950/25 px-4 py-2.5 text-xs text-amber-200">
        <svg class="w-4 h-4 text-amber-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
        </svg>
        <span>${escapeHtml(message)}</span>
      </div>
    `;
    return;
  }

  statusBar.classList.add('hidden');
  statusBar.innerHTML = '';
}

function renderSkeletons() {
  metricsGrid.classList.remove('hidden');
  document.getElementById('metric-user').textContent = 'Loading...';
  document.getElementById('metric-posts').textContent = '—';
  document.getElementById('metric-comments').textContent = '—';
  document.getElementById('metric-subs').textContent = '—';
  document.getElementById('metric-latency').textContent = '—';

  resultsEl.innerHTML = Array.from({ length: 5 }).map(() => `
    <div class="bg-zinc-900/40 border border-white/10 rounded-xl p-5 space-y-3 skeleton-block">
      <div class="flex items-center gap-3">
        <div class="h-4 w-16 rounded bg-white/10"></div>
        <div class="h-4 w-24 rounded bg-white/5"></div>
        <div class="h-4 w-20 rounded bg-white/5"></div>
      </div>
      <div class="h-5 w-3/4 rounded bg-white/10"></div>
      <div class="h-4 w-full rounded bg-white/5"></div>
      <div class="h-4 w-2/3 rounded bg-white/5"></div>
    </div>
  `).join('');
}

function updateMetricsAndSubreddits(elapsedMs, cached) {
  const subs = new Map();
  for (const item of [...state.posts, ...state.comments]) {
    if (item.subreddit) {
      subs.set(item.subreddit, (subs.get(item.subreddit) || 0) + 1);
    }
  }

  document.getElementById('metric-user').textContent = `u/${state.username}`;
  document.getElementById('metric-posts').textContent = String(state.posts.length);
  document.getElementById('metric-comments').textContent = String(state.comments.length);
  document.getElementById('metric-subs').textContent = String(subs.size);
  document.getElementById('metric-latency').textContent = cached ? '0ms (cached)' : `${elapsedMs}ms`;

  document.getElementById('count-all').textContent = state.posts.length + state.comments.length;
  document.getElementById('count-posts').textContent = state.posts.length;
  document.getElementById('count-comments').textContent = state.comments.length;

  const currentSub = subredditSelect.value;
  const sortedSubs = [...subs.entries()].sort((a, b) => b[1] - a[1]);
  subredditSelect.innerHTML = '<option value="">All subreddits</option>' +
    sortedSubs.map(([sub, count]) => `<option value="${escapeHtml(sub)}">r/${escapeHtml(sub)} (${count})</option>`).join('');
  if (subs.has(currentSub)) {
    subredditSelect.value = currentSub;
  }
}

function getFilteredItems() {
  let items = [];
  if (state.tab === 'all') items = [...state.posts, ...state.comments];
  else if (state.tab === 'posts') items = [...state.posts];
  else items = [...state.comments];

  const q = filterInput.value.trim().toLowerCase();
  const sub = subredditSelect.value;

  if (sub) {
    items = items.filter((i) => i.subreddit === sub);
  }
  if (q) {
    items = items.filter((i) =>
      (i.title || '').toLowerCase().includes(q) ||
      (i.body || '').toLowerCase().includes(q) ||
      (i.subreddit || '').toLowerCase().includes(q)
    );
  }

  const sort = sortSelect.value;
  if (sort === 'newest') items.sort((a, b) => (b.created_utc || 0) - (a.created_utc || 0));
  else if (sort === 'oldest') items.sort((a, b) => (a.created_utc || 0) - (b.created_utc || 0));
  else if (sort === 'score') items.sort((a, b) => (b.score || 0) - (a.score || 0));

  return items;
}

function render() {
  const items = getFilteredItems();
  if (!items.length) {
    resultsEl.innerHTML = `
      <div class="bg-zinc-900/40 border border-white/10 rounded-2xl p-8 text-left">
        <p class="font-display text-base font-semibold text-white">No matching activity found</p>
        <p class="mt-1 text-sm text-zinc-400">Try clearing your search filter, switching tabs, or checking another username.</p>
      </div>
    `;
    return;
  }

  resultsEl.innerHTML = items.map((item, idx) => {
    const isPost = item.kind === 'post';
    const badgeClass = isPost
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
      : 'bg-zinc-800 text-zinc-300 border-white/10';
    const bodyText = item.body
      ? escapeHtml(item.body.slice(0, 600)) + (item.body.length > 600 ? '...' : '')
      : '';

    return `
      <article class="card-enter bg-zinc-900/50 backdrop-blur-sm border border-white/10 hover:border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] rounded-xl p-4 sm:p-5 transition-colors duration-200" style="--index: ${Math.min(idx, 12)}">
        <div class="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-400 mb-2">
          <span class="px-2 py-0.5 rounded-md border text-[11px] uppercase tracking-wider ${badgeClass}">${item.kind}</span>
          <span class="text-zinc-200 font-medium">r/${escapeHtml(item.subreddit)}</span>
          <span class="text-zinc-600">/</span>
          <span>${item.score} pts</span>
          ${isPost ? `<span class="text-zinc-600">/</span><span>${item.num_comments} comments</span>` : ''}
          <span class="text-zinc-600">/</span>
          <span>${escapeHtml(formatDate(item.created_utc))}</span>
        </div>

        ${item.title ? `<h3 class="font-display text-base font-semibold text-white leading-snug mb-1.5">${escapeHtml(item.title)}</h3>` : ''}
        ${bodyText ? `<p class="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap break-words max-w-[75ch]">${bodyText}</p>` : ''}

        <div class="mt-3 pt-3 border-t border-white/5 flex items-center gap-4 text-xs font-mono">
          <a href="${escapeHtml(item.permalink)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 transition-colors">
            Open on Reddit
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M7 17 17 7M9 7h8v8" />
            </svg>
          </a>
          ${isPost && item.url && !item.url.includes('reddit.com') ? `
            <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-200 transition-colors">
              External link
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M7 17 17 7M9 7h8v8" />
              </svg>
            </a>
          ` : ''}
        </div>
      </article>
    `;
  }).join('');
}

async function fetchBatch({ append = false } = {}) {
  const raw = usernameInput.value.trim();
  const clean = raw.replace(/^\/?u\//i, '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!clean || clean.length < 2 || clean.length > 30) {
    showInputError('Enter a valid Reddit username (2-30 alphanumeric, _ or - characters).');
    return;
  }
  showInputError('');

  const limit = limitSelect.value;
  const params = new URLSearchParams({ username: clean, limit, type: 'all' });

  if (append) {
    const oldestPost = state.posts[state.posts.length - 1]?.created_utc;
    const oldestComment = state.comments[state.comments.length - 1]?.created_utc;
    if (oldestPost) params.set('beforePosts', String(oldestPost));
    if (oldestComment) params.set('beforeComments', String(oldestComment));
  }

  pullBtn.disabled = true;
  loadMoreBtn.disabled = true;
  pullBtnLabel.textContent = append ? 'Pull Activity' : 'Pulling...';
  renderBanner('clear');

  if (!append) {
    renderSkeletons();
  }

  try {
    const res = await fetch(`/api/pull?${params}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');

    if (append) {
      const postIds = new Set(state.posts.map((p) => p.id));
      const commentIds = new Set(state.comments.map((c) => c.id));
      state.posts.push(...data.posts.filter((p) => !postIds.has(p.id)));
      state.comments.push(...data.comments.filter((c) => !commentIds.has(c.id)));
    } else {
      state.username = data.username;
      state.posts = data.posts;
      state.comments = data.comments;
    }
    state.sources = data.sources;

    if (data.warnings?.length) {
      renderBanner('warning', data.warnings[0]);
    }

    metricsGrid.classList.remove('hidden');
    controls.classList.remove('hidden');
    loadMoreWrap.classList.toggle('hidden', data.posts.length === 0 && data.comments.length === 0);
    updateMetricsAndSubreddits(data.elapsedMs, data.cached);
    render();
  } catch (err) {
    renderBanner('error', err.message);
    if (!append) {
      resultsEl.innerHTML = `
        <div class="bg-zinc-900/40 border border-white/10 rounded-2xl p-8 text-left">
          <p class="font-display text-base font-semibold text-white">Unable to load activity</p>
          <p class="mt-1 text-sm text-zinc-400">${escapeHtml(err.message)}</p>
        </div>
      `;
    }
  } finally {
    pullBtn.disabled = false;
    loadMoreBtn.disabled = false;
    pullBtnLabel.textContent = 'Pull Activity';
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  fetchBatch({ append: false });
});

loadMoreBtn.addEventListener('click', () => fetchBatch({ append: true }));

document.querySelectorAll('.sample-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    usernameInput.value = btn.dataset.sample;
    fetchBatch({ append: false });
  });
});

document.querySelectorAll('.tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((b) => {
      b.classList.remove('active', 'text-white');
      b.classList.add('text-zinc-400');
      b.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('active', 'text-white');
    btn.classList.remove('text-zinc-400');
    btn.setAttribute('aria-selected', 'true');
    state.tab = btn.dataset.tab;
    render();
  });
});

[filterInput, subredditSelect, sortSelect].forEach((el) => {
  el.addEventListener('input', render);
  el.addEventListener('change', render);
});

// Keyboard shortcut '/' to focus username input
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
    e.preventDefault();
    usernameInput.focus();
  }
});

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

exportJsonBtn.addEventListener('click', () => {
  const items = getFilteredItems();
  downloadFile(`repull-${state.username || 'user'}.json`, JSON.stringify(items, null, 2), 'application/json');
});

exportCsvBtn.addEventListener('click', () => {
  const items = getFilteredItems();
  const cols = ['kind', 'id', 'subreddit', 'score', 'created_utc', 'title', 'body', 'permalink'];
  const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    cols.join(','),
    ...items.map((item) => cols.map((c) => csvEscape(item[c])).join(',')),
  ];
  downloadFile(`repull-${state.username || 'user'}.csv`, lines.join('\n'), 'text/csv');
});
