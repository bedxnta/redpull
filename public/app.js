const form = document.getElementById('pull-form');
const usernameInput = document.getElementById('username-input');
const limitSelect = document.getElementById('limit-select');
const pullBtn = document.getElementById('pull-btn');
const pullBtnLabel = document.getElementById('pull-btn-label');
const inputError = document.getElementById('input-error');

const recentRow = document.getElementById('recent-row');
const recentList = document.getElementById('recent-list');
const clearRecentBtn = document.getElementById('clear-recent-btn');
const themeToggleBtn = document.getElementById('theme-toggle');
const statusBar = document.getElementById('status-bar');
const metricsGrid = document.getElementById('metrics-grid');
const uncacheBtn = document.getElementById('uncache-btn');
const intelligenceGrid = document.getElementById('intelligence-grid');
const cadencePeakSummary = document.getElementById('cadence-peak-summary');
const viewHourlyBtn = document.getElementById('view-hourly-btn');
const viewDailyBtn = document.getElementById('view-daily-btn');
const timelineChartWrap = document.getElementById('timeline-chart-wrap');
const timelineLabels = document.getElementById('timeline-labels');
const sentimentBadge = document.getElementById('sentiment-badge');
const sentimentPos = document.getElementById('sentiment-pos');
const sentimentNeu = document.getElementById('sentiment-neu');
const sentimentNeg = document.getElementById('sentiment-neg');
const sentimentPosVal = document.getElementById('sentiment-pos-val');
const sentimentNeuVal = document.getElementById('sentiment-neu-val');
const sentimentNegVal = document.getElementById('sentiment-neg-val');
const keywordCloud = document.getElementById('keyword-cloud');
const controls = document.getElementById('controls');
const resultsEl = document.getElementById('results');

const filterInput = document.getElementById('filter-input');
const subredditSelect = document.getElementById('subreddit-select');
const nsfwSelect = document.getElementById('nsfw-select');
const sortSelect = document.getElementById('sort-select');
const loadMoreWrap = document.getElementById('load-more-wrap');
const loadMoreBtn = document.getElementById('load-more-btn');

const exportJsonBtn = document.getElementById('export-json');
const exportCsvBtn = document.getElementById('export-csv');
const exportMdBtn = document.getElementById('export-md');

const HISTORY_KEY = 'redpull_recent_handles';

const state = {
  username: '',
  posts: [],
  comments: [],
  tab: 'all',
  sources: {},
  expandedIds: new Set(),
  cadenceView: 'hourly', // 'hourly' | 'daily'
};

const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'aren',
  'arent', 'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but',
  'by', 'can', 'cannot', 'could', 'couldn', 'did', 'didn', 'do', 'does', 'doesn', 'doing', 'don',
  'dont', 'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'hadn', 'has', 'hasn',
  'have', 'haven', 'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how',
  'i', 'if', 'in', 'into', 'is', 'isn', 'isnt', 'it', 'its', 'itself', 'let', 'me', 'more', 'most',
  'my', 'myself', 'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'ought',
  'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same', 'she', 'should', 'shouldn', 'so', 'some',
  'such', 'than', 'that', 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'these',
  'they', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was', 'wasn',
  'we', 'were', 'weren', 'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'with',
  'would', 'wouldn', 'you', 'your', 'yours', 'yourself', 'yourselves', 'http', 'https', 'com', 'reddit',
  'www', 'amp', 'just', 'like', 'get', 'also', 'really', 'even', 'one', 'much', 'know', 'think',
  'make', 'see', 'look', 'back', 'time', 'people', 'right', 'well', 'still', 'want', 'going', 'got',
  'way', 'say', 'says', 'said', 'will', 'good', 'need', 'something', 'thing', 'things', 'post', 'comment',
  'sub', 'subreddit', 'sure', 'take', 'come', 'could', 'actually', 'first', 'new', 'any', 'many'
]);

const POSITIVE_LEXICON = new Set([
  'agree', 'agreed', 'amazing', 'appreciate', 'appreciated', 'awesome', 'beautiful', 'best', 'better',
  'brilliant', 'clean', 'congrats', 'congratulations', 'cool', 'delight', 'delighted', 'enjoy',
  'enjoyed', 'excellent', 'excited', 'fantastic', 'fast', 'favorite', 'fine', 'glad', 'good', 'great',
  'happy', 'helpful', 'honest', 'hope', 'improvement', 'improved', 'impressive', 'kind', 'love',
  'loved', 'loving', 'nice', 'perfect', 'perfectly', 'pleased', 'positive', 'proud', 'recommend',
  'respect', 'smart', 'solid', 'super', 'sweet', 'thank', 'thanks', 'useful', 'welcome', 'wonderful'
]);

const NEGATIVE_LEXICON = new Set([
  'annoy', 'annoyed', 'annoying', 'awful', 'bad', 'ban', 'banned', 'blame', 'boring', 'break',
  'broken', 'bug', 'bugs', 'bullshit', 'complain', 'complaint', 'corrupt', 'crazy', 'cringe',
  'damage', 'dead', 'disaster', 'dislike', 'dumb', 'error', 'fail', 'failed', 'failure', 'fake',
  'false', 'fault', 'garbage', 'hate', 'hated', 'horrible', 'idiot', 'ignore', 'illegal', 'issue',
  'issues', 'kill', 'lazy', 'lie', 'lies', 'liar', 'lose', 'lost', 'mess', 'miss', 'nonsense',
  'pain', 'pathetic', 'poor', 'problem', 'problems', 'ruin', 'ruined', 'sad', 'scam', 'shame',
  'shit', 'sick', 'silly', 'slow', 'stupid', 'suck', 'sucks', 'terrible', 'toxic', 'trash',
  'ugly', 'unfortunately', 'upset', 'useless', 'waste', 'weird', 'worse', 'worst', 'wrong'
]);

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

function getRecentHandles() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return Array.isArray(JSON.parse(raw)) ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveRecentHandle(username) {
  const list = getRecentHandles().filter((u) => u.toLowerCase() !== username.toLowerCase());
  list.unshift(username);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 5)));
  renderRecentHandles();
}

function renderRecentHandles() {
  const list = getRecentHandles();
  if (!list.length) {
    recentRow.classList.add('hidden');
    return;
  }
  recentRow.classList.remove('hidden');
  recentList.innerHTML = list.map((u) => `
    <button type="button" data-recent="${escapeHtml(u)}" class="recent-btn px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 border border-zinc-200 dark:border-white/5 font-mono text-[11px] text-zinc-700 dark:text-zinc-300 transition-colors">
      u/${escapeHtml(u)}
    </button>
  `).join('');

  recentList.querySelectorAll('.recent-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      usernameInput.value = btn.dataset.recent;
      fetchBatch({ append: false });
    });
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
      <div class="flex items-start justify-between gap-3 rounded-xl border border-rose-300 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 px-4 py-3 text-xs text-rose-800 dark:text-rose-200">
        <div class="flex items-center gap-2.5">
          <svg class="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path stroke-linecap="round" d="M12 8v4m0 4h.01" />
          </svg>
          <span>${escapeHtml(message)}</span>
        </div>
        <button type="button" id="retry-btn" class="font-mono text-[11px] px-2.5 py-1 rounded-lg bg-rose-600/15 dark:bg-rose-500/20 hover:bg-rose-600/25 dark:hover:bg-rose-500/30 text-rose-800 dark:text-rose-100 shrink-0 transition-colors">
          Retry
        </button>
      </div>
    `;
    document.getElementById('retry-btn')?.addEventListener('click', () => fetchBatch({ append: false }));
    return;
  }

  if (type === 'warning') {
    statusBar.innerHTML = `
      <div class="flex items-center gap-2.5 rounded-xl border border-amber-300 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/25 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
        <svg class="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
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
  intelligenceGrid.classList.remove('hidden');
  document.getElementById('metric-user').textContent = 'Loading...';
  document.getElementById('metric-karma').textContent = 'Fetching profile...';
  document.getElementById('metric-posts').textContent = '—';
  document.getElementById('metric-comments').textContent = '—';
  document.getElementById('metric-avg-score').textContent = '—';
  document.getElementById('metric-subs').textContent = '—';
  document.getElementById('metric-latency').textContent = '—';
  document.getElementById('metric-top-title').textContent = 'Calculating activity breakdown...';
  document.getElementById('metric-top-link').classList.add('hidden');
  document.getElementById('top-subs-bars').innerHTML = `
    <div class="h-3 w-full rounded bg-white/5 skeleton-block"></div>
    <div class="h-3 w-4/5 rounded bg-white/5 skeleton-block"></div>
    <div class="h-3 w-3/5 rounded bg-white/5 skeleton-block"></div>
  `;

  cadencePeakSummary.textContent = 'Analyzing timestamps...';
  timelineChartWrap.innerHTML = `
    <div class="w-full h-full flex items-end gap-1.5 px-1 pt-2">
      ${Array.from({ length: 16 }).map(() => '<div class="flex-1 rounded-t-xs bg-zinc-200 dark:bg-white/5 skeleton-block" style="height: 40%"></div>').join('')}
    </div>
  `;

  sentimentBadge.textContent = 'Analyzing...';
  sentimentBadge.className = 'px-2 py-0.5 rounded-md font-mono text-[11px] bg-zinc-200 dark:bg-zinc-800 text-zinc-500';
  sentimentPos.style.width = '33%';
  sentimentNeu.style.width = '34%';
  sentimentNeg.style.width = '33%';
  sentimentPosVal.textContent = '— Constructive';
  sentimentNeuVal.textContent = '— Neutral';
  sentimentNegVal.textContent = '— Critical';

  keywordCloud.innerHTML = `
    <div class="h-6 w-16 rounded-lg bg-zinc-200 dark:bg-white/5 skeleton-block"></div>
    <div class="h-6 w-20 rounded-lg bg-zinc-200 dark:bg-white/5 skeleton-block"></div>
    <div class="h-6 w-14 rounded-lg bg-zinc-200 dark:bg-white/5 skeleton-block"></div>
  `;

  resultsEl.innerHTML = Array.from({ length: 5 }).map(() => `
    <div class="bg-white/90 dark:bg-zinc-900/40 border border-zinc-200 dark:border-white/10 rounded-xl p-5 space-y-3 skeleton-block">
      <div class="flex items-center gap-3">
        <div class="h-4 w-16 rounded bg-zinc-200 dark:bg-white/10"></div>
        <div class="h-4 w-24 rounded bg-zinc-100 dark:bg-white/5"></div>
        <div class="h-4 w-20 rounded bg-zinc-100 dark:bg-white/5"></div>
      </div>
      <div class="h-5 w-3/4 rounded bg-zinc-200 dark:bg-white/10"></div>
      <div class="h-4 w-full rounded bg-zinc-100 dark:bg-white/5"></div>
      <div class="h-4 w-2/3 rounded bg-zinc-100 dark:bg-white/5"></div>
    </div>
  `).join('');
}

function updateMetricsAndSubreddits(elapsedMs, cached, profile) {
  const all = [...state.posts, ...state.comments];
  const subs = new Map();
  let totalScore = 0;
  let topItem = null;

  for (const item of all) {
    if (item.subreddit) {
      subs.set(item.subreddit, (subs.get(item.subreddit) || 0) + 1);
    }
    const s = Number(item.score) || 0;
    totalScore += s;
    if (!topItem || s > (Number(topItem.score) || 0)) {
      topItem = item;
    }
  }

  const avgScore = all.length ? (totalScore / all.length).toFixed(1) : '0';
  document.getElementById('metric-user').textContent = `u/${state.username}`;
  const karmaEl = document.getElementById('metric-karma');
  if (profile?.total_karma != null) {
    karmaEl.textContent = `${Number(profile.total_karma).toLocaleString()} karma`;
  } else {
    karmaEl.textContent = 'Public archive profile';
  }
  document.getElementById('metric-posts').textContent = String(state.posts.length);
  document.getElementById('metric-comments').textContent = String(state.comments.length);
  document.getElementById('metric-avg-score').textContent = avgScore;
  document.getElementById('metric-subs').textContent = String(subs.size);
  document.getElementById('metric-latency').textContent = cached ? '0ms (cached)' : `${elapsedMs}ms`;
  if (uncacheBtn) {
    uncacheBtn.classList.remove('hidden');
    uncacheBtn.title = cached
      ? 'Currently showing cached results (0ms). Click to uncache profile and fetch fresh.'
      : 'Click to evict cache and pull fresh data';
  }

  const topTitleEl = document.getElementById('metric-top-title');
  const topLinkEl = document.getElementById('metric-top-link');
  if (topItem) {
    const label = topItem.title || topItem.body?.slice(0, 90) || `r/${topItem.subreddit}`;
    topTitleEl.textContent = `${topItem.score} pts — ${label}`;
    topLinkEl.href = topItem.permalink;
    topLinkEl.classList.remove('hidden');
  } else {
    topTitleEl.textContent = 'No public activity found';
    topLinkEl.classList.add('hidden');
  }

  const sortedSubs = [...subs.entries()].sort((a, b) => b[1] - a[1]);
  const topBarsEl = document.getElementById('top-subs-bars');
  const maxSubCount = sortedSubs[0]?.[1] || 1;
  topBarsEl.innerHTML = sortedSubs.slice(0, 4).map(([sub, count]) => {
    const ratio = Math.max(count / maxSubCount, 0.08);
    return `
      <div class="space-y-1">
        <div class="flex items-center justify-between text-[11px] font-mono">
          <span class="text-zinc-700 dark:text-zinc-300 truncate">r/${escapeHtml(sub)}</span>
          <span class="text-zinc-500">${count}</span>
        </div>
        <div class="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-white/5 overflow-hidden">
          <div class="bar-fill h-full rounded-full bg-rose-500/80" style="width: ${Math.round(ratio * 100)}%"></div>
        </div>
      </div>
    `;
  }).join('') || '<p class="text-xs font-mono text-zinc-500">No subreddit data</p>';

  document.getElementById('count-all').textContent = all.length;
  document.getElementById('count-posts').textContent = state.posts.length;
  document.getElementById('count-comments').textContent = state.comments.length;

  const currentSub = subredditSelect.value;
  subredditSelect.innerHTML = '<option value="">All subreddits</option>' +
    sortedSubs.map(([sub, count]) => `<option value="${escapeHtml(sub)}">r/${escapeHtml(sub)} (${count})</option>`).join('');
  if (subs.has(currentSub)) {
    subredditSelect.value = currentSub;
  }

  intelligenceGrid.classList.remove('hidden');
  renderCadenceChart(all);
  renderSentimentAnalysis(all);
  renderKeywordCloud(all);
}

function renderCadenceChart(items) {
  if (!items || !items.length) {
    cadencePeakSummary.textContent = 'No timestamp data';
    timelineChartWrap.innerHTML = '<div class="w-full text-center py-6 text-xs font-mono text-zinc-500">No activity timestamps available</div>';
    return;
  }

  const isHourly = state.cadenceView === 'hourly';

  if (isHourly) {
    const hourlyCounts = new Array(24).fill(0);
    for (const item of items) {
      if (item.created_utc) {
        const d = new Date(item.created_utc * 1000);
        hourlyCounts[d.getUTCHours()]++;
      }
    }

    let maxCount = 0;
    let peakHour = 0;
    for (let h = 0; h < 24; h++) {
      if (hourlyCounts[h] > maxCount) {
        maxCount = hourlyCounts[h];
        peakHour = h;
      }
    }

    if (maxCount > 0) {
      const nextHour = (peakHour + 1) % 24;
      const fmtH = String(peakHour).padStart(2, '0');
      const fmtNext = String(nextHour).padStart(2, '0');
      cadencePeakSummary.textContent = `Peak Cadence: ${fmtH}:00–${fmtNext}:00 UTC (${maxCount} items)`;
    } else {
      cadencePeakSummary.textContent = 'Cadence: Evenly distributed';
    }

    timelineLabels.innerHTML = `
      <span>00:00</span>
      <span>06:00</span>
      <span>12:00</span>
      <span>18:00</span>
      <span>23:00 UTC</span>
    `;

    timelineChartWrap.innerHTML = `
      <div class="w-full h-full flex items-end gap-1 px-1 pt-2">
        ${hourlyCounts.map((count, h) => {
          const ratio = maxCount > 0 ? count / maxCount : 0;
          const heightPct = Math.max(Math.round(ratio * 100), count > 0 ? 8 : 2);
          const isPeak = count === maxCount && count > 0;
          const barColor = isPeak
            ? 'bg-rose-500 dark:bg-rose-500'
            : count > 0
            ? 'bg-rose-500/60 hover:bg-rose-500 dark:bg-rose-500/40 dark:hover:bg-rose-500/70'
            : 'bg-zinc-200 dark:bg-white/5';
          const title = `${String(h).padStart(2, '0')}:00 UTC — ${count} items (${items.length ? Math.round((count / items.length) * 100) : 0}%)`;
          return `
            <div class="cadence-bar-col flex-1 h-full flex items-end group relative cursor-pointer" title="${title}">
              <div class="w-full rounded-t-xs ${barColor} transition-all duration-300" style="height: ${heightPct}%"></div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else {
    // Day of week
    const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dailyCounts = new Array(7).fill(0);
    for (const item of items) {
      if (item.created_utc) {
        const d = new Date(item.created_utc * 1000);
        dailyCounts[d.getUTCDay()]++;
      }
    }

    let maxCount = 0;
    let peakDay = 0;
    for (let d = 0; d < 7; d++) {
      if (dailyCounts[d] > maxCount) {
        maxCount = dailyCounts[d];
        peakDay = d;
      }
    }

    cadencePeakSummary.textContent = maxCount > 0
      ? `Peak Day: ${DAYS[peakDay]} (${maxCount} items)`
      : 'Cadence: Evenly distributed';

    timelineLabels.innerHTML = DAYS.map((day) => `<span>${day}</span>`).join('');

    timelineChartWrap.innerHTML = `
      <div class="w-full h-full flex items-end gap-3 px-2 pt-2">
        ${dailyCounts.map((count, d) => {
          const ratio = maxCount > 0 ? count / maxCount : 0;
          const heightPct = Math.max(Math.round(ratio * 100), count > 0 ? 8 : 2);
          const isPeak = count === maxCount && count > 0;
          const barColor = isPeak
            ? 'bg-rose-500 dark:bg-rose-500'
            : count > 0
            ? 'bg-rose-500/60 hover:bg-rose-500 dark:bg-rose-500/40 dark:hover:bg-rose-500/70'
            : 'bg-zinc-200 dark:bg-white/5';
          const title = `${DAYS[d]} — ${count} items (${items.length ? Math.round((count / items.length) * 100) : 0}%)`;
          return `
            <div class="cadence-bar-col flex-1 h-full flex items-end group relative cursor-pointer" title="${title}">
              <div class="w-full rounded-t-sm ${barColor} transition-all duration-300" style="height: ${heightPct}%"></div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }
}

function renderSentimentAnalysis(items) {
  if (!items || !items.length) {
    sentimentBadge.textContent = 'Neutral';
    sentimentPos.style.width = '33%';
    sentimentNeu.style.width = '34%';
    sentimentNeg.style.width = '33%';
    sentimentPosVal.textContent = '0% Constructive';
    sentimentNeuVal.textContent = '100% Neutral';
    sentimentNegVal.textContent = '0% Critical';
    return;
  }

  let posPoints = 0;
  let negPoints = 0;
  let neuPoints = 0;

  for (const item of items) {
    const text = `${item.title || ''} ${item.body || ''}`.toLowerCase();
    const tokens = text.match(/\b[a-z]{3,}\b/g) || [];
    let itemPos = 0;
    let itemNeg = 0;

    for (const token of tokens) {
      if (POSITIVE_LEXICON.has(token)) itemPos++;
      else if (NEGATIVE_LEXICON.has(token)) itemNeg++;
    }

    const score = Number(item.score) || 0;
    if (score < 0) itemNeg += 2;
    else if (score > 15) itemPos += 1;

    if (itemPos > itemNeg) {
      posPoints++;
    } else if (itemNeg > itemPos) {
      negPoints++;
    } else {
      neuPoints++;
    }
  }

  const total = Math.max(posPoints + neuPoints + negPoints, 1);
  const posPct = Math.round((posPoints / total) * 100);
  const negPct = Math.round((negPoints / total) * 100);
  const neuPct = Math.max(0, 100 - posPct - negPct);

  sentimentPos.style.width = `${posPct}%`;
  sentimentNeu.style.width = `${neuPct}%`;
  sentimentNeg.style.width = `${negPct}%`;

  sentimentPosVal.textContent = `${posPct}% Constructive`;
  sentimentNeuVal.textContent = `${neuPct}% Neutral`;
  sentimentNegVal.textContent = `${negPct}% Critical`;

  if (posPct >= 50) {
    sentimentBadge.textContent = 'Constructive Tone';
    sentimentBadge.className = 'px-2 py-0.5 rounded-md font-mono text-[11px] bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300';
  } else if (negPct >= 35) {
    sentimentBadge.textContent = 'Debative / Critical';
    sentimentBadge.className = 'px-2 py-0.5 rounded-md font-mono text-[11px] bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-300';
  } else {
    sentimentBadge.textContent = 'Balanced & Factual';
    sentimentBadge.className = 'px-2 py-0.5 rounded-md font-mono text-[11px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300';
  }
}

function renderKeywordCloud(items) {
  if (!items || !items.length) {
    keywordCloud.innerHTML = '<span class="text-xs font-mono text-zinc-500">No keyword data</span>';
    return;
  }

  const freq = new Map();
  for (const item of items) {
    const text = `${item.title || ''} ${item.body || ''}`.toLowerCase();
    const tokens = text.match(/\b[a-z]{3,20}\b/g) || [];
    for (const token of tokens) {
      if (!STOP_WORDS.has(token)) {
        freq.set(token, (freq.get(token) || 0) + 1);
      }
    }
  }

  const sorted = [...freq.entries()]
    .filter(([_, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  if (!sorted.length) {
    keywordCloud.innerHTML = '<span class="text-xs font-mono text-zinc-500">Few repeated keywords</span>';
    return;
  }

  keywordCloud.innerHTML = sorted.map(([word, count]) => `
    <button
      type="button"
      data-keyword="${escapeHtml(word)}"
      title="Filter by '${escapeHtml(word)}'"
      class="keyword-pill px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-white/5 hover:bg-rose-500/10 dark:hover:bg-rose-500/20 border border-zinc-200 dark:border-white/10 hover:border-rose-500/40 text-xs font-mono text-zinc-700 dark:text-zinc-300 hover:text-rose-600 dark:hover:text-rose-300 flex items-center gap-1.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60"
    >
      <span>${escapeHtml(word)}</span>
      <span class="text-[10px] text-zinc-400 dark:text-zinc-500 font-normal">(${count})</span>
    </button>
  `).join('');

  keywordCloud.querySelectorAll('.keyword-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kw = btn.dataset.keyword;
      filterInput.value = kw;
      render();
      controls.scrollIntoView({ behavior: 'smooth' });
    });
  });
}

function getFilteredItems() {
  let items = [];
  if (state.tab === 'all') items = [...state.posts, ...state.comments];
  else if (state.tab === 'posts') items = [...state.posts];
  else items = [...state.comments];

  const q = filterInput.value.trim().toLowerCase();
  const sub = subredditSelect.value;
  const nsfwMode = nsfwSelect.value;

  if (sub) {
    items = items.filter((i) => i.subreddit === sub);
  }
  if (nsfwMode === 'safe') {
    items = items.filter((i) => !i.is_nsfw);
  } else if (nsfwMode === 'nsfw') {
    items = items.filter((i) => i.is_nsfw);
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
      <div class="bg-white/90 dark:bg-zinc-900/40 border border-zinc-200 dark:border-white/10 rounded-2xl p-8 text-left">
        <p class="font-display text-base font-semibold text-zinc-900 dark:text-white">No matching activity found</p>
        <p class="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Try clearing your search filter, adjusting NSFW visibility, or checking another username.</p>
      </div>
    `;
    return;
  }

  resultsEl.innerHTML = items.map((item, idx) => {
    const isPost = item.kind === 'post';
    const isDeleted = Boolean(
      item.is_deleted ||
      item.body === '[deleted]' ||
      item.body === '[removed]' ||
      item.title === '[deleted]' ||
      item.author === '[deleted]'
    );
    const badgeClass = isPost
      ? 'bg-rose-500/10 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/25'
      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-white/10';
    const isLong = (item.body || '').length > 420;
    const isExpanded = state.expandedIds.has(item.id);
    const displayBody = isLong && !isExpanded
      ? `${escapeHtml(item.body.slice(0, 420))}...`
      : escapeHtml(item.body || '');

    return `
      <article class="card-enter bg-white/90 dark:bg-zinc-900/50 backdrop-blur-sm border border-zinc-200 dark:border-white/10 hover:border-zinc-300 dark:hover:border-white/20 shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] rounded-xl p-4 sm:p-5 transition-colors duration-200" style="--index: ${Math.min(idx, 12)}">
        <div class="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400 mb-2">
          <span class="px-2 py-0.5 rounded-md border text-[11px] uppercase tracking-wider ${badgeClass}">${item.kind}</span>
          ${isDeleted ? '<span class="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 text-[10px] uppercase font-semibold">Deleted</span>' : ''}
          ${item.is_nsfw ? '<span class="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/80 border border-rose-300 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-[10px] uppercase">NSFW</span>' : ''}
          <span class="text-zinc-800 dark:text-zinc-200 font-medium">r/${escapeHtml(item.subreddit)}</span>
          <span class="text-zinc-300 dark:text-zinc-600">/</span>
          <span>${item.score} pts</span>
          ${isPost ? `<span class="text-zinc-300 dark:text-zinc-600">/</span><span>${item.num_comments} comments</span>` : ''}
          <span class="text-zinc-300 dark:text-zinc-600">/</span>
          <span>${escapeHtml(formatDate(item.created_utc))}</span>
        </div>

        ${item.title ? `<h3 class="font-display text-base font-semibold text-zinc-900 dark:text-white leading-snug mb-1.5">${escapeHtml(item.title)}</h3>` : ''}
        ${displayBody ? `<p class="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap break-words max-w-[75ch]">${displayBody}</p>` : ''}
        ${isLong ? `
          <button type="button" data-expand="${escapeHtml(item.id)}" class="expand-btn mt-1.5 font-mono text-[11px] text-rose-600 dark:text-rose-400 hover:text-rose-500 dark:hover:text-rose-300 transition-colors">
            ${isExpanded ? 'Show less' : 'Show full text'}
          </button>
        ` : ''}

        <div class="mt-3 pt-3 border-t border-zinc-200/80 dark:border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
          <div class="flex items-center gap-4">
            <a href="${escapeHtml(item.permalink)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 hover:text-rose-500 dark:hover:text-rose-300 transition-colors">
              Open on Reddit
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M7 17 17 7M9 7h8v8" />
              </svg>
            </a>
            ${isPost && item.url && !item.url.includes('reddit.com') ? `
              <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors">
                External link
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M7 17 17 7M9 7h8v8" />
                </svg>
              </a>
            ` : ''}
          </div>

          <button type="button" data-copy-link="${escapeHtml(item.permalink)}" class="copy-btn inline-flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
            <span>Copy link</span>
          </button>
        </div>
      </article>
    `;
  }).join('');

  resultsEl.querySelectorAll('.expand-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.expand;
      if (state.expandedIds.has(id)) state.expandedIds.delete(id);
      else state.expandedIds.add(id);
      render();
    });
  });

  resultsEl.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copyLink);
        const span = btn.querySelector('span');
        span.textContent = 'Copied';
        setTimeout(() => { span.textContent = 'Copy link'; }, 1400);
      } catch {
        // clipboard unavailable
      }
    });
  });
}

async function fetchBatch({ append = false, forceFresh = false } = {}) {
  const raw = usernameInput.value.trim();
  const clean = raw.replace(/^\/?u\//i, '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!clean || clean.length < 2 || clean.length > 30) {
    showInputError('Enter a valid Reddit username (2-30 alphanumeric, _ or - characters).');
    return;
  }
  showInputError('');

  const limit = limitSelect.value;
  const params = new URLSearchParams({ username: clean, limit, type: 'all' });

  const isFresh = forceFresh;
  if (isFresh) {
    params.set('fresh', '1');
  }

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
    state.expandedIds.clear();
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
      saveRecentHandle(data.username);
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('u', data.username);
      window.history.replaceState({}, '', nextUrl);
    }
    state.sources = data.sources;

    if (data.warnings?.length) {
      renderBanner('warning', data.warnings[0]);
    }

    metricsGrid.classList.remove('hidden');
    controls.classList.remove('hidden');
    loadMoreWrap.classList.toggle('hidden', data.posts.length === 0 && data.comments.length === 0);
    updateMetricsAndSubreddits(data.elapsedMs, data.cached, data.profile);
    render();
  } catch (err) {
    renderBanner('error', err.message);
    if (!append) {
      metricsGrid.classList.add('hidden');
      intelligenceGrid.classList.add('hidden');
      resultsEl.innerHTML = `
        <div class="bg-white/90 dark:bg-zinc-900/40 border border-zinc-200 dark:border-white/10 rounded-2xl p-8 text-left">
          <p class="font-display text-base font-semibold text-zinc-900 dark:text-white">Unable to load activity</p>
          <p class="mt-1 text-sm text-zinc-600 dark:text-zinc-400">${escapeHtml(err.message)}</p>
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

uncacheBtn?.addEventListener('click', async () => {
  if (!state.username) return;
  uncacheBtn.disabled = true;
  const originalHtml = uncacheBtn.innerHTML;
  uncacheBtn.innerHTML = `
    <svg class="w-3.5 h-3.5 animate-spin text-rose-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <circle cx="12" cy="12" r="10" stroke-opacity="0.25"></circle>
      <path d="M12 2a10 10 0 0 1 10 10" stroke-linecap="round"></path>
    </svg>
    <span>Uncaching...</span>
  `;
  try {
    await fetch(`/api/cache?username=${encodeURIComponent(state.username)}`, { method: 'DELETE' }).catch(() => null);
    await fetchBatch({ append: false, forceFresh: true });
  } finally {
    uncacheBtn.disabled = false;
    uncacheBtn.innerHTML = originalHtml;
  }
});

viewHourlyBtn?.addEventListener('click', () => {
  state.cadenceView = 'hourly';
  viewHourlyBtn.classList.add('bg-white', 'dark:bg-zinc-700', 'text-zinc-900', 'dark:text-white', 'shadow-xs', 'font-medium');
  viewHourlyBtn.classList.remove('text-zinc-500', 'dark:text-zinc-400');
  viewDailyBtn.classList.remove('bg-white', 'dark:bg-zinc-700', 'text-zinc-900', 'dark:text-white', 'shadow-xs', 'font-medium');
  viewDailyBtn.classList.add('text-zinc-500', 'dark:text-zinc-400');
  renderCadenceChart([...state.posts, ...state.comments]);
});

viewDailyBtn?.addEventListener('click', () => {
  state.cadenceView = 'daily';
  viewDailyBtn.classList.add('bg-white', 'dark:bg-zinc-700', 'text-zinc-900', 'dark:text-white', 'shadow-xs', 'font-medium');
  viewDailyBtn.classList.remove('text-zinc-500', 'dark:text-zinc-400');
  viewHourlyBtn.classList.remove('bg-white', 'dark:bg-zinc-700', 'text-zinc-900', 'dark:text-white', 'shadow-xs', 'font-medium');
  viewHourlyBtn.classList.add('text-zinc-500', 'dark:text-zinc-400');
  renderCadenceChart([...state.posts, ...state.comments]);
});

document.querySelectorAll('.sample-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    usernameInput.value = btn.dataset.sample;
    fetchBatch({ append: false });
  });
});

document.querySelectorAll('.tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((b) => {
      b.classList.remove('active', 'text-zinc-900', 'dark:text-white');
      b.classList.add('text-zinc-600', 'dark:text-zinc-400');
      b.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('active', 'text-zinc-900', 'dark:text-white');
    btn.classList.remove('text-zinc-600', 'dark:text-zinc-400');
    btn.setAttribute('aria-selected', 'true');
    state.tab = btn.dataset.tab;
    render();
  });
});

[filterInput, subredditSelect, nsfwSelect, sortSelect].forEach((el) => {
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
  downloadFile(`redpull-${state.username || 'user'}.json`, JSON.stringify(items, null, 2), 'application/json');
});

exportCsvBtn.addEventListener('click', () => {
  const items = getFilteredItems();
  const cols = ['kind', 'id', 'subreddit', 'score', 'created_utc', 'title', 'body', 'permalink', 'is_deleted'];
  const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    cols.join(','),
    ...items.map((item) => cols.map((c) => csvEscape(item[c])).join(',')),
  ];
  downloadFile(`redpull-${state.username || 'user'}.csv`, lines.join('\n'), 'text/csv');
});

exportMdBtn.addEventListener('click', () => {
  const items = getFilteredItems();
  const md = [
    `# Reddit Activity for u/${state.username || 'user'}`,
    '',
    ...items.map((item) => {
      const heading = item.title ? `## ${item.title}` : `## Comment in r/${item.subreddit}`;
      const statusSuffix = item.is_deleted ? ' | **Status:** DELETED' : '';
      return [
        heading,
        `- **Type:** ${item.kind} | **Subreddit:** r/${item.subreddit} | **Score:** ${item.score} | **Date:** ${formatDate(item.created_utc)}${statusSuffix}`,
        `- **Link:** ${item.permalink}`,
        item.body ? `\n${item.body}\n` : '',
      ].join('\n');
    }),
  ].join('\n');
  downloadFile(`redpull-${state.username || 'user'}.md`, md, 'text/markdown');
});

// Theme toggle (dark default, persisted in localStorage)
themeToggleBtn?.addEventListener('click', () => {
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem('redpull_theme', isDark ? 'dark' : 'light');
});

// Initialize recent handles + auto-pull if ?u= is present
renderRecentHandles();
clearRecentBtn?.addEventListener('click', () => {
  localStorage.removeItem(HISTORY_KEY);
  renderRecentHandles();
});
const initialUser = new URLSearchParams(window.location.search).get('u');
if (initialUser) {
  usernameInput.value = initialUser;
  fetchBatch({ append: false });
}

// Back-to-top button driven by IntersectionObserver (no scroll listener)
const scrollTopBtn = document.getElementById('scroll-top-btn');
const topSentinel = document.getElementById('top-sentinel');
if (scrollTopBtn && topSentinel) {
  const observer = new IntersectionObserver(
    ([entry]) => {
      const show = !entry.isIntersecting;
      scrollTopBtn.classList.toggle('opacity-0', !show);
      scrollTopBtn.classList.toggle('translate-y-4', !show);
      scrollTopBtn.classList.toggle('pointer-events-none', !show);
      scrollTopBtn.classList.toggle('opacity-100', show);
      scrollTopBtn.classList.toggle('translate-y-0', show);
    },
    { threshold: 0 }
  );
  observer.observe(topSentinel);

  scrollTopBtn.addEventListener('click', () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  });
}
