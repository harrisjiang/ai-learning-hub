const STORAGE_KEY = 'ai_mastery_hub_progress_v1';
const NOTES_KEY = 'ai_mastery_hub_notes_v1';
const MISSIONS_KEY = 'ai_mastery_hub_missions_v1';
const RESOURCES_KEY = 'ai_mastery_hub_resources_v1';
const THEME_KEY = 'ai_mastery_hub_theme_v1';

const state = {
  plan: null,
  dailyData: null,
  selectedDate: null,
  completedDays: new Set(),
  completedResources: {},
  missionsDone: {},
  notesByDate: {},
  roadmapFilter: 'all',
  platformFilter: 'all',
  resourceStatusFilter: 'all',
  resourceSearch: '',
  timer: {
    totalSeconds: 40 * 60,
    remainingSeconds: 40 * 60,
    running: false,
    intervalId: null,
    label: '40m 输入精读',
  },
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

/* ---------- Toast ---------- */
let toastTimeout = null;
function showToast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.add('hidden'), 2600);
}

/* ---------- Confetti Burst ---------- */
function fireConfetti() {
  const canvas = $('#confetti-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ['#818CF8', '#34D399', '#FBBF24', '#FB7185', '#38BDF8'];
  const particles = Array.from({ length: 55 }, () => ({
    x: window.innerWidth * (0.3 + Math.random() * 0.4),
    y: window.innerHeight * 0.42,
    vx: (Math.random() - 0.5) * 11,
    vy: -Math.random() * 10 - 3,
    size: Math.random() * 6 + 3,
    color: colors[Math.floor(Math.random() * colors.length)],
    alpha: 1,
    rot: Math.random() * Math.PI,
  }));
  let frame = 0;
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.32;
      p.alpha -= 0.018;
      p.rot += 0.12;
      if (p.alpha > 0) {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      }
    });
    if (++frame < 75) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(tick);
}

/* ---------- Persistence ---------- */
function loadLocalState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (Array.isArray(saved.completedDays)) {
      state.completedDays = new Set(saved.completedDays.map(Number).filter((d) => d >= 1 && d <= 60));
    }
    state.completedResources = JSON.parse(localStorage.getItem(RESOURCES_KEY) || '{}');
    state.missionsDone = JSON.parse(localStorage.getItem(MISSIONS_KEY) || '{}');
    state.notesByDate = JSON.parse(localStorage.getItem(NOTES_KEY) || '{}');
  } catch {
    state.completedDays = new Set();
    state.completedResources = {};
  }
}

function saveLocalState() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      completedDays: Array.from(state.completedDays).sort((a, b) => a - b),
      updatedAt: new Date().toISOString(),
    })
  );
  localStorage.setItem(RESOURCES_KEY, JSON.stringify(state.completedResources));
  localStorage.setItem(MISSIONS_KEY, JSON.stringify(state.missionsDone));
  localStorage.setItem(NOTES_KEY, JSON.stringify(state.notesByDate));
}

/* ---------- Theme ---------- */
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  $('#theme-toggle').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
  });
}

/* ---------- Data Loading (Dynamic Fetch) ---------- */
async function fetchJSON(path, bust = false) {
  const url = bust ? `${path}?t=${Date.now()}` : path;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function loadAllData(bust = false) {
  const [plan, daily, serverProgress] = await Promise.all([
    fetchJSON('./data/plan.json', bust),
    fetchJSON('./data/daily-updates.json', bust),
    fetchJSON('./progress.json', bust).catch(() => null),
  ]);
  state.plan = plan;
  state.dailyData = daily;
  if (!state.selectedDate && daily.entries?.length) {
    state.selectedDate = daily.latestDate || daily.entries[0].date;
  }
  if (serverProgress?.completed_days?.length && state.completedDays.size === 0) {
    serverProgress.completed_days.forEach((d) => state.completedDays.add(Number(d)));
    saveLocalState();
  }
}

/* ---------- Helpers ---------- */
function getDayMeta(dayNum) {
  for (const w of state.plan.weeks) {
    for (const t of w.tasks) {
      const start = t.days[0];
      const end = t.days[t.days.length - 1];
      if (dayNum >= start && dayNum <= end) {
        return { week: w.week, phase: w.phase, track: w.track, taskTitle: t.title, isMilestone: dayNum % 7 === 0 || dayNum === 60 };
      }
    }
  }
  return { week: 8, phase: '第四阶段', track: 'coding', taskTitle: '综合作品集与答辩', isMilestone: dayNum === 60 };
}

function calcStreak() {
  const sorted = Array.from(state.completedDays).sort((a, b) => a - b);
  if (!sorted.length) return 0;
  let best = 1;
  let cur = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === sorted[i - 1] + 1) {
      cur++;
      if (cur > best) best = cur;
    } else {
      cur = 1;
    }
  }
  return cur;
}

function expandTaskDays(daysArr) {
  if (daysArr.length === 1) return [daysArr[0]];
  const out = [];
  for (let d = daysArr[0]; d <= daysArr[daysArr.length - 1]; d++) out.push(d);
  return out;
}

function toggleDay(dayNum, silent = false) {
  if (state.completedDays.has(dayNum)) {
    state.completedDays.delete(dayNum);
    if (!silent) showToast(`已取消 Day ${dayNum} 打卡`);
  } else {
    state.completedDays.add(dayNum);
    if (!silent) {
      fireConfetti();
      showToast(`🎉 Day ${dayNum} 打卡成功！累计 +2 小时`);
    }
  }
  saveLocalState();
  renderProgressUI();
  renderRoadmap();
  renderHeatmap();
}

/* ---------- Renderers ---------- */
function renderHeroTracks() {
  const wrap = $('#hero-tracks');
  wrap.innerHTML = state.plan.tracks
    .map(
      (t) => `
      <span class="track-chip">
        <i class="track-dot" style="background:${t.color}"></i>
        <span>${t.name} · ${t.weight}%</span>
      </span>`
    )
    .join('');
}

function renderProgressUI() {
  const doneCount = state.completedDays.size;
  const totalDays = state.plan.meta.totalDays;
  const pct = Math.round((doneCount / totalDays) * 100);
  const hours = doneCount * state.plan.meta.dailyHours;
  const streak = calcStreak();

  // SVG Ring (r=58 => C ≈ 364.4)
  const circumference = 2 * Math.PI * 58;
  $('#overall-ring').style.strokeDashoffset = circumference * (1 - pct / 100);
  $('#overall-percent').textContent = `${pct}%`;
  $('#overall-days-sub').textContent = `${doneCount} / ${totalDays} 天`;
  $('#kpi-hours').textContent = hours;
  $('#streak-badge').textContent = `🔥 连续 ${streak} 天`;

  // Active Week
  let nextDay = 1;
  while (nextDay <= 60 && state.completedDays.has(nextDay)) nextDay++;
  if (nextDay > 60) nextDay = 60;
  const nextMeta = getDayMeta(nextDay);
  const weekObj = state.plan.weeks.find((w) => w.week === nextMeta.week);
  $('#kpi-week').textContent = `Week ${nextMeta.week} · ${weekObj.phase.split('·')[1]?.trim() || ''}`;

  // Check-in select
  const sel = $('#checkin-day-select');
  if (!sel.options.length) {
    for (let d = 1; d <= 60; d++) {
      const m = getDayMeta(d);
      const opt = document.createElement('option');
      opt.value = d;
      opt.textContent = `Day ${d} (W${m.week}) · ${m.taskTitle.slice(0, 14)}`;
      sel.appendChild(opt);
    }
  }
  sel.value = String(nextDay);
  updateCheckinButtonText();

  // Track Progress Bars
  const trackWrap = $('#track-progress-list');
  trackWrap.innerHTML = state.plan.tracks
    .map((t) => {
      const trackWeeks = state.plan.weeks.filter((w) => t.weeks.includes(w.week));
      const allDays = trackWeeks.flatMap((w) => w.tasks.flatMap((tk) => expandTaskDays(tk.days)));
      const uniqDays = [...new Set(allDays)];
      const trackDone = uniqDays.filter((d) => state.completedDays.has(d)).length;
      const trackPct = uniqDays.length ? Math.round((trackDone / uniqDays.length) * 100) : 0;
      return `
        <div class="track-bar-item">
          <div class="row">
            <strong>${t.name}</strong>
            <span class="mono-muted">${trackDone}/${uniqDays.length}天 (${trackPct}%)</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${trackPct}%; background:${t.color}"></div>
          </div>
        </div>`;
    })
    .join('');

  // Milestones count
  const completedWeeks = state.plan.weeks.filter((w) => {
    const days = [...new Set(w.tasks.flatMap((t) => expandTaskDays(t.days)))];
    return days.every((d) => state.completedDays.has(d));
  }).length;
  $('#milestone-summary').innerHTML = `已完成周里程碑：<strong>${completedWeeks} / 8 周</strong> · 下一步建议打卡 <strong>Day ${nextDay}</strong>（${nextMeta.taskTitle}）`;
}

function updateCheckinButtonText() {
  const day = Number($('#checkin-day-select').value);
  const btn = $('#quick-checkin-btn');
  if (state.completedDays.has(day)) {
    btn.innerHTML = `<span>↩ 取消 Day ${day} 打卡</span>`;
    btn.classList.remove('btn-success');
    btn.classList.add('btn-secondary');
  } else {
    btn.innerHTML = `<span>✓ 标记 Day ${day} 已完成（+2h）</span>`;
    btn.classList.add('btn-success');
    btn.classList.remove('btn-secondary');
  }
}

function renderDailyBrief() {
  const data = state.dailyData;
  const updated = new Date(data.lastUpdated);
  $('#daily-updated-at').textContent = `最近同步：${updated.toLocaleString('zh-CN', { hour12: false })}`;

  const pills = $('#daily-date-pills');
  pills.innerHTML = data.entries
    .map(
      (e) =>
        `<button class="date-pill ${e.date === state.selectedDate ? 'active' : ''}" data-date="${e.date}">${e.date}</button>`
    )
    .join('');

  pills.querySelectorAll('.date-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedDate = btn.dataset.date;
      renderDailyBrief();
    });
  });

  const entry = data.entries.find((e) => e.date === state.selectedDate) || data.entries[0];
  $('#daily-badge').textContent = entry.badge || `Day ${entry.dayNumber}`;
  $('#daily-headline').textContent = entry.headline;

  const nbMap = Object.fromEntries(state.plan.notebooks.map((n) => [n.code, n]));
  const focusNb = nbMap[entry.focusNotebook] || state.plan.notebooks[0];
  const mLinks = entry.missionLinks || {};
  const blocks = [
    { key: 'input40', label: '0:00 – 0:40 · 40分钟输入精读', text: entry.mission.input40, url: mLinks.input40?.url || focusNb.url, linkLabel: mLinks.input40?.label || `打开 ${focusNb.code}` },
    { key: 'practice60', label: '0:40 – 1:40 · 60分钟动手实战', text: entry.mission.practice60, url: mLinks.practice60?.url || focusNb.url, linkLabel: mLinks.practice60?.label || `打开 ${focusNb.code}` },
    { key: 'review20', label: '1:40 – 2:00 · 20分钟复盘沉淀', text: entry.mission.review20, url: mLinks.review20?.url || focusNb.url, linkLabel: mLinks.review20?.label || `打开 ${focusNb.code}` },
  ];
  const dayMissions = state.missionsDone[entry.date] || {};
  $('#mission-blocks').innerHTML = blocks
    .map((b) => {
      const done = Boolean(dayMissions[b.key]);
      return `
        <div class="mission-item ${done ? 'done' : ''}">
          <button type="button" class="mission-check" data-mkey="${b.key}" aria-label="标记完成：${b.label}" title="点击复选框标记完成">${done ? '✓' : ''}</button>
          <a class="mission-body" href="${b.url}" target="_blank" rel="noopener noreferrer">
            <div class="mission-head-line">
              <span class="mission-tag">${b.label}</span>
              <span class="item-link-hint">${b.linkLabel} ↗</span>
            </div>
            <div class="mission-text">${b.text}</div>
          </a>
        </div>`;
    })
    .join('');

  $$('#mission-blocks .mission-check').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const k = btn.dataset.mkey;
      state.missionsDone[entry.date] = state.missionsDone[entry.date] || {};
      const next = !state.missionsDone[entry.date][k];
      state.missionsDone[entry.date][k] = next;
      if (next) showToast('✅ 已完成本阶段任务');
      saveLocalState();
      renderDailyBrief();
    });
  });

  $('#daily-news-grid').innerHTML = entry.news
    .map(
      (n) => `
      <a class="news-card" href="${n.url}" target="_blank" rel="noopener noreferrer">
        <span class="news-tag ${n.track}">${n.tag} ↗</span>
        <span class="news-title">${n.title}</span>
        <p class="news-summary">${n.summary}</p>
      </a>`
    )
    .join('');

  $('#daily-tips-box').innerHTML = `
    <strong>💡 今日教练提示</strong>
    <ul>${entry.studyTips.map((t) => `<li>${t}</li>`).join('')}</ul>
  `;

  // Sync note textarea for selectedDate
  const noteEl = $('#daily-note-input');
  noteEl.value = state.notesByDate[entry.date] || '';
}

function renderHeatmap() {
  const grid = $('#heatmap-grid');
  grid.innerHTML = '';
  for (let d = 1; d <= 60; d++) {
    const meta = getDayMeta(d);
    const done = state.completedDays.has(d);
    const btn = document.createElement('button');
    btn.className = `day-cell ${done ? 'done' : ''} ${meta.isMilestone ? 'milestone' : ''}`;
    btn.textContent = d;
    btn.title = `Day ${d} · Week ${meta.week} · ${meta.taskTitle}`;
    btn.addEventListener('mouseenter', () => {
      $('#heatmap-detail').innerHTML = `<strong>Day ${d}（Week ${meta.week} · ${meta.phase}）</strong>：${meta.taskTitle} — 状态：${done ? '✅ 已完成 (+2h)' : '⏳ 待学习'}`;
    });
    btn.addEventListener('click', () => toggleDay(d));
    grid.appendChild(btn);
  }
}

function renderRoadmap() {
  const grid = $('#roadmap-grid');
  const nbMap = Object.fromEntries(state.plan.notebooks.map((n) => [n.code, n]));
  const weeks =
    state.roadmapFilter === 'all'
      ? state.plan.weeks
      : state.plan.weeks.filter((w) => w.track === state.roadmapFilter);

  grid.innerHTML = weeks
    .map((w) => {
      const weekDays = [...new Set(w.tasks.flatMap((t) => expandTaskDays(t.days)))];
      const doneCount = weekDays.filter((d) => state.completedDays.has(d)).length;
      const pct = Math.round((doneCount / weekDays.length) * 100);

      const tasksHtml = w.tasks
        .map((t, idx) => {
          const days = expandTaskDays(t.days);
          const allDone = days.every((d) => state.completedDays.has(d));
          const fallbackNb = nbMap[w.notebooks[0]];
          const taskUrl = t.link || fallbackNb?.url || '#notebooks';
          const linkLabel = t.linkLabel || (fallbackNb ? `打开 ${fallbackNb.code}` : '查看资料');
          return `
            <div class="task-row ${allDone ? 'done' : ''}">
              <button type="button" class="task-check" data-week="${w.week}" data-tidx="${idx}" aria-label="标记完成：${t.title}" title="点击复选框标记完成">${allDone ? '✓' : ''}</button>
              <a class="task-body" href="${taskUrl}" target="_blank" rel="noopener noreferrer">
                <div class="task-head-line">
                  <span class="task-day-tag">${t.label}</span>
                  <span class="item-link-hint">${linkLabel} ↗</span>
                </div>
                <span class="task-title">${t.title}</span>
                <p class="task-detail">${t.detail}</p>
              </a>
            </div>`;
        })
        .join('');

      const nbLinksHtml = w.notebooks
        .map((code) => {
          const nb = nbMap[code];
          return nb
            ? `<a class="nb-chip" href="${nb.url}" target="_blank" rel="noopener noreferrer">${nb.code} · ${nb.title.slice(0, 12)} ↗</a>`
            : '';
        })
        .join('');

      return `
        <article class="week-card glass spotlight">
          <div class="week-top">
            <div>
              <span class="week-badge ${w.track}">WEEK ${w.week} · ${w.phase}</span>
              <h3 class="week-title">${w.title}</h3>
            </div>
            <span class="week-pct">${pct}%</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%; background:var(--indigo)"></div></div>
          <div class="week-nb-links">${nbLinksHtml}</div>
          <div class="task-list">${tasksHtml}</div>
          <div class="milestone-bar"><strong>🏆 本周交付物：</strong>${w.milestone}</div>
        </article>`;
    })
    .join('');

  grid.querySelectorAll('.task-check').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const w = state.plan.weeks.find((wk) => wk.week === Number(btn.dataset.week));
      const days = expandTaskDays(w.tasks[Number(btn.dataset.tidx)].days);
      const allDone = days.every((d) => state.completedDays.has(d));
      days.forEach((d) => {
        if (allDone) state.completedDays.delete(d);
        else state.completedDays.add(d);
      });
      if (!allDone) {
        fireConfetti();
        showToast(`✅ 已完成 ${w.tasks[Number(btn.dataset.tidx)].label} 任务组！`);
      } else {
        showToast(`↩ 已取消 ${w.tasks[Number(btn.dataset.tidx)].label} 完成状态`);
      }
      saveLocalState();
      renderProgressUI();
      renderHeatmap();
      renderRoadmap();
    });
  });

  attachSpotlightListeners();
}

function renderNotebooks() {
  $('#notebooks-grid').innerHTML = state.plan.notebooks
    .map(
      (nb) => `
      <a class="nb-card glass spotlight" href="${nb.url}" target="_blank" rel="noopener noreferrer">
        <div class="nb-top">
          <span class="nb-code">${nb.code} · ${nb.category}</span>
          <span class="nb-count">${nb.sources} 篇来源</span>
        </div>
        <h3 class="nb-title">${nb.title}</h3>
        <p class="nb-desc">${nb.description}</p>
        <div class="nb-foot">
          <span>${nb.artifacts.length ? nb.artifacts.join(' · ') : 'Deep Research 专题'}</span>
          <span>进入笔记本 ↗</span>
        </div>
      </a>`
    )
    .join('');
}

function formatShortTime(isoStr) {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    return d.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  } catch {
    return '';
  }
}

function buildAllResources() {
  const res = state.plan.resources;
  const all = [];
  res.youtube.forEach((v) =>
    all.push({
      id: `youtube::${v.url}`,
      platform: 'youtube',
      title: v.title,
      url: v.url,
      searchBlob: `${v.title} ${v.channel} ${v.tool} ${v.summary}`.toLowerCase(),
      badgesHtml: `<span class="res-badge yt">YouTube</span><span class="res-badge verified">✅ ${v.publishDate} · ${v.viewsLabel}</span>`,
      meta: `${v.channel} · ${v.tool}`,
      summary: v.summary,
      linkText: '观看原视频 ↗',
    })
  );
  res.bilibili.forEach((v) =>
    all.push({
      id: `bilibili::${v.url}`,
      platform: 'bilibili',
      title: v.title,
      url: v.url,
      searchBlob: `${v.title} ${v.tag} ${v.bvid} ${v.summary}`.toLowerCase(),
      badgesHtml: `<span class="res-badge bili">Bilibili</span><span class="res-badge">${v.tag}</span>`,
      meta: v.bvid,
      summary: v.summary,
      linkText: '前往 B 站打开 ↗',
    })
  );
  res.blogs.forEach((b) =>
    all.push({
      id: `blogs::${b.url}`,
      platform: 'blogs',
      title: b.title,
      url: b.url,
      searchBlob: `${b.title} ${b.org} ${b.tag} ${b.summary}`.toLowerCase(),
      badgesHtml: `<span class="res-badge blog">${b.org}</span><span class="res-badge">${b.tag}</span>`,
      meta: b.org,
      summary: b.summary,
      linkText: '阅读官方更新 ↗',
    })
  );
  res.x.forEach((x) =>
    all.push({
      id: `x::${x.url}`,
      platform: 'x',
      title: x.title,
      url: x.url,
      searchBlob: `${x.title} ${x.handle} ${x.tag} ${x.summary}`.toLowerCase(),
      badgesHtml: `<span class="res-badge">X / Twitter</span><span class="res-badge">${x.tag}</span>`,
      meta: x.handle,
      summary: x.summary,
      linkText: '打开 X 查看最新动态 ↗',
    })
  );
  res.wechat.forEach((w) =>
    all.push({
      id: `wechat::${w.title}`,
      platform: 'wechat',
      title: `搜一搜：${w.title}`,
      copyKeyword: w.title,
      url: null,
      searchBlob: `${w.title} ${w.category} ${w.accounts} ${w.tip}`.toLowerCase(),
      badgesHtml: `<span class="res-badge wx">微信公众号</span><span class="res-badge">${w.category}</span>`,
      meta: `推荐号：${w.accounts}`,
      summary: w.tip,
    })
  );
  return all;
}

function toggleResourceDone(resId, title) {
  if (state.completedResources[resId]) {
    delete state.completedResources[resId];
    showToast(`↩ 已移回未完成：${title.slice(0, 18)}`);
  } else {
    state.completedResources[resId] = { completedAt: new Date().toISOString() };
    fireConfetti();
    showToast(`✅ 已记录完成：${title.slice(0, 18)}`);
  }
  saveLocalState();
  renderResources();
}

function renderResources() {
  const q = state.resourceSearch.trim().toLowerCase();
  const pf = state.platformFilter;
  const sf = state.resourceStatusFilter;
  const notice = $('#resource-notice');

  if (pf === 'bilibili') {
    notice.classList.remove('hidden');
    notice.innerHTML = '⚠️ <strong>透明说明</strong>：因 B 站接口对脚本启用了 412 风控拦截，无法自动直读实时播放量；点击下方召回链接或「按最多播放排序」入口即可直接在 B 站确认近 6 个月 1 万+ 播放视频。遇到好视频可发给 Antigravity 用 Get笔记一键转存到 NotebookLM。';
  } else if (pf === 'wechat') {
    notice.classList.remove('hidden');
    notice.innerHTML = '💡 <strong>微信公众号一键入库提示</strong>：公众号属于封闭生态，下方提供精选方向与精准搜一搜关键词（点击一键复制）；找到好文章后把 <code>mp.weixin.qq.com</code> 链接发给 Antigravity，即可通过 <code>weixin-reader</code> MCP 自动抓取入库 NotebookLM。';
  } else {
    notice.classList.add('hidden');
  }

  const allItems = buildAllResources();
  const platformScoped = pf === 'all' ? allItems : allItems.filter((it) => it.platform === pf);
  const searched = q ? platformScoped.filter((it) => it.searchBlob.includes(q)) : platformScoped;

  const doneCount = searched.filter((it) => Boolean(state.completedResources[it.id])).length;
  const totalCount = searched.length;
  const todoCount = totalCount - doneCount;
  const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;

  $('#res-count-all').textContent = totalCount;
  $('#res-count-todo').textContent = todoCount;
  $('#res-count-done').textContent = doneCount;
  $('#res-progress-text').textContent = `${doneCount} / ${totalCount} (${pct}%)`;
  $('#res-progress-bar').style.width = `${pct}%`;

  const visible = searched.filter((it) => {
    const isDone = Boolean(state.completedResources[it.id]);
    if (sf === 'done') return isDone;
    if (sf === 'todo') return !isDone;
    return true;
  });

  if (!visible.length) {
    const emptyMsg =
      sf === 'done'
        ? '当前筛选下还没有标记已完成的资源，点击资源卡片左侧复选框即可记录！'
        : sf === 'todo'
        ? '🎉 太棒了！当前筛选下的全部资源均已学习完成！'
        : `未找到匹配 “${state.resourceSearch}” 的资源，请更换关键词。`;
    $('#resources-grid').innerHTML = `<div class="glass" style="padding:28px;grid-column:1/-1;text-align:center;color:var(--text-secondary)">${emptyMsg}</div>`;
    return;
  }

  $('#resources-grid').innerHTML = visible
    .map((it) => {
      const rec = state.completedResources[it.id];
      const isDone = Boolean(rec);
      const doneStamp = isDone ? `<span class="res-done-time">✓ 完成于 ${formatShortTime(rec.completedAt)}</span>` : '';
      const bodyInner = `
        <div class="res-badges">${it.badgesHtml}</div>
        <h3 class="res-title">${it.title}</h3>
        <span class="res-meta">${it.meta}</span>
        <p class="res-summary">${it.summary}</p>
        ${doneStamp}
        ${it.url ? `<span class="res-link">${it.linkText}</span>` : `<button type="button" class="copy-btn" data-copy="${it.copyKeyword}">复制搜一搜关键词</button>`}
      `;
      const bodyTag = it.url
        ? `<a class="res-body" href="${it.url}" target="_blank" rel="noopener noreferrer">${bodyInner}</a>`
        : `<div class="res-body">${bodyInner}</div>`;
      return `
        <article class="res-card glass spotlight ${isDone ? 'done' : ''}">
          <button type="button" class="res-check" data-resid="${encodeURIComponent(it.id)}" data-title="${encodeURIComponent(it.title)}" aria-label="标记完成：${it.title}" title="点击复选框标记已完成/未完成">${isDone ? '✓' : ''}</button>
          ${bodyTag}
        </article>`;
    })
    .join('');

  $$('#resources-grid .res-check').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleResourceDone(decodeURIComponent(btn.dataset.resid), decodeURIComponent(btn.dataset.title));
    });
  });

  $$('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        showToast(`📋 已复制关键词：${btn.dataset.copy}`);
      } catch {
        showToast('请手动复制关键词');
      }
    });
  });

  attachSpotlightListeners();
}

/* ---------- Focus Timer ---------- */
function playSoftChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + i * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.6);
    });
  } catch { /* ignore audio policy */ }
}

function updateTimerView() {
  const m = String(Math.floor(state.timer.remainingSeconds / 60)).padStart(2, '0');
  const s = String(state.timer.remainingSeconds % 60).padStart(2, '0');
  $('#timer-display').textContent = `${m}:${s}`;
  const C = 2 * Math.PI * 76;
  const ratio = state.timer.remainingSeconds / state.timer.totalSeconds;
  $('#timer-ring').style.strokeDashoffset = C * (1 - ratio);
  $('#timer-mode-label').textContent = state.timer.label;
}

function initTimer() {
  $$('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.preset-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      stopTimer();
      const mins = Number(btn.dataset.mins);
      state.timer.totalSeconds = mins * 60;
      state.timer.remainingSeconds = mins * 60;
      state.timer.label = btn.dataset.label;
      $('#timer-state').textContent = '准备就绪';
      updateTimerView();
    });
  });

  $('#timer-toggle-btn').addEventListener('click', () => {
    if (state.timer.running) {
      stopTimer();
      $('#timer-state').textContent = '已暂停';
    } else {
      state.timer.running = true;
      $('#timer-toggle-btn').textContent = '暂停专注';
      $('#timer-state').textContent = '专注进行中...';
      state.timer.intervalId = setInterval(() => {
        state.timer.remainingSeconds--;
        if (state.timer.remainingSeconds <= 0) {
          state.timer.remainingSeconds = 0;
          updateTimerView();
          stopTimer();
          $('#timer-state').textContent = '🎉 本阶段完成！';
          playSoftChime();
          fireConfetti();
          showToast(`🎉 完成 ${state.timer.label}！`);
          return;
        }
        updateTimerView();
      }, 1000);
    }
  });

  $('#timer-reset-btn').addEventListener('click', () => {
    stopTimer();
    state.timer.remainingSeconds = state.timer.totalSeconds;
    $('#timer-state').textContent = '准备就绪';
    updateTimerView();
  });

  updateTimerView();
}

function stopTimer() {
  state.timer.running = false;
  clearInterval(state.timer.intervalId);
  $('#timer-toggle-btn').textContent = '开始专注';
}

/* ---------- Command Palette (⌘K) ---------- */
function buildSearchIndex() {
  const list = [];
  state.plan.notebooks.forEach((n) =>
    list.push({ title: `${n.code} ${n.title}`, meta: `NotebookLM · ${n.sources}篇`, url: n.url })
  );
  state.plan.resources.youtube.forEach((v) =>
    list.push({ title: v.title, meta: `YouTube · ${v.viewsLabel}`, url: v.url })
  );
  state.plan.resources.blogs.forEach((b) =>
    list.push({ title: b.title, meta: `官方 Blog · ${b.org}`, url: b.url })
  );
  state.plan.resources.bilibili.forEach((b) =>
    list.push({ title: b.title, meta: `Bilibili · ${b.tag}`, url: b.url })
  );
  state.plan.resources.x.forEach((x) =>
    list.push({ title: x.title, meta: `X · ${x.handle}`, url: x.url })
  );
  state.plan.weeks.forEach((w) =>
    list.push({ title: `Week ${w.week}: ${w.title}`, meta: w.phase, anchor: '#roadmap' })
  );
  return list;
}

function initCommandPalette() {
  const modal = $('#cmdk-modal');
  const input = $('#cmdk-input');
  const results = $('#cmdk-results');

  function renderCmdk(q = '') {
    const idx = buildSearchIndex();
    const filtered = q
      ? idx.filter((i) => `${i.title} ${i.meta}`.toLowerCase().includes(q.toLowerCase()))
      : idx.slice(0, 10);
    results.innerHTML = filtered
      .slice(0, 14)
      .map(
        (item, i) => `
        <div class="cmdk-item" data-i="${i}">
          <span>${item.title}</span>
          <small>${item.meta} ${item.url ? '↗' : '↓'}</small>
        </div>`
      )
      .join('');
    results.querySelectorAll('.cmdk-item').forEach((el) => {
      el.addEventListener('click', () => {
        const it = filtered[Number(el.dataset.i)];
        closeModal();
        if (it.url) window.open(it.url, '_blank', 'noopener,noreferrer');
        else if (it.anchor) document.querySelector(it.anchor)?.scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  function openModal() {
    modal.classList.remove('hidden');
    input.value = '';
    renderCmdk('');
    setTimeout(() => input.focus(), 30);
  }
  function closeModal() {
    modal.classList.add('hidden');
  }

  $('#cmdk-btn').addEventListener('click', openModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  input.addEventListener('input', () => renderCmdk(input.value));
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      modal.classList.contains('hidden') ? openModal() : closeModal();
    } else if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
      closeModal();
    }
  });
}

/* ---------- Spotlight Hover & Scroll Reveal ---------- */
function attachSpotlightListeners() {
  $$('.spotlight').forEach((el) => {
    if (el.dataset.spotBound) return;
    el.dataset.spotBound = '1';
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}

function initScrollReveal() {
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('visible');
          obs.unobserve(en.target);
        }
      });
    },
    { threshold: 0.08 }
  );
  $$('.reveal').forEach((el) => obs.observe(el));
}

/* ---------- Export / Import JSON ---------- */
function initProgressIO() {
  $('#export-progress-btn').addEventListener('click', () => {
    const completed = Array.from(state.completedDays).sort((a, b) => a - b);
    const payload = {
      plan_start_date: state.plan.meta.startDate,
      plan_end_date: state.plan.meta.endDate,
      daily_hours: state.plan.meta.dailyHours,
      current_day: completed.length ? Math.max(...completed) : 0,
      completed_days: completed,
      completed_resources: state.completedResources,
      notes_by_date: state.notesByDate,
      exported_at: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'progress.json';
    a.click();
    showToast('📦 已导出 progress.json');
  });

  $('#import-progress-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const days = data.completed_days || data.completedDays || [];
      state.completedDays = new Set(days.map(Number).filter((d) => d >= 1 && d <= 60));
      if (data.completed_resources && typeof data.completed_resources === 'object') {
        state.completedResources = { ...state.completedResources, ...data.completed_resources };
      }
      if (data.notes_by_date) state.notesByDate = { ...state.notesByDate, ...data.notes_by_date };
      saveLocalState();
      renderProgressUI();
      renderHeatmap();
      renderRoadmap();
      renderDailyBrief();
      renderResources();
      showToast(`✅ 已导入 ${state.completedDays.size} 天进度与 ${Object.keys(state.completedResources).length} 项资源记录`);
    } catch {
      showToast('❌ JSON 格式无效，导入失败');
    }
    e.target.value = '';
  });
}

/* ---------- Bind UI Events ---------- */
function bindEvents() {
  $('#checkin-day-select').addEventListener('change', updateCheckinButtonText);
  $('#quick-checkin-btn').addEventListener('click', () => {
    toggleDay(Number($('#checkin-day-select').value));
  });

  $('#daily-note-input').addEventListener('input', (e) => {
    if (!state.selectedDate) return;
    state.notesByDate[state.selectedDate] = e.target.value;
    saveLocalState();
  });

  $$('#roadmap-filters .filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('#roadmap-filters .filter-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.roadmapFilter = btn.dataset.track;
      renderRoadmap();
    });
  });

  $$('#platform-tabs .platform-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('#platform-tabs .platform-tab').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.platformFilter = btn.dataset.platform;
      renderResources();
    });
  });

  $$('#resource-status-filters .status-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('#resource-status-filters .status-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.resourceStatusFilter = btn.dataset.status;
      renderResources();
    });
  });

  $('#clear-res-done-btn').addEventListener('click', () => {
    const count = Object.keys(state.completedResources).length;
    if (!count) {
      showToast('当前暂无已完成资源记录');
      return;
    }
    if (window.confirm(`确认清空全部 ${count} 条精选资源的已完成记录吗？`)) {
      state.completedResources = {};
      saveLocalState();
      renderResources();
      showToast('已重置全部资源完成状态');
    }
  });

  $('#resource-search').addEventListener('input', (e) => {
    state.resourceSearch = e.target.value;
    renderResources();
  });

  $('#refresh-data-btn').addEventListener('click', async () => {
    const btn = $('#refresh-data-btn');
    btn.classList.add('spinning');
    try {
      await loadAllData(true);
      renderDailyBrief();
      renderProgressUI();
      showToast('✨ 已拉取最新每日学习数据');
    } catch {
      showToast('刷新失败，请检查网络连接');
    } finally {
      setTimeout(() => btn.classList.remove('spinning'), 450);
    }
  });
}

/* ---------- Bootstrap ---------- */
async function init() {
  initTheme();
  loadLocalState();
  try {
    await loadAllData(false);
    renderHeroTracks();
    renderProgressUI();
    renderDailyBrief();
    renderHeatmap();
    renderRoadmap();
    renderNotebooks();
    renderResources();
    initTimer();
    initCommandPalette();
    initProgressIO();
    bindEvents();
    attachSpotlightListeners();
    initScrollReveal();
  } catch (err) {
    console.error(err);
    showToast('数据加载失败：请通过 HTTP 服务访问本页面');
  }
}

init();
