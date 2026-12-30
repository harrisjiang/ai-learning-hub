if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}

const DAILY_RECORDS_KEY = 'ai_mastery_hub_daily_records_v2';
const TASKS_DONE_KEY = 'ai_mastery_hub_tasks_done_v2';
const RESOURCES_KEY = 'ai_mastery_hub_resources_v1';
const DISLIKED_RESOURCES_KEY = 'ai_mastery_hub_disliked_resources_v1';
const BOOKMARKED_RESOURCES_KEY = 'ai_mastery_hub_bookmarked_resources_v1';
const BOOKMARK_CATEGORIES_KEY = 'ai_mastery_hub_bookmark_categories_v1';
const MISSIONS_KEY = 'ai_mastery_hub_missions_v1';
const LAST_DURATION_KEY = 'ai_mastery_hub_last_duration_v1';
const LAST_DURATION_BY_CAT_KEY = 'ai_mastery_hub_last_duration_by_cat_v1';
const LAST_DURATION_META_KEY = 'ai_mastery_hub_last_duration_meta_v1';
const KB_NOTES_KEY = 'ai_mastery_hub_kb_notes_v1';
const KB_NOTES_META_KEY = 'ai_mastery_hub_kb_notes_meta_v1';
const KB_SCROLL_KEY = 'ai_mastery_hub_kb_scroll_v1';
const UI_TABS_KEY = 'ai_mastery_hub_ui_tabs_v1';
const DELETED_ITEMS_KEY = 'ai_mastery_hub_deleted_items_v1';
const ACTIVE_USER_KEY = 'ai_mastery_hub_active_user_v1';
const USERS_REGISTRY_KEY = 'ai_mastery_hub_users_v1';
const PLAYBOOK_STEPS_KEY = 'ai_mastery_hub_playbook_steps_v1';
const COMPLETED_DAYS_KEY = 'ai_mastery_hub_completed_days_v1';
const DAY_LESSON_MAP_KEY = 'ai_mastery_hub_day_lesson_map_v1';
const THEME_KEY = 'ai_mastery_hub_theme_v1';
const CONFIG_OVERRIDES_KEY = 'ai_mastery_hub_config_overrides_v1';
const DAILY_GOAL_MINUTES = 120;

const DEFAULT_APP_CONFIG = {
  schemaVersion: 1,
  study: {
    dailyGoalMinutes: 120,
    durationStepMinutes: 10,
    strictNoForceAdvance: true,
    lockPastBriefCheckboxes: true,
    defaultDurations: {
      'mission:input40': 40,
      'mission:practice60': 60,
      'mission:review20': 20,
      'roadmap:task': 40,
      'kb:guide': 30,
      'kb:article': 20,
      'kb:youtube': 30,
      'resource:youtube': 30,
      'resource:bilibili': 30,
      'resource:blogs': 20,
      'resource:x': 10,
      'resource:wechat': 20,
    },
  },
  resources: {
    newBadgeDays: 1,
    newBadgeDateField: 'addedDate',
    doneRetentionDays: 7,
    lockDoneAfterSameDay: true,
    pageSize: 9,
    freshnessMaxDays: 183,
    bookmarkCategories: [
      { id: 'core', label: '核心必学', icon: '🧠' },
      { id: 'practice', label: '动手实战', icon: '🛠️' },
      { id: 'architecture', label: '架构参考', icon: '🏗️' },
      { id: 'tools', label: '工具与效率', icon: '⚡' },
      { id: 'review', label: '高频复盘', icon: '🔁' },
      { id: 'later', label: '稍后精读', icon: '📌' },
    ],
  },
  reader: {
    defaultArticleLangMode: 'zh',
    defaultLargeText: false,
    defaultAnalysisCollapsed: false,
  },
};

function mergeConfigSection(base, remote, local) {
  return { ...(base || {}), ...(remote || {}), ...(local || {}) };
}

function loadLocalConfigOverrides() {
  try {
    return JSON.parse(localStorage.getItem(CONFIG_OVERRIDES_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

function getAppConfig() {
  const remote = state.config || {};
  const local = state.configOverrides || {};
  return {
    ...DEFAULT_APP_CONFIG,
    ...remote,
    ...local,
    study: {
      ...mergeConfigSection(DEFAULT_APP_CONFIG.study, remote.study, local.study),
      defaultDurations: mergeConfigSection(
        DEFAULT_APP_CONFIG.study.defaultDurations,
        remote.study?.defaultDurations,
        local.study?.defaultDurations
      ),
    },
    resources: mergeConfigSection(DEFAULT_APP_CONFIG.resources, remote.resources, local.resources),
    reader: mergeConfigSection(DEFAULT_APP_CONFIG.reader, remote.reader, local.reader),
  };
}

function getDailyGoalMinutes() {
  const n = Number(getAppConfig().study?.dailyGoalMinutes);
  return Number.isFinite(n) && n >= 10 ? n : DAILY_GOAL_MINUTES;
}

function getDurationStepMinutes() {
  const n = Number(getAppConfig().study?.durationStepMinutes);
  return Number.isFinite(n) && n >= 1 && n <= 60 ? Math.round(n) : 10;
}

function getNewBadgeDays() {
  const n = Number(getAppConfig().resources?.newBadgeDays);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 1;
}

function getResourceDoneRetentionDays() {
  const n = Number(getAppConfig().resources?.doneRetentionDays);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 7;
}

function getResourceLockAfterSameDay() {
  const v = getAppConfig().resources?.lockDoneAfterSameDay;
  return v !== false;
}

function getPresetBookmarkCategories() {
  const list = getAppConfig().resources?.bookmarkCategories;
  if (Array.isArray(list) && list.length) {
    return list
      .filter((c) => c && c.id && c.label)
      .map((c) => ({ id: String(c.id), label: String(c.label), icon: c.icon ? String(c.icon) : '🏷️' }));
  }
  return DEFAULT_APP_CONFIG.resources.bookmarkCategories.map((c) => ({ ...c }));
}

function getAllBookmarkCategories() {
  const seen = new Set();
  const out = [];
  getPresetBookmarkCategories().forEach((c) => {
    if (seen.has(c.id)) return;
    seen.add(c.id);
    out.push({ ...c, isCustom: false });
  });
  (Array.isArray(state.customBookmarkCategories) ? state.customBookmarkCategories : []).forEach((c) => {
    if (!c || !c.id || !c.label || seen.has(String(c.id))) return;
    seen.add(String(c.id));
    out.push({
      id: String(c.id),
      label: String(c.label),
      icon: c.icon ? String(c.icon) : '🏷️',
      createdAt: c.createdAt || '',
      isCustom: true,
    });
  });
  return out;
}

function getBookmarkCategoryMeta(categoryId, fallbackLabel = '') {
  const id = categoryId ? String(categoryId) : 'core';
  const match = getAllBookmarkCategories().find((c) => c.id === id);
  if (match) return match;
  return { id, label: fallbackLabel || '已收藏', icon: '🏷️', isCustom: true };
}

function getLocalDateStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const TODAY_STR = getLocalDateStr();

const state = {
  config: null, // Unified config from data/config.json
  configOverrides: loadLocalConfigOverrides(), // Optional per-browser overrides (ready for future Settings UI)
  plan: null,
  dailyData: null, // Shared daily 3-track intel feed (data/daily-updates.json)
  curriculum: null, // Shared static curriculum library Day 1 -> Day N (data/curriculum/days.json)
  courseTracks: null, // Full master syllabus including Coming Soon lessons (data/course-tracks.json)
  userDailyData: null, // Optional per-user static brief (data/users/<uid>/daily-updates.json)
  userServerProgress: null, // Optional per-user server progress (data/users/<uid>/progress.json)
  kbIndex: null,
  kbCache: {}, // { 'NB-1': perNotebookDoc }
  kbSourcesCache: {}, // { 'NB-1': perNotebookSourcesPayload }
  kbZhCache: {}, // { 'NB-1': perNotebookZhAnalysisAndTranslationPayload | null }
  kbDocs: null,
  stageArticles: null,
  selectedBriefDate: null,
  briefWeekPage: 0,
  kbReader: {
    open: false,
    code: 'NB-1',
    tab: 'guide',
    articleId: null,
    articleLangMode: 'zh', // 'zh' | 'en' | 'bilingual'
    analysisCollapsed: false,
    sourceSearch: '',
    sourceKindFilter: 'all', // 'all' | 'youtube' | 'doc'
    sideSearch: '',
    largeText: false,
    activeScrollKey: null,
    restoringScroll: false,
    scrollSaveTimer: null,
  },
  playbook: {
    open: false,
    date: null,
    dayNumber: null, // When launched directly from Master Curriculum Lesson Viewer
    codeTab: 'starter', // 'starter' | 'solution' | 'output'
  },
  curriculumModal: {
    open: false,
    statusFilter: 'all', // 'all' | 'imported' | 'coming_soon'
    trackFilter: 'all', // 'all' | 'coding' | 'bio' | 'hardware'
    selectedDay: null, // null = catalog list; number = Lesson Viewer
  },
  kbNotes: {}, // { 'NB-1': '...' }
  kbNotesMeta: {}, // { 'NB-1': isoTimestamp }
  kbScrollProgress: {}, // { 'article::NB-1::<sid>' | 'guide::NB-1': { ratio, top, updatedAt } }
  uiTabs: {
    playbookCodeTabs: {}, // { 'day-3': 'solution' }
    kbTabByCode: {}, // { 'NB-1': 'articles' }
    kbArticleByCode: {}, // { 'NB-1': '<sourceId>' }
    kbArticleLangMode: '', // 'zh' | 'en' | 'bilingual'
    kbArticleLangByKey: {}, // { 'NB-1::<sid>': 'bilingual' }
    platformFilter: '', // 'all' | 'youtube' | 'bilibili' | 'blogs' | 'x' | 'wechat'
    roadmapFilter: '', // 'all' | 'coding' | 'bio' | 'hardware'
    curriculumStatusFilter: '', // 'all' | 'imported' | 'coming_soon'
    curriculumTrackFilter: '', // 'all' | 'coding' | 'bio' | 'hardware'
    updatedAt: '',
  },
  deletedItems: {}, // { itemId: isoTimestamp }
  sync: {
    activeUserId: 'default',
    users: {}, // { id: { id, username, gistToken, gistId, githubLogin, lastSyncedAt } }
    status: 'local', // 'local' | 'syncing' | 'synced' | 'pending' | 'error'
    lastError: '',
    debounceTimer: null,
    inFlight: false,
    dirtyWhileInFlight: false,
    lastPullAt: 0,
  },
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth(), // 0-indexed
  selectedCalDate: TODAY_STR,
  dailyRecords: {}, // { 'YYYY-MM-DD': { items: [{ id, type, title, url, minutes, completedAt }], summary: '' } }
  completedTasks: {}, // { 'w1-t0': { date, completedAt } }
  completedResources: {}, // { resId: { date, completedAt } }
  dislikedResources: {}, // { resId: { id, url, title, platform, track, author, discovery, reasons, excludeKeywords, note, dislikedAt } }
  bookmarkedResources: {}, // { resId: { id, url, title, platform, track, author, categoryId, categoryLabel, note, bookmarkedAt, updatedAt } }
  customBookmarkCategories: [], // [{ id, label, icon, createdAt }]
  missionsDone: {}, // { 'YYYY-MM-DD': { input40: true } }
  completedDays: [], // ['YYYY-MM-DD', ...] dates where all 3 missions completed for active user
  dayLessonMap: {}, // { 'YYYY-MM-DD': dayNumber } per-user lesson assignment history
  lastChosenMinutes: null,
  lastChosenMinutesByCategory: {}, // { 'mission:input40': 40, 'resource:bilibili': 30, ... }
  lastChosenMinutesMeta: {}, // { 'mission:input40': isoTimestamp }
  roadmapFilter: 'all',
  platformFilter: 'all',
  resourceTrackFilter: 'all',
  resourceStatusFilter: 'all',
  resourceBookmarkCategoryFilter: 'all',
  lastBookmarkCategoryId: 'core',
  resourceSearch: '',
  resourcePage: 1,
  resourcePageSize: 9,
  timer: {
    totalSeconds: 40 * 60,
    remainingSeconds: 40 * 60,
    loggedMinutesThisRun: 0,
    running: false,
    intervalId: null,
    label: '40m 输入精读',
  },
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const TRACK_META = {
  coding: { label: 'AI 编程', color: '#818cf8' },
  bio: { label: 'AI 医疗生物', color: '#34d399' },
  hardware: { label: 'AIoT与AI硬件', color: '#fbbf24' },
};

function renderTrackBadge(track, compact = false) {
  const key = TRACK_META[track] ? track : 'coding';
  return `<span class="track-pill ${key}${compact ? ' compact' : ''}"><i class="track-pill-dot"></i>${TRACK_META[key].label}</span>`;
}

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
  const particles = Array.from({ length: 48 }, () => ({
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
    if (++frame < 72) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(tick);
}

/* ---------- Persistence ---------- */
function ensureDayRecord(dateStr) {
  if (!state.dailyRecords[dateStr]) {
    state.dailyRecords[dateStr] = { items: [], summary: '' };
  }
  if (!Array.isArray(state.dailyRecords[dateStr].items)) {
    state.dailyRecords[dateStr].items = [];
  }
  if (typeof state.dailyRecords[dateStr].summary !== 'string') {
    state.dailyRecords[dateStr].summary = '';
  }
  return state.dailyRecords[dateStr];
}

function getDayMinutes(dateStr) {
  const rec = state.dailyRecords[dateStr];
  if (!rec || !Array.isArray(rec.items)) return 0;
  return rec.items.reduce((sum, item) => sum + (Number(item.minutes) || 0), 0);
}

function recordCompletedItem(item, dateStr = getLocalDateStr()) {
  // Enforce global uniqueness for mission / task / resource so duplicates can never accumulate
  if (item.type === 'mission' || item.type === 'task' || item.type === 'resource') {
    const missionSlot = item.type === 'mission' ? String(item.id || '').split('::')[2] : null;
    Object.entries(state.dailyRecords).forEach(([d, r]) => {
      if (!r?.items) return;
      r.items = r.items.filter((x) => {
        if (x.id === item.id) return false;
        if (missionSlot && d === dateStr && x.type === 'mission' && String(x.id || '').split('::')[2] === missionSlot) {
          return false;
        }
        return true;
      });
    });
  }
  const rec = ensureDayRecord(dateStr);
  const entry = {
    id: item.id,
    type: item.type, // 'mission' | 'task' | 'resource' | 'timer' | 'kb'
    track: item.track || null,
    title: item.title,
    url: item.url || null,
    ...(Array.isArray(item.links) && item.links.length ? { links: item.links } : {}),
    minutes: Number(item.minutes) || 0,
    completedAt: item.completedAt || new Date().toISOString(),
  };
  rec.items.unshift(entry);
  if (state.deletedItems[item.id]) delete state.deletedItems[item.id];
  saveLocalState();
}

function removeCompletedItem(itemId, dateStr = null) {
  const dates = dateStr ? [dateStr] : Object.keys(state.dailyRecords);
  dates.forEach((d) => {
    const rec = state.dailyRecords[d];
    if (rec?.items) {
      rec.items = rec.items.filter((x) => x.id !== itemId);
    }
  });
  state.deletedItems[itemId] = new Date().toISOString();
  saveLocalState();
}

/* ---------- Multi-User Registry & Storage Isolation ---------- */
function normalizeUsername(raw) {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return cleaned || 'default';
}

function storageKeyForUser(baseKey, userId = state.sync.activeUserId) {
  if (!userId || userId === 'default') return baseKey;
  return `ai_mastery_hub_u::${userId}::${baseKey}`;
}

function loadUsersRegistry() {
  try {
    const active = localStorage.getItem(ACTIVE_USER_KEY) || 'default';
    const users = JSON.parse(localStorage.getItem(USERS_REGISTRY_KEY) || '{}');
    if (!users.default) {
      users.default = {
        id: 'default',
        username: 'default',
        gistToken: '',
        gistId: '',
        githubLogin: '',
        lastSyncedAt: '',
      };
    }
    state.sync.users = users;
    state.sync.activeUserId = users[active] ? active : 'default';
  } catch {
    state.sync.users = {
      default: { id: 'default', username: 'default', gistToken: '', gistId: '', githubLogin: '', lastSyncedAt: '' },
    };
    state.sync.activeUserId = 'default';
  }
}

function saveUsersRegistry() {
  localStorage.setItem(ACTIVE_USER_KEY, state.sync.activeUserId);
  localStorage.setItem(USERS_REGISTRY_KEY, JSON.stringify(state.sync.users));
}

function getActiveUserProfile() {
  const id = state.sync.activeUserId || 'default';
  if (!state.sync.users[id]) {
    state.sync.users[id] = { id, username: id, gistToken: '', gistId: '', githubLogin: '', lastSyncedAt: '' };
  }
  return state.sync.users[id];
}

function normalizeUiTabs(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    playbookCodeTabs: src.playbookCodeTabs && typeof src.playbookCodeTabs === 'object' ? { ...src.playbookCodeTabs } : {},
    kbTabByCode: src.kbTabByCode && typeof src.kbTabByCode === 'object' ? { ...src.kbTabByCode } : {},
    kbArticleByCode: src.kbArticleByCode && typeof src.kbArticleByCode === 'object' ? { ...src.kbArticleByCode } : {},
    kbArticleLangMode: typeof src.kbArticleLangMode === 'string' ? src.kbArticleLangMode : '',
    kbArticleLangByKey:
      src.kbArticleLangByKey && typeof src.kbArticleLangByKey === 'object' ? { ...src.kbArticleLangByKey } : {},
    platformFilter: typeof src.platformFilter === 'string' ? src.platformFilter : '',
    roadmapFilter: typeof src.roadmapFilter === 'string' ? src.roadmapFilter : '',
    curriculumStatusFilter: typeof src.curriculumStatusFilter === 'string' ? src.curriculumStatusFilter : '',
    curriculumTrackFilter: typeof src.curriculumTrackFilter === 'string' ? src.curriculumTrackFilter : '',
    updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : '',
  };
}

function syncTabButtonActiveStates() {
  $$('#platform-tabs .platform-tab').forEach((b) => {
    b.classList.toggle('active', b.dataset.platform === state.platformFilter);
  });
  $$('#roadmap-filters .filter-pill').forEach((b) => {
    b.classList.toggle('active', b.dataset.track === state.roadmapFilter);
  });
}

function applySavedUiTabsToState() {
  const tabs = normalizeUiTabs(state.uiTabs);
  state.uiTabs = tabs;
  const validPlatforms = new Set(['all', 'youtube', 'bilibili', 'blogs', 'x', 'wechat']);
  const validTracks = new Set(['all', 'coding', 'bio', 'hardware']);
  const validCurrStatus = new Set(['all', 'imported', 'coming_soon']);
  const validLangs = new Set(['zh', 'en', 'bilingual']);

  state.platformFilter = validPlatforms.has(tabs.platformFilter) ? tabs.platformFilter : 'all';
  state.roadmapFilter = validTracks.has(tabs.roadmapFilter) ? tabs.roadmapFilter : 'all';
  state.curriculumModal.statusFilter = validCurrStatus.has(tabs.curriculumStatusFilter)
    ? tabs.curriculumStatusFilter
    : 'all';
  state.curriculumModal.trackFilter = validTracks.has(tabs.curriculumTrackFilter)
    ? tabs.curriculumTrackFilter
    : 'all';
  if (validLangs.has(tabs.kbArticleLangMode)) {
    state.kbReader.articleLangMode = tabs.kbArticleLangMode;
  }
  syncTabButtonActiveStates();
}

function persistUiTabs(triggerCloud = true) {
  state.uiTabs = normalizeUiTabs(state.uiTabs);
  state.uiTabs.updatedAt = new Date().toISOString();
  const uid = state.sync.activeUserId || 'default';
  try {
    localStorage.setItem(storageKeyForUser(UI_TABS_KEY, uid), JSON.stringify(state.uiTabs));
  } catch {
    // ignore quota errors
  }
  if (triggerCloud) scheduleCloudSync();
}

function loadLocalState() {
  const uid = state.sync.activeUserId || 'default';
  try {
    state.dailyRecords = JSON.parse(localStorage.getItem(storageKeyForUser(DAILY_RECORDS_KEY, uid)) || '{}');
    state.completedTasks = JSON.parse(localStorage.getItem(storageKeyForUser(TASKS_DONE_KEY, uid)) || '{}');
    state.completedResources = JSON.parse(localStorage.getItem(storageKeyForUser(RESOURCES_KEY, uid)) || '{}');
    state.dislikedResources = JSON.parse(localStorage.getItem(storageKeyForUser(DISLIKED_RESOURCES_KEY, uid)) || '{}');
    state.bookmarkedResources = JSON.parse(localStorage.getItem(storageKeyForUser(BOOKMARKED_RESOURCES_KEY, uid)) || '{}');
    const savedBookmarkCats = JSON.parse(localStorage.getItem(storageKeyForUser(BOOKMARK_CATEGORIES_KEY, uid)) || '[]');
    state.customBookmarkCategories = Array.isArray(savedBookmarkCats) ? savedBookmarkCats : [];
    state.missionsDone = JSON.parse(localStorage.getItem(storageKeyForUser(MISSIONS_KEY, uid)) || '{}');
    state.completedDays = JSON.parse(localStorage.getItem(storageKeyForUser(COMPLETED_DAYS_KEY, uid)) || '[]');
    state.dayLessonMap = JSON.parse(localStorage.getItem(storageKeyForUser(DAY_LESSON_MAP_KEY, uid)) || '{}');
    state.kbNotes = JSON.parse(localStorage.getItem(storageKeyForUser(KB_NOTES_KEY, uid)) || '{}');
    state.kbNotesMeta = JSON.parse(localStorage.getItem(storageKeyForUser(KB_NOTES_META_KEY, uid)) || '{}');
    state.kbScrollProgress = JSON.parse(localStorage.getItem(storageKeyForUser(KB_SCROLL_KEY, uid)) || '{}');
    state.uiTabs = normalizeUiTabs(JSON.parse(localStorage.getItem(storageKeyForUser(UI_TABS_KEY, uid)) || '{}'));
    state.deletedItems = JSON.parse(localStorage.getItem(storageKeyForUser(DELETED_ITEMS_KEY, uid)) || '{}');
    const savedDur = Number(localStorage.getItem(storageKeyForUser(LAST_DURATION_KEY, uid)));
    state.lastChosenMinutes = Number.isFinite(savedDur) && savedDur >= 10 ? savedDur : null;
    state.lastChosenMinutesByCategory = JSON.parse(
      localStorage.getItem(storageKeyForUser(LAST_DURATION_BY_CAT_KEY, uid)) || '{}'
    );
    state.lastChosenMinutesMeta = JSON.parse(
      localStorage.getItem(storageKeyForUser(LAST_DURATION_META_KEY, uid)) || '{}'
    );
    if (uid === 'default') {
      const legacyNotes = JSON.parse(localStorage.getItem('ai_mastery_hub_notes_v1') || '{}');
      Object.entries(legacyNotes).forEach(([d, txt]) => {
        if (txt && !state.dailyRecords[d]?.summary && !state.dailyRecords[d]?.summaryUpdatedAt) {
          ensureDayRecord(d).summary = txt;
        }
      });
    }
  } catch {
    state.dailyRecords = {};
    state.completedTasks = {};
    state.completedResources = {};
    state.dislikedResources = {};
    state.bookmarkedResources = {};
    state.customBookmarkCategories = [];
    state.missionsDone = {};
    state.completedDays = [];
    state.dayLessonMap = {};
    state.kbNotes = {};
    state.kbNotesMeta = {};
    state.kbScrollProgress = {};
    state.uiTabs = normalizeUiTabs({});
    state.deletedItems = {};
    state.lastChosenMinutesByCategory = {};
    state.lastChosenMinutesMeta = {};
  }
  applySavedUiTabsToState();
}

function recomputeCompletedDays() {
  const slots = ['input40', 'practice60', 'review20'];
  const set = new Set((Array.isArray(state.completedDays) ? state.completedDays : []).filter(Boolean));
  Object.entries(state.missionsDone || {}).forEach(([d, map]) => {
    if (!map || typeof map !== 'object') return;
    const allDone = slots.every((s) => Boolean(map[s]));
    if (allDone) set.add(d);
    else set.delete(d);
  });
  state.completedDays = Array.from(set).sort();
  return state.completedDays;
}

function saveLocalState(skipCloudSync = false) {
  const uid = state.sync.activeUserId || 'default';
  recomputeCompletedDays();
  localStorage.setItem(storageKeyForUser(DAILY_RECORDS_KEY, uid), JSON.stringify(state.dailyRecords));
  localStorage.setItem(storageKeyForUser(TASKS_DONE_KEY, uid), JSON.stringify(state.completedTasks));
  localStorage.setItem(storageKeyForUser(RESOURCES_KEY, uid), JSON.stringify(state.completedResources));
  localStorage.setItem(storageKeyForUser(DISLIKED_RESOURCES_KEY, uid), JSON.stringify(state.dislikedResources || {}));
  localStorage.setItem(storageKeyForUser(BOOKMARKED_RESOURCES_KEY, uid), JSON.stringify(state.bookmarkedResources || {}));
  localStorage.setItem(storageKeyForUser(BOOKMARK_CATEGORIES_KEY, uid), JSON.stringify(state.customBookmarkCategories || []));
  localStorage.setItem(storageKeyForUser(MISSIONS_KEY, uid), JSON.stringify(state.missionsDone));
  localStorage.setItem(storageKeyForUser(COMPLETED_DAYS_KEY, uid), JSON.stringify(state.completedDays));
  localStorage.setItem(storageKeyForUser(DAY_LESSON_MAP_KEY, uid), JSON.stringify(state.dayLessonMap || {}));
  localStorage.setItem(storageKeyForUser(KB_NOTES_KEY, uid), JSON.stringify(state.kbNotes));
  localStorage.setItem(storageKeyForUser(KB_NOTES_META_KEY, uid), JSON.stringify(state.kbNotesMeta));
  localStorage.setItem(storageKeyForUser(KB_SCROLL_KEY, uid), JSON.stringify(state.kbScrollProgress || {}));
  localStorage.setItem(storageKeyForUser(UI_TABS_KEY, uid), JSON.stringify(normalizeUiTabs(state.uiTabs)));
  localStorage.setItem(storageKeyForUser(DELETED_ITEMS_KEY, uid), JSON.stringify(state.deletedItems));
  if (state.lastChosenMinutes != null) {
    localStorage.setItem(storageKeyForUser(LAST_DURATION_KEY, uid), String(state.lastChosenMinutes));
  }
  localStorage.setItem(
    storageKeyForUser(LAST_DURATION_BY_CAT_KEY, uid),
    JSON.stringify(state.lastChosenMinutesByCategory || {})
  );
  localStorage.setItem(
    storageKeyForUser(LAST_DURATION_META_KEY, uid),
    JSON.stringify(state.lastChosenMinutesMeta || {})
  );
  if (!skipCloudSync) {
    scheduleCloudSync();
  }
}

/* ---------- GitHub Private Gist Cloud Sync Engine ---------- */
function gistFilenameForUser(username) {
  return `ai-learning-hub-progress-${normalizeUsername(username)}.json`;
}

function buildProgressPayload() {
  const profile = getActiveUserProfile();
  return {
    schema_version: 3,
    username: profile.username || profile.id || 'default',
    daily_goal_minutes: DAILY_GOAL_MINUTES,
    daily_records: state.dailyRecords,
    completed_tasks: state.completedTasks,
    completed_resources: state.completedResources,
    disliked_resources: state.dislikedResources || {},
    bookmarked_resources: state.bookmarkedResources || {},
    custom_bookmark_categories: state.customBookmarkCategories || [],
    missions_done: state.missionsDone,
    completed_days: recomputeCompletedDays(),
    day_lesson_map: state.dayLessonMap || {},
    kb_notes: state.kbNotes,
    kb_notes_meta: state.kbNotesMeta,
    kb_scroll_progress: state.kbScrollProgress || {},
    ui_tabs: normalizeUiTabs(state.uiTabs),
    deleted_items: state.deletedItems,
    last_chosen_minutes: state.lastChosenMinutes,
    last_chosen_minutes_by_category: state.lastChosenMinutesByCategory,
    last_chosen_minutes_meta: state.lastChosenMinutesMeta,
    updated_at: new Date().toISOString(),
  };
}

function mergeProgressPayloads(local, remote) {
  if (!remote || typeof remote !== 'object') return local;

  // 1. Merge deletion tombstones (keep latest deletion per id)
  const deleted = { ...(local.deleted_items || {}) };
  Object.entries(remote.deleted_items || {}).forEach(([id, ts]) => {
    if (!deleted[id] || String(ts) > String(deleted[id])) {
      deleted[id] = ts;
    }
  });

  const isDeletedAfter = (itemId, completedAt) => {
    const delTs = deleted[itemId];
    if (!delTs) return false;
    if (!completedAt) return true;
    return String(delTs) > String(completedAt);
  };

  // 2. Merge completed_tasks
  const tasks = {};
  const mergeMap = (target, src, prefix) => {
    Object.entries(src || {}).forEach(([k, v]) => {
      const ts = v?.completedAt || '';
      if (isDeletedAfter(`${prefix}${k}`, ts)) return;
      if (!target[k] || String(ts) >= String(target[k]?.completedAt || '')) {
        target[k] = v;
      }
    });
  };
  mergeMap(tasks, local.completed_tasks, 'task::');
  mergeMap(tasks, remote.completed_tasks, 'task::');

  // 3. Merge completed_resources
  const resources = {};
  mergeMap(resources, local.completed_resources, 'resource::');
  mergeMap(resources, remote.completed_resources, 'resource::');

  // 3b. Merge disliked_resources (respecting 'dislike::' undo tombstones)
  const disliked = {};
  const mergeDislikes = (src) => {
    Object.entries(src || {}).forEach(([k, v]) => {
      if (!v || typeof v !== 'object') return;
      const ts = v.dislikedAt || '';
      if (isDeletedAfter(`dislike::${k}`, ts)) return;
      if (!disliked[k] || String(ts) >= String(disliked[k]?.dislikedAt || '')) {
        disliked[k] = v;
      }
    });
  };
  mergeDislikes(local.disliked_resources);
  mergeDislikes(remote.disliked_resources);

  // 3c. Merge bookmarked_resources (respecting 'bookmark::' undo tombstones)
  const bookmarked = {};
  const mergeBookmarks = (src, preferOnTie) => {
    Object.entries(src || {}).forEach(([k, v]) => {
      if (!v || typeof v !== 'object') return;
      const ts = v.updatedAt || v.bookmarkedAt || '';
      if (isDeletedAfter(`bookmark::${k}`, ts)) return;
      const existingTs = bookmarked[k]?.updatedAt || bookmarked[k]?.bookmarkedAt || '';
      if (!bookmarked[k] || (preferOnTie ? String(ts) >= String(existingTs) : String(ts) > String(existingTs))) {
        bookmarked[k] = v;
      }
    });
  };
  mergeBookmarks(local.bookmarked_resources, true);
  mergeBookmarks(remote.bookmarked_resources, false);

  // 3d. Merge custom_bookmark_categories (union by id, respecting 'bookmark_cat::' tombstones)
  const customCatMap = new Map();
  const mergeCustomCats = (arr) => {
    (Array.isArray(arr) ? arr : []).forEach((c) => {
      if (!c || !c.id || !c.label) return;
      const ts = c.createdAt || '';
      if (isDeletedAfter(`bookmark_cat::${c.id}`, ts)) return;
      const prev = customCatMap.get(c.id);
      if (!prev || String(ts) > String(prev.createdAt || '')) {
        customCatMap.set(c.id, { id: String(c.id), label: String(c.label), icon: c.icon || '🏷️', createdAt: ts });
      }
    });
  };
  mergeCustomCats(local.custom_bookmark_categories);
  mergeCustomCats(remote.custom_bookmark_categories);
  const mergedCustomBookmarkCategories = Array.from(customCatMap.values());

  // 4. Merge missions_done
  const missions = {};
  const allMissionDates = new Set([
    ...Object.keys(local.missions_done || {}),
    ...Object.keys(remote.missions_done || {}),
  ]);
  allMissionDates.forEach((d) => {
    const mergedDay = { ...(local.missions_done?.[d] || {}), ...(remote.missions_done?.[d] || {}) };
    Object.keys(mergedDay).forEach((mKey) => {
      if (!mergedDay[mKey]) {
        delete mergedDay[mKey];
        return;
      }
      const localItem = (local.daily_records?.[d]?.items || []).find((x) => x.id === `mission::${d}::${mKey}`);
      const remoteItem = (remote.daily_records?.[d]?.items || []).find((x) => x.id === `mission::${d}::${mKey}`);
      const latestAt = [localItem?.completedAt || '', remoteItem?.completedAt || ''].sort().pop() || '';
      if (isDeletedAfter(`mission::${d}::${mKey}`, latestAt)) {
        delete mergedDay[mKey];
      }
    });
    if (Object.keys(mergedDay).length) missions[d] = mergedDay;
  });

  // 5. Merge daily_records (per-day item union + timestamped summary merge)
  const daily = {};
  const allDates = new Set([
    ...Object.keys(local.daily_records || {}),
    ...Object.keys(remote.daily_records || {}),
  ]);
  allDates.forEach((d) => {
    const lRec = local.daily_records?.[d] || { items: [], summary: '' };
    const rRec = remote.daily_records?.[d] || { items: [], summary: '' };
    const itemMap = new Map();
    [...(lRec.items || []), ...(rRec.items || [])].forEach((it) => {
      if (!it?.id) return;
      if (isDeletedAfter(it.id, it.completedAt || '')) return;
      const prev = itemMap.get(it.id);
      if (!prev || String(it.completedAt || '') >= String(prev.completedAt || '')) {
        itemMap.set(it.id, it);
      }
    });
    const items = Array.from(itemMap.values()).sort((a, b) =>
      String(b.completedAt || '').localeCompare(String(a.completedAt || ''))
    );

    const lTs = lRec.summaryUpdatedAt || '';
    const rTs = rRec.summaryUpdatedAt || '';
    let summary = lRec.summary || '';
    let summaryUpdatedAt = lTs;
    if (rTs && (!lTs || rTs > lTs)) {
      summary = rRec.summary || '';
      summaryUpdatedAt = rTs;
    } else if (!lTs && !summary && rRec.summary) {
      summary = rRec.summary;
      summaryUpdatedAt = rTs || '';
    }
    daily[d] = summaryUpdatedAt ? { items, summary, summaryUpdatedAt } : { items, summary };
  });

  // 6. Merge kb_notes with timestamps
  const kbNotes = {};
  const kbNotesMeta = {};
  const allCodes = new Set([
    ...Object.keys(local.kb_notes || {}),
    ...Object.keys(remote.kb_notes || {}),
  ]);
  allCodes.forEach((code) => {
    const lTxt = local.kb_notes?.[code] || '';
    const rTxt = remote.kb_notes?.[code] || '';
    const lTs = local.kb_notes_meta?.[code] || '';
    const rTs = remote.kb_notes_meta?.[code] || '';
    if (rTs && (!lTs || rTs > lTs)) {
      kbNotes[code] = rTxt;
      kbNotesMeta[code] = rTs;
    } else if (!lTs && !lTxt && rTxt) {
      kbNotes[code] = rTxt;
      kbNotesMeta[code] = rTs || '';
    } else {
      kbNotes[code] = lTxt;
      if (lTs) kbNotesMeta[code] = lTs;
    }
  });

  // 7. Merge per-category chosen durations with timestamps
  const durByCat = {};
  const durMeta = {};
  const allDurKeys = new Set([
    ...Object.keys(local.last_chosen_minutes_by_category || {}),
    ...Object.keys(remote.last_chosen_minutes_by_category || {}),
  ]);
  allDurKeys.forEach((k) => {
    const lVal = Number(local.last_chosen_minutes_by_category?.[k]);
    const rVal = Number(remote.last_chosen_minutes_by_category?.[k]);
    const lTs = local.last_chosen_minutes_meta?.[k] || '';
    const rTs = remote.last_chosen_minutes_meta?.[k] || '';
    if (Number.isFinite(rVal) && rVal >= 10 && (!Number.isFinite(lVal) || lVal < 10 || (rTs && (!lTs || rTs > lTs)))) {
      durByCat[k] = snapToStep10(rVal);
      if (rTs) durMeta[k] = rTs;
    } else if (Number.isFinite(lVal) && lVal >= 10) {
      durByCat[k] = snapToStep10(lVal);
      if (lTs) durMeta[k] = lTs;
    }
  });

  // 8. Merge completed_days & day_lesson_map per user
  const mergedCompletedSet = new Set([
    ...(Array.isArray(local.completed_days) ? local.completed_days : []),
    ...(Array.isArray(remote.completed_days) ? remote.completed_days : []),
  ]);
  const slots = ['input40', 'practice60', 'review20'];
  Object.entries(missions).forEach(([d, m]) => {
    if (!m || typeof m !== 'object') return;
    if (slots.every((s) => Boolean(m[s]))) mergedCompletedSet.add(d);
    else mergedCompletedSet.delete(d);
  });
  const mergedDayLessonMap = {
    ...(remote.day_lesson_map || {}),
    ...(local.day_lesson_map || {}),
  };

  // 9. Merge per-page KB reading scroll progress (keep newest updatedAt per page key, cap 200)
  const mergedScroll = {};
  const allScrollKeys = new Set([
    ...Object.keys(local.kb_scroll_progress || {}),
    ...Object.keys(remote.kb_scroll_progress || {}),
  ]);
  allScrollKeys.forEach((k) => {
    const lObj = local.kb_scroll_progress?.[k];
    const rObj = remote.kb_scroll_progress?.[k];
    const lTs = lObj?.updatedAt || '';
    const rTs = rObj?.updatedAt || '';
    if (rObj && (!lObj || (rTs && rTs > lTs))) mergedScroll[k] = rObj;
    else if (lObj) mergedScroll[k] = lObj;
  });

  const lTabs = normalizeUiTabs(local.ui_tabs);
  const rTabs = normalizeUiTabs(remote.ui_tabs);
  const remoteTabsNewer = Boolean(rTabs.updatedAt && (!lTabs.updatedAt || rTabs.updatedAt > lTabs.updatedAt));
  const mergeTabDict = (a, b) => (remoteTabsNewer ? { ...a, ...b } : { ...b, ...a });
  const pickTabScalar = (a, b) => (remoteTabsNewer ? b || a : a || b);
  const mergedUiTabs = {
    playbookCodeTabs: mergeTabDict(lTabs.playbookCodeTabs, rTabs.playbookCodeTabs),
    kbTabByCode: mergeTabDict(lTabs.kbTabByCode, rTabs.kbTabByCode),
    kbArticleByCode: mergeTabDict(lTabs.kbArticleByCode, rTabs.kbArticleByCode),
    kbArticleLangMode: pickTabScalar(lTabs.kbArticleLangMode, rTabs.kbArticleLangMode),
    kbArticleLangByKey: mergeTabDict(lTabs.kbArticleLangByKey, rTabs.kbArticleLangByKey),
    platformFilter: pickTabScalar(lTabs.platformFilter, rTabs.platformFilter),
    roadmapFilter: pickTabScalar(lTabs.roadmapFilter, rTabs.roadmapFilter),
    curriculumStatusFilter: pickTabScalar(lTabs.curriculumStatusFilter, rTabs.curriculumStatusFilter),
    curriculumTrackFilter: pickTabScalar(lTabs.curriculumTrackFilter, rTabs.curriculumTrackFilter),
    updatedAt: remoteTabsNewer ? rTabs.updatedAt : lTabs.updatedAt || rTabs.updatedAt || '',
  };

  return {
    schema_version: 3,
    username: local.username || remote.username || 'default',
    daily_goal_minutes: DAILY_GOAL_MINUTES,
    daily_records: daily,
    completed_tasks: tasks,
    completed_resources: resources,
    disliked_resources: disliked,
    bookmarked_resources: bookmarked,
    custom_bookmark_categories: mergedCustomBookmarkCategories,
    missions_done: missions,
    completed_days: Array.from(mergedCompletedSet).sort(),
    day_lesson_map: mergedDayLessonMap,
    kb_notes: kbNotes,
    kb_notes_meta: kbNotesMeta,
    kb_scroll_progress: mergedScroll,
    ui_tabs: mergedUiTabs,
    deleted_items: deleted,
    last_chosen_minutes: local.last_chosen_minutes ?? remote.last_chosen_minutes ?? null,
    last_chosen_minutes_by_category: durByCat,
    last_chosen_minutes_meta: durMeta,
    updated_at: new Date().toISOString(),
  };
}

function rerenderAllProgressViews() {
  if (!state.plan) return;
  syncCompletedResourcesToDailyRecords();
  renderProgressUI();
  renderDailyBrief();
  renderCalendar();
  renderDayDetail();
  renderRoadmap();
  renderResources();
  if (state.kbReader.open) renderKbReader();
}

function applyProgressPayload(payload) {
  state.dailyRecords = payload.daily_records || {};
  state.completedTasks = payload.completed_tasks || {};
  state.completedResources = payload.completed_resources || {};
  state.dislikedResources = payload.disliked_resources && typeof payload.disliked_resources === 'object'
    ? { ...payload.disliked_resources }
    : {};
  state.bookmarkedResources = payload.bookmarked_resources && typeof payload.bookmarked_resources === 'object'
    ? { ...payload.bookmarked_resources }
    : {};
  state.customBookmarkCategories = Array.isArray(payload.custom_bookmark_categories)
    ? payload.custom_bookmark_categories.map((c) => ({ ...c }))
    : [];
  state.missionsDone = payload.missions_done || {};
  state.completedDays = Array.isArray(payload.completed_days) ? [...payload.completed_days] : [];
  state.dayLessonMap =
    payload.day_lesson_map && typeof payload.day_lesson_map === 'object' ? { ...payload.day_lesson_map } : {};
  recomputeCompletedDays();
  state.kbNotes = payload.kb_notes || {};
  state.kbNotesMeta = payload.kb_notes_meta || {};
  state.deletedItems = payload.deleted_items || {};
  if (payload.last_chosen_minutes != null && Number(payload.last_chosen_minutes) >= 10) {
    state.lastChosenMinutes = Number(payload.last_chosen_minutes);
  }
  if (payload.last_chosen_minutes_by_category && typeof payload.last_chosen_minutes_by_category === 'object') {
    state.lastChosenMinutesByCategory = { ...payload.last_chosen_minutes_by_category };
  }
  if (payload.last_chosen_minutes_meta && typeof payload.last_chosen_minutes_meta === 'object') {
    state.lastChosenMinutesMeta = { ...payload.last_chosen_minutes_meta };
  }
  if (payload.kb_scroll_progress && typeof payload.kb_scroll_progress === 'object') {
    state.kbScrollProgress = { ...payload.kb_scroll_progress };
  }
  if (payload.ui_tabs && typeof payload.ui_tabs === 'object') {
    state.uiTabs = normalizeUiTabs(payload.ui_tabs);
    applySavedUiTabsToState();
  }
  saveLocalState(true);
  rerenderAllProgressViews();
}

async function githubApi(path, token, opts = {}) {
  const res = await fetch(`https://api.github.com${path}`, {
    method: opts.method || 'GET',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token.trim()}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: 'no-store',
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error('GitHub Token 无效或已过期，请检查是否勾选了 gist 权限');
    if (res.status === 403) throw new Error('GitHub 权限不足或触发频率限制，请确认 Token 包含 gist 读写权限');
    if (res.status === 404) throw new Error('未找到对应的私密 Gist（可能已被删除，请清空 Gist ID 重新自动创建）');
    throw new Error(`GitHub API 请求失败 (${res.status})`);
  }
  return res.json();
}

async function findExistingUserGist(token, username) {
  const targetFile = gistFilenameForUser(username);
  const gists = await githubApi('/gists?per_page=100', token);
  const matched = (gists || []).find((g) => g.files && Object.prototype.hasOwnProperty.call(g.files, targetFile));
  return matched ? matched.id : null;
}

function renderSyncPill() {
  const btn = $('#sync-btn');
  if (!btn) return;
  const profile = getActiveUserProfile();
  const isConnected = Boolean(profile.gistToken);
  const uname = profile.username || profile.id || 'default';
  const labelEl = $('#sync-btn-label');
  const dotEl = $('#sync-btn-dot');

  btn.classList.remove('sync-connected', 'sync-syncing', 'sync-error');
  if (!isConnected) {
    if (dotEl) dotEl.className = 'sync-dot idle';
    if (labelEl) labelEl.textContent = uname !== 'default' ? `${uname} · 云同步` : '云同步';
    btn.title = '配置 GitHub 私密 Gist 跨浏览器云端同步 / 切换用户';
    return;
  }

  if (state.sync.status === 'syncing') {
    btn.classList.add('sync-syncing');
    if (dotEl) dotEl.className = 'sync-dot syncing';
    if (labelEl) labelEl.textContent = `${uname} · 同步中`;
    btn.title = '正在与 GitHub 私密 Gist 同步进度...';
  } else if (state.sync.status === 'error' || state.sync.status === 'pending') {
    btn.classList.add('sync-error');
    if (dotEl) dotEl.className = 'sync-dot error';
    if (labelEl) labelEl.textContent = `${uname} · 待同步`;
    btn.title = state.sync.lastError || '等待重新同步至云端';
  } else {
    btn.classList.add('sync-connected');
    if (dotEl) dotEl.className = 'sync-dot ok';
    const hhmm = profile.lastSyncedAt ? formatClockHHMM(profile.lastSyncedAt) : '';
    if (labelEl) labelEl.textContent = hhmm ? `${uname} · ${hhmm}` : `${uname} · 已同步`;
    btn.title = `已连接 GitHub 私密 Gist（用户：${uname}）· 点击管理或复制跨设备同步链接`;
  }
}

function scheduleCloudSync() {
  const profile = getActiveUserProfile();
  if (!profile.gistToken) return;
  if (state.sync.inFlight) {
    state.sync.dirtyWhileInFlight = true;
  }
  state.sync.status = 'pending';
  renderSyncPill();
  clearTimeout(state.sync.debounceTimer);
  state.sync.debounceTimer = setTimeout(() => {
    syncWithCloud({ silent: true });
  }, 1200);
}

async function syncWithCloud({ silent = false, forceFind = false } = {}) {
  const profile = getActiveUserProfile();
  if (!profile.gistToken) {
    state.sync.status = 'local';
    renderSyncPill();
    return false;
  }
  if (state.sync.inFlight) {
    state.sync.dirtyWhileInFlight = true;
    return false;
  }

  state.sync.inFlight = true;
  state.sync.dirtyWhileInFlight = false;
  state.sync.status = 'syncing';
  state.sync.lastError = '';
  renderSyncPill();
  renderSyncModalStatus();

  try {
    const token = profile.gistToken.trim();
    const uname = normalizeUsername(profile.username || profile.id);
    profile.username = uname;
    const filename = gistFilenameForUser(uname);

    if (!profile.githubLogin) {
      const ghUser = await githubApi('/user', token);
      profile.githubLogin = ghUser.login || '';
    }

    let gistId = forceFind ? null : (profile.gistId || '').trim() || null;
    if (!gistId) {
      gistId = await findExistingUserGist(token, uname);
    }

    if (gistId) {
      let gistData;
      try {
        gistData = await githubApi(`/gists/${gistId}`, token);
      } catch (err) {
        if (String(err.message).includes('未找到')) {
          gistId = await findExistingUserGist(token, uname);
          if (gistId) gistData = await githubApi(`/gists/${gistId}`, token);
        } else {
          throw err;
        }
      }

      if (gistData) {
        const fileObj = gistData.files?.[filename] || Object.values(gistData.files || {})[0];
        let remotePayload = null;
        if (fileObj) {
          let rawText = fileObj.content || '';
          if (fileObj.truncated && fileObj.raw_url) {
            const rawRes = await fetch(fileObj.raw_url, { cache: 'no-store' });
            rawText = await rawRes.text();
          }
          try {
            remotePayload = JSON.parse(rawText);
          } catch {
            remotePayload = null;
          }
        }

        const freshLocalPayload = buildProgressPayload();
        const merged = mergeProgressPayloads(freshLocalPayload, remotePayload);
        applyProgressPayload(merged);

        await githubApi(`/gists/${gistId}`, token, {
          method: 'PATCH',
          body: {
            description: `AI Mastery Hub Cloud Sync (user: ${uname})`,
            files: {
              [filename]: { content: JSON.stringify(merged, null, 2) },
            },
          },
        });
        profile.gistId = gistId;
      }
    }

    if (!profile.gistId) {
      const freshLocalPayload = buildProgressPayload();
      const created = await githubApi('/gists', token, {
        method: 'POST',
        body: {
          description: `AI Mastery Hub Cloud Sync (user: ${uname})`,
          public: false,
          files: {
            [filename]: { content: JSON.stringify(freshLocalPayload, null, 2) },
          },
        },
      });
      profile.gistId = created.id;
    }

    profile.lastSyncedAt = new Date().toISOString();
    state.sync.lastPullAt = Date.now();
    state.sync.status = 'synced';
    state.sync.lastError = '';
    saveUsersRegistry();
    renderSyncPill();
    renderSyncModal();
    if (!silent) showToast(`☁️ 云端同步完成（用户：${uname}）`);
    return true;
  } catch (err) {
    state.sync.status = 'error';
    state.sync.lastError = err?.message || '云同步失败，已保留本地记录';
    renderSyncPill();
    renderSyncModalStatus();
    if (!silent) showToast(`⚠️ ${state.sync.lastError}`);
    return false;
  } finally {
    state.sync.inFlight = false;
    if (state.sync.dirtyWhileInFlight) {
      state.sync.dirtyWhileInFlight = false;
      scheduleCloudSync();
    }
  }
}

function encodeCrossDeviceSyncLink(profile) {
  const payload = JSON.stringify({
    u: normalizeUsername(profile.username || profile.id),
    t: profile.gistToken.trim(),
    g: (profile.gistId || '').trim(),
  });
  const bytes = new TextEncoder().encode(payload);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${window.location.origin}${window.location.pathname}#sync=${b64}`;
}

function consumeSyncHashFromUrl() {
  const hash = window.location.hash || '';
  if (!hash.startsWith('#sync=')) return false;
  const encoded = hash.slice(6).trim();
  // Immediately remove sensitive fragment from URL bar & history
  try {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  } catch {
    window.location.hash = '';
  }
  if (!encoded) return false;
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
    const bin = atob(padded);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data?.t) return false;
    const uname = normalizeUsername(data.u || 'default');
    const uid = state.sync.users[uname] ? uname : (Object.keys(state.sync.users).length === 1 && !state.sync.users.default?.gistToken ? 'default' : uname);
    state.sync.users[uid] = {
      id: uid,
      username: uname,
      gistToken: String(data.t).trim(),
      gistId: String(data.g || '').trim(),
      githubLogin: '',
      lastSyncedAt: '',
    };
    state.sync.activeUserId = uid;
    saveUsersRegistry();
    return true;
  } catch {
    return false;
  }
}

async function switchActiveUser(userId) {
  if (!state.sync.users[userId]) return;
  clearTimeout(state.sync.debounceTimer);
  state.sync.activeUserId = userId;
  state.sync.status = state.sync.users[userId].gistToken ? 'synced' : 'local';
  state.sync.lastError = '';
  saveUsersRegistry();
  loadLocalState();
  await loadUserWorkspaceData(false);
  rerenderAllProgressViews();
  renderSyncPill();
  renderSyncModal();
  const profile = getActiveUserProfile();
  showToast(`👤 已切换至用户：${profile.username || profile.id}`);
  if (profile.gistToken) {
    syncWithCloud({ silent: true });
  }
}

function createNewUserProfile(rawName) {
  const uname = normalizeUsername(rawName);
  if (!uname) return;
  const uid = state.sync.users[uname] ? `${uname}-${Date.now().toString(36).slice(-3)}` : uname;
  state.sync.users[uid] = {
    id: uid,
    username: uname,
    gistToken: '',
    gistId: '',
    githubLogin: '',
    lastSyncedAt: '',
  };
  saveUsersRegistry();
  switchActiveUser(uid);
}

function renderSyncModalStatus() {
  const el = $('#sync-status-banner');
  if (!el) return;
  const profile = getActiveUserProfile();
  if (!profile.gistToken) {
    el.className = 'sync-status-banner local';
    el.innerHTML = `<strong>当前仅保存在本浏览器</strong><span>连接 GitHub 私密 Gist 后，不同电脑、手机与浏览器将自动实时双向同步（完全私密，零服务器费用）。</span>`;
    return;
  }
  if (state.sync.status === 'syncing') {
    el.className = 'sync-status-banner syncing';
    el.innerHTML = `<strong>⏳ 正在与 GitHub 私密 Gist 双向同步...</strong><span>正在拉取云端最新记录并做无冲突合并。</span>`;
  } else if (state.sync.status === 'error') {
    el.className = 'sync-status-banner error';
    el.innerHTML = `<strong>⚠️ 同步遇阻（本地进度已安全保存）</strong><span>${escapeHtml(state.sync.lastError)}</span>`;
  } else {
    const activeDays = Object.keys(state.dailyRecords).filter((d) => getDayMinutes(d) > 0).length;
    const doneTotal =
      Object.keys(state.completedTasks).length + Object.keys(state.completedResources).length;
    const gistLink = profile.gistId
      ? `<a href="https://gist.github.com/${encodeURIComponent(profile.gistId)}" target="_blank" rel="noopener noreferrer" data-ext-nb="1">查看私密 Gist ↗</a>`
      : '';
    el.className = 'sync-status-banner ok';
    el.innerHTML = `<strong>✅ 已连接云端（GitHub：${escapeHtml(profile.githubLogin || '已验证')} · 用户：${escapeHtml(profile.username)}）</strong><span>上次同步：${profile.lastSyncedAt ? formatShortTime(profile.lastSyncedAt) : '刚刚'} · 已同步 ${activeDays} 个学习日、${doneTotal} 项完成记录 ${gistLink}</span>`;
  }
}

function renderSyncModal() {
  const modal = $('#sync-modal');
  if (!modal) return;
  const profile = getActiveUserProfile();

  // Render user switcher pills
  const switcher = $('#sync-user-list');
  if (switcher) {
    switcher.innerHTML = Object.values(state.sync.users)
      .map((u) => {
        const active = u.id === state.sync.activeUserId;
        const badge = u.gistToken ? '☁️' : '💻';
        return `<button type="button" class="sync-user-pill ${active ? 'active' : ''}" data-switch-uid="${escapeHtml(u.id)}">${badge} ${escapeHtml(u.username || u.id)}</button>`;
      })
      .join('');
    switcher.querySelectorAll('[data-switch-uid]').forEach((btn) => {
      btn.addEventListener('click', () => switchActiveUser(btn.dataset.switchUid));
    });
  }

  const unameInput = $('#sync-username-input');
  const tokenInput = $('#sync-token-input');
  const gistInput = $('#sync-gist-input');
  if (unameInput) unameInput.value = profile.username || profile.id || 'default';
  if (tokenInput) tokenInput.value = profile.gistToken || '';
  if (gistInput) gistInput.value = profile.gistId || '';

  const connectedBox = $('#sync-connected-tools');
  if (connectedBox) {
    connectedBox.classList.toggle('hidden', !profile.gistToken);
  }
  const disconnectBtn = $('#sync-disconnect-btn');
  if (disconnectBtn) {
    disconnectBtn.classList.toggle('hidden', !profile.gistToken);
  }
  renderSyncModalStatus();
}

function openSyncModal() {
  renderSyncModal();
  $('#sync-modal')?.classList.remove('hidden');
}

function closeSyncModal() {
  $('#sync-modal')?.classList.add('hidden');
}

function initCloudSync() {
  $('#sync-btn')?.addEventListener('click', openSyncModal);
  $('#sync-close-btn')?.addEventListener('click', closeSyncModal);
  $('#sync-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'sync-modal') closeSyncModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#sync-modal')?.classList.contains('hidden')) {
      closeSyncModal();
    }
  });

  $('#sync-add-user-btn')?.addEventListener('click', () => {
    const raw = window.prompt('输入新用户档案名（字母/数字/短横线，如 work 或 alice）：');
    if (raw && raw.trim()) {
      createNewUserProfile(raw);
    }
  });

  $('#sync-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const profile = getActiveUserProfile();
    const newUsername = normalizeUsername($('#sync-username-input').value);
    const newToken = $('#sync-token-input').value.trim();
    const newGistId = $('#sync-gist-input').value.trim();

    if (!newToken) {
      showToast('请先填写 GitHub Token（仅需勾选 gist 权限）');
      return;
    }

    const usernameChanged = profile.username !== newUsername;
    profile.username = newUsername;
    profile.gistToken = newToken;
    profile.gistId = newGistId || (usernameChanged ? '' : profile.gistId);
    profile.githubLogin = '';
    saveUsersRegistry();

    const submitBtn = $('#sync-connect-btn');
    if (submitBtn) submitBtn.disabled = true;
    await syncWithCloud({ silent: false, forceFind: !newGistId });
    if (submitBtn) submitBtn.disabled = false;
  });

  $('#sync-now-btn')?.addEventListener('click', async () => {
    await syncWithCloud({ silent: false });
  });

  $('#sync-copy-link-btn')?.addEventListener('click', async () => {
    const profile = getActiveUserProfile();
    if (!profile.gistToken) {
      showToast('请先连接 GitHub 云同步');
      return;
    }
    const link = encodeCrossDeviceSyncLink(profile);
    try {
      await navigator.clipboard.writeText(link);
      showToast('🔗 已复制跨浏览器一键同步链接！在手机或新浏览器打开即可自动同步');
    } catch {
      window.prompt('复制下方跨浏览器同步链接（请仅在本人设备间使用）：', link);
    }
  });

  $('#sync-disconnect-btn')?.addEventListener('click', () => {
    const profile = getActiveUserProfile();
    profile.gistToken = '';
    profile.gistId = '';
    profile.githubLogin = '';
    profile.lastSyncedAt = '';
    state.sync.status = 'local';
    state.sync.lastError = '';
    saveUsersRegistry();
    renderSyncPill();
    renderSyncModal();
    showToast('已断开云端同步（本浏览器记录已保留）');
  });

  // Auto-pull silently when returning to tab from another device (throttled 30s)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      const profile = getActiveUserProfile();
      if (profile.gistToken && Date.now() - state.sync.lastPullAt > 30000) {
        syncWithCloud({ silent: true });
      }
    }
  });
}

/* ---------- Custom Duration Picker Modal (10-min step, Per-Category/Channel Memory) ---------- */
const DURATION_CATEGORY_META = {
  'mission:input40': { label: '今日任务 · 输入精读', defaultMins: 40 },
  'mission:practice60': { label: '今日任务 · 动手实战', defaultMins: 60 },
  'mission:review20': { label: '今日任务 · 复盘沉淀', defaultMins: 20 },
  'roadmap:task': { label: '分阶段路线任务', defaultMins: 40 },
  'kb:guide': { label: '知识库精读讲义', defaultMins: 30 },
  'kb:article': { label: '站内原文精读', defaultMins: 20 },
  'kb:youtube': { label: '站内视频精读', defaultMins: 30 },
  'resource:youtube': { label: '精选资源 · YouTube', defaultMins: 30 },
  'resource:bilibili': { label: '精选资源 · Bilibili', defaultMins: 30 },
  'resource:blogs': { label: '精选资源 · 官方博客', defaultMins: 20 },
  'resource:x': { label: '精选资源 · X 热帖', defaultMins: 10 },
  'resource:wechat': { label: '精选资源 · 微信公众号', defaultMins: 20 },
};

let durationResolve = null;
let activeDurationCategory = 'default';

function snapToStep10(val) {
  const step = getDurationStepMinutes();
  const n = Math.round(Number(val) / step) * step;
  return Math.max(step, Math.min(360, Number.isFinite(n) && n >= step ? n : step));
}

function getDefaultDurationForCategory(categoryKey, fallbackDefaultMins) {
  const key = categoryKey || 'default';
  const meta = DURATION_CATEGORY_META[key];
  const label = meta?.label || '该分类';
  const saved = Number(state.lastChosenMinutesByCategory?.[key]);
  if (Number.isFinite(saved) && saved >= getDurationStepMinutes()) {
    return { minutes: snapToStep10(saved), fromHistory: true, label };
  }
  const cfgDefault = Number(getAppConfig().study?.defaultDurations?.[key]);
  const base =
    fallbackDefaultMins ??
    (Number.isFinite(cfgDefault) && cfgDefault > 0 ? cfgDefault : meta?.defaultMins) ??
    30;
  return { minutes: snapToStep10(base), fromHistory: false, label };
}

function setDurationModalValue(mins) {
  const snapped = snapToStep10(mins);
  $('#duration-number-input').value = String(snapped);
  $('#duration-range-input').value = String(Math.min(240, snapped));
  $('#duration-confirm-btn').textContent = `✓ 确认完成并记录 (+${snapped}m)`;
  $$('#duration-presets .dur-chip').forEach((chip) => {
    chip.classList.toggle('active', Number(chip.dataset.mins) === snapped);
  });
}

function askStudyDuration(itemTitle, fallbackDefaultMins, categoryKey = 'default') {
  return new Promise((resolve) => {
    durationResolve = resolve;
    activeDurationCategory = categoryKey || 'default';
    const { minutes: initial, fromHistory, label } = getDefaultDurationForCategory(
      activeDurationCategory,
      fallbackDefaultMins
    );

    $('#duration-item-title').textContent = itemTitle;
    $('#duration-hint').textContent = fromHistory
      ? `已默认沿用「${label}」上次修改的时长（${initial} 分钟），按 10 分钟步长可随时调整。`
      : `「${label}」首次记录，已按该分类缺省时长（${initial} 分钟）预填，修改后将独立记住此分类偏好。`;

    setDurationModalValue(initial);
    $('#duration-modal').classList.remove('hidden');
    setTimeout(() => $('#duration-confirm-btn').focus(), 30);
  });
}

function closeDurationModal(resultMins = null) {
  $('#duration-modal').classList.add('hidden');
  if (resultMins != null) {
    const snapped = snapToStep10(resultMins);
    const key = activeDurationCategory || 'default';
    state.lastChosenMinutes = snapped;
    state.lastChosenMinutesByCategory = state.lastChosenMinutesByCategory || {};
    state.lastChosenMinutesMeta = state.lastChosenMinutesMeta || {};
    state.lastChosenMinutesByCategory[key] = snapped;
    state.lastChosenMinutesMeta[key] = new Date().toISOString();
    saveLocalState();
  }
  const resolver = durationResolve;
  durationResolve = null;
  if (resolver) resolver(resultMins != null ? snapToStep10(resultMins) : null);
}

function initDurationModal() {
  const modal = $('#duration-modal');
  const numInput = $('#duration-number-input');
  const rangeInput = $('#duration-range-input');

  $('#dur-minus-btn').addEventListener('click', () => {
    setDurationModalValue(Number(numInput.value) - 10);
  });
  $('#dur-plus-btn').addEventListener('click', () => {
    setDurationModalValue(Number(numInput.value) + 10);
  });
  rangeInput.addEventListener('input', () => {
    setDurationModalValue(Number(rangeInput.value));
  });
  numInput.addEventListener('change', () => {
    setDurationModalValue(Number(numInput.value));
  });
  $$('#duration-presets .dur-chip').forEach((chip) => {
    chip.addEventListener('click', () => setDurationModalValue(Number(chip.dataset.mins)));
  });

  $('#duration-confirm-btn').addEventListener('click', () => {
    closeDurationModal(Number(numInput.value));
  });
  $('#duration-cancel-btn').addEventListener('click', () => closeDurationModal(null));
  $('#duration-close-btn').addEventListener('click', () => closeDurationModal(null));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeDurationModal(null);
  });

  document.addEventListener('keydown', (e) => {
    if (modal.classList.contains('hidden')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeDurationModal(null);
    } else if (e.key === 'Enter' && document.activeElement?.id !== 'duration-cancel-btn') {
      e.preventDefault();
      closeDurationModal(Number(numInput.value));
    }
  });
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

/* ---------- Data Loading ---------- */
async function fetchJSON(path, bust = false) {
  const url = bust ? `${path}?t=${Date.now()}` : path;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function loadUserWorkspaceData(bust = false) {
  const profile = getActiveUserProfile();
  const uname = normalizeUsername(profile?.username || profile?.id || 'default');
  if (!uname || uname === 'default') {
    state.userDailyData = null;
    state.userServerProgress = null;
    return;
  }
  const [uDaily, uProg] = await Promise.all([
    fetchJSON(`./data/users/${uname}/daily-updates.json`, bust).catch(() => null),
    fetchJSON(`./data/users/${uname}/progress.json`, bust).catch(() => null),
  ]);
  state.userDailyData = uDaily;
  state.userServerProgress = uProg;
  if (uProg) {
    // Seed dayLessonMap & completedDays from server user progress only when local hasn't recorded them yet
    const mergedMap = { ...(uProg.day_lesson_map || {}), ...(state.dayLessonMap || {}) };
    state.dayLessonMap = mergedMap;
    if (!state.completedDays.length && Array.isArray(uProg.completed_days) && uProg.completed_days.length) {
      state.completedDays = [...uProg.completed_days];
    }
    recomputeCompletedDays();
  }
}

async function loadAllData(bust = false) {
  const [config, plan, daily, curriculum, courseTracks, kbIndex] = await Promise.all([
    fetchJSON('./data/config.json', bust).catch(() => null),
    fetchJSON('./data/plan.json', bust),
    fetchJSON('./data/daily-updates.json', bust),
    fetchJSON('./data/curriculum/days.json', bust).catch(() => null),
    fetchJSON('./data/course-tracks.json', bust).catch(() => null),
    fetchJSON('./data/kb/index.json', bust).catch(() => null),
  ]);
  state.config = config;
  const effCfg = getAppConfig();
  if (Number.isFinite(Number(effCfg.resources?.pageSize)) && Number(effCfg.resources.pageSize) >= 3) {
    state.resourcePageSize = Math.floor(Number(effCfg.resources.pageSize));
  }
  if (!state.uiTabs?.kbArticleLangMode && effCfg.reader?.defaultArticleLangMode) {
    state.kbReader.articleLangMode = effCfg.reader.defaultArticleLangMode;
  }
  state.kbReader.largeText = Boolean(effCfg.reader?.defaultLargeText);
  state.kbReader.analysisCollapsed = Boolean(effCfg.reader?.defaultAnalysisCollapsed);
  state.plan = plan;
  state.dailyData = daily;
  state.curriculum = curriculum;
  state.courseTracks = courseTracks;
  state.kbIndex = kbIndex;
  await loadUserWorkspaceData(bust);
  if (bust) {
    state.kbCache = {};
    state.kbSourcesCache = {};
    state.kbZhCache = {};
  }
  if (!state.selectedBriefDate && daily.entries?.length) {
    state.selectedBriefDate = daily.latestDate || daily.entries[0].date;
  }
}

async function ensureKbDocLoaded(code) {
  if (!code) return null;
  if (state.kbCache[code]) return state.kbCache[code];
  try {
    const doc = await fetchJSON(`./data/kb/${code.toLowerCase()}.json`, false);
    state.kbCache[code] = doc;
    return doc;
  } catch {
    if (!state.kbDocs) {
      state.kbDocs = await fetchJSON('./data/kb-docs.json', false).catch(() => null);
    }
    const fallback = state.kbDocs?.notebooks?.[code] || null;
    if (fallback) state.kbCache[code] = fallback;
    return fallback;
  }
}

async function ensureKbSourcesLoaded(code) {
  if (!code) return null;
  if (state.kbSourcesCache[code]) return state.kbSourcesCache[code];
  try {
    const payload = await fetchJSON(`./data/kb/${code.toLowerCase()}-sources.json`, false);
    state.kbSourcesCache[code] = payload;
    return payload;
  } catch {
    state.kbSourcesCache[code] = { code, contents: {} };
    return state.kbSourcesCache[code];
  }
}

async function ensureKbZhLoaded(code) {
  if (!code) return null;
  if (Object.prototype.hasOwnProperty.call(state.kbZhCache, code)) {
    return state.kbZhCache[code];
  }
  const idxMeta = state.kbIndex?.notebooks?.[code];
  if (idxMeta && !idxMeta.zhCount) {
    state.kbZhCache[code] = null;
    return null;
  }
  try {
    const payload = await fetchJSON(`./data/kb/${code.toLowerCase()}-zh.json`, false);
    state.kbZhCache[code] = payload;
    return payload;
  } catch {
    state.kbZhCache[code] = null;
    return null;
  }
}

function normalizeUrlKey(url) {
  return String(url || '')
    .trim()
    .replace(/#.*$/, '')
    .replace(/\/+$/, '')
    .toLowerCase();
}

function findStageArticleByUrl(url) {
  const key = normalizeUrlKey(url);
  if (!key) return null;
  for (const [code, doc] of Object.entries(state.kbCache)) {
    const hit = (doc?.sources || []).find((s) => s.hasContent && s.url && normalizeUrlKey(s.url) === key);
    if (hit) return { nbCode: code, id: hit.id, title: hit.title, readingMinutes: hit.readingMinutes || 5 };
  }
  return null;
}

function cleanRawEnglishForReader(rawText, meta = {}) {
  let src = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!src) return '';

  // If already well-structured Markdown (e.g. has ATX headings or fenced code) and no scraped chrome, keep as-is
  const looksStructuredMd = /^#{1,3}\s+/m.test(src) || /```[a-zA-Z0-9_+-]*\n/.test(src);
  const hasWebChrome =
    /Search QAPulse by SK|QAPulse by SK logo|Skip to (?:main )?content|Navigation Menu|Footer navigation/i.test(src);
  if (looksStructuredMd && !hasWebChrome) {
    return src;
  }

  // 0) Repair NotebookLM's broken inline HTML tags ("building \n\nstateful...\n\n using", "LangGraph\n\n was")
  //    Preserve 2+ space indentation and NEVER glue URLs onto text lines!
  src = src.replace(/[ \t]+\n\n(?![ \t]{2,}|https?:\/\/)/g, ' ');
  src = src.replace(/\n\n (?![ \t]|https?:\/\/)/g, ' ');

  // Split into paragraph blocks preserving internal single newlines & code indentation
  let blocks = src
    .split(/\n{2,}/)
    .map((b) => b.replace(/^\n+|\n+$/g, '').replace(/[ \t]+$/gm, ''))
    .filter((b) => b.trim().length > 0);
  if (blocks.length < 5) return src;

  const isUrlLine = (b) => /^https?:\/\/\S+$/i.test(b.trim());
  const isShareUrl = (b) =>
    /^https?:\/\/(?:www\.)?(?:linkedin\.com\/shareArticle|twitter\.com\/intent\/tweet|x\.com\/intent\/tweet|reddit\.com\/submit|facebook\.com\/sharer)/i.test(
      b.trim()
    );

  // 1) Strip site-specific top navigation chrome
  const qaLogoIdx = blocks.findIndex((b) => /QAPulse by SK logo|Search QAPulse by SK/i.test(b));
  if (qaLogoIdx !== -1 && qaLogoIdx < 25) {
    let lastCrumb = -1;
    for (let k = qaLogoIdx; k < Math.min(blocks.length, 65); k++) {
      if (blocks[k].trim().startsWith('› ')) lastCrumb = k;
    }
    if (lastCrumb !== -1) {
      blocks = blocks.slice(lastCrumb + 1);
      if (blocks.length > 2 && isUrlLine(blocks[1]) && /\/category\//i.test(blocks[1])) {
        blocks = blocks.slice(2);
      }
    }
  }

  const ghNavIdx = blocks.findIndex((b, idx) => idx < 15 && /^Navigation Menu$/i.test(b.trim()));
  if (ghNavIdx !== -1) {
    let startIdx = -1;
    for (let k = ghNavIdx; k < Math.min(blocks.length, 380); k++) {
      const t = blocks[k].trim();
      if (/^Repository files navigation$/i.test(t)) {
        startIdx = k + 1;
      } else if (startIdx === -1 && /^README$/i.test(t) && k > 40) {
        startIdx = k + 1;
      }
    }
    if (startIdx !== -1 && startIdx < blocks.length - 5) {
      while (
        startIdx < Math.min(blocks.length, startIdx + 16) &&
        (/^(?:README|Code of conduct|Security|MIT license|Apache-2\.0 license|GPL-[\d.]+ license|BSD-[\d-]+ license|Contributing|Collapse)$/i.test(
          blocks[startIdx].trim()
        ) ||
          isUrlLine(blocks[startIdx]))
      ) {
        startIdx++;
      }
      blocks = blocks.slice(startIdx);
    }
  }

  let trimTop = 0;
  if (
    blocks.length > 10 &&
    /^(?:Skip to (?:main )?content|Toggle navigation|Search|Menu|×|Sign in|Log in)$/i.test((blocks[1] || '').trim())
  ) {
    trimTop = 1;
  }
  while (trimTop < Math.min(blocks.length - 5, 40)) {
    const cur = blocks[trimTop].trim();
    const nxt = (blocks[trimTop + 1] || '').trim();
    if (/^(?:Skip to (?:main )?content|×|Search|Menu|Sign in|Sign up|Log in|Try Claude|Company|News|Home|Blog|Series|Docs|Pricing|Contact)$/i.test(cur)) {
      trimTop += isUrlLine(nxt) ? 2 : 1;
      continue;
    }
    if (isUrlLine(cur)) {
      trimTop += 1;
      continue;
    }
    if (!cur.includes('\n') && cur.length <= 34 && !/[.!?]$/.test(cur) && isUrlLine(nxt) && trimTop < 25) {
      trimTop += 2;
      continue;
    }
    break;
  }
  if (trimTop > 0) blocks = blocks.slice(trimTop);

  // 2) Strip trailing website footer / popups / share chrome (bottom 45%)
  const footerStartFloor = Math.floor(blocks.length * 0.55);
  let cutAt = blocks.length;
  for (let k = footerStartFloor; k < blocks.length; k++) {
    const t = blocks[k].trim();
    if (
      /^Leaving\?\s+Grab the QA Automation Roadmap/i.test(t) ||
      /^Ask QAPulse$/i.test(t) ||
      /^QAPulse Assistant$/i.test(t) ||
      /^Available for new projects$/i.test(t) ||
      /^Footer navigation$/i.test(t) ||
      /^Footer$/i.test(t) ||
      /^Our mission$/i.test(t) ||
      /^You can't perform that action at this time\.$/i.test(t) ||
      /^©\s*20\d{2}\s+(?:Anthropic|GitHub)/i.test(t)
    ) {
      cutAt = Math.min(cutAt, k);
      break;
    }
  }
  blocks = blocks.slice(0, cutAt);

  while (
    blocks.length > 0 &&
    (isShareUrl(blocks[blocks.length - 1]) ||
      /^(?:×|Free Download|Menu|QA|Caught!|Share|Copy link|Privacy|Terms|Editorial|Sitemap|RSS Feed|Log in|Claude\.ai|Claude console)$/i.test(
        blocks[blocks.length - 1].trim()
      ) ||
      (isUrlLine(blocks[blocks.length - 1]) &&
        /\/(?:privacy-policy|terms|editorial-policy|sitemap\.xml|feed)\/?$/i.test(blocks[blocks.length - 1].trim())))
  ) {
    blocks.pop();
  }

  // 3) Remove inline social share URLs & collapse "Label" + "https://..." pairs into Markdown links
  const merged = [];
  for (let i = 0; i < blocks.length; i++) {
    const raw = blocks[i];
    const cur = raw.trim();
    if (isShareUrl(cur) || cur === '×' || cur === '›') continue;
    const nxt = (blocks[i + 1] || '').trim();
    if (!cur.includes('\n') && !isUrlLine(cur) && isUrlLine(nxt) && !isShareUrl(nxt)) {
      const safeLabel = cur.replace(/\[/g, '(').replace(/\]/g, ')');
      merged.push(/^\d{2}\s+/.test(cur) ? `- [${safeLabel}](${nxt})` : `[${safeLabel}](${nxt})`);
      i++;
      continue;
    }
    if (isUrlLine(cur)) {
      const shortDisp = cur.replace(/^https?:\/\/(?:www\.)?/i, '').slice(0, 56);
      merged.push(`[${shortDisp}${cur.length > 64 ? '…' : ''}](${cur})`);
      continue;
    }
    merged.push(raw);
  }

  // Helpers for reconstructing code blocks, ASCII diagrams, and bullet lists
  const isArrowConnector = (b) => /^[↓↑→←⬇⬆│|]+$/.test(b.trim());
  const isTreeOrBoxBlock = (b) => /[├└┌┐┘┤┬┴┼─]{2,}|──>|<──/.test(b);
  const isCodeLikeBlock = (b) => {
    const t = b.trim();
    if (!t || isUrlLine(t) || t.startsWith('[') || t.startsWith('- [')) return false;
    const lines = b.split('\n');
    const hasIndent = lines.some((l) => /^ {2,}\S/.test(l));
    const pyStart =
      /^(?:from\s+[\w.]+\s+import\b|import\s+[\w.]+|def\s+\w+\s*\(|async\s+def\s+\w+\s*\(|class\s+\w+[\(:]|@\w+|return\s+[\{\[\w("']|if\s+__name__|try:|except\b|for\s+\w+\s+in\b|with\s+\w+|assert\s+|raise\s+|print\()/m.test(
        t
      );
    const cliStart =
      /^(?:\$\s*)?(?:pip3?\s+install|uv\s+(?:add|run|pip)|npm\s+(?:install|i|run)|npx\s+|yarn\s+|pnpm\s+|git\s+(?:clone|checkout|commit|push|add|init|status)|curl\s+-|docker\s+|python3?\s+\S+\.py|pytest\b|cd\s+\S+|mkdir\s+|export\s+[A-Z0-9_]+=|claude\s+--)/m.test(
        t
      );
    const envBlock = lines.every((l) => !l.trim() || /^[A-Z][A-Z0-9_]{2,}=\S*/.test(l.trim()) || /^#\s*/.test(l.trim()));
    const jsonBlock = (/^\{[\s\S]*\}$/.test(t) || /^\[[\s\S]*\]$/.test(t)) && /":\s*/.test(t);
    const jsStart = /^(?:const|let|var|function|async function|export\s+(?:default\s+)?(?:function|const|class))\s+\w+/.test(t);
    const assignExpr = /^[a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*)*\s*=\s*(?:StateGraph|ChatOpenAI|ChatAnthropic|SqliteSaver|MemorySaver|ToolNode|builder\.|graph\.|app\.|workflow\.|\[|\{)/.test(
      t
    );
    const callChain = /^(?:builder|graph|workflow|app)\.(?:add_node|add_edge|add_conditional_edges|set_entry_point|set_finish_point|compile|invoke|stream|get_state)\(/.test(
      t
    );
    const codeComment = lines.length >= 2 && /^#\s+\S/.test(t) && (hasIndent || pyStart || assignExpr || callChain);
    if (pyStart || cliStart || jsonBlock || jsStart || assignExpr || callChain || codeComment) return true;
    if (envBlock && lines.some((l) => /^[A-Z][A-Z0-9_]{2,}=/.test(l.trim()))) return true;
    if (hasIndent && lines.length >= 2 && /[=(){}[\]:;]/.test(t)) return true;
    return false;
  };
  const detectCodeLang = (codeText) => {
    if (/^\s*[\{\[]/.test(codeText) && /":\s*/.test(codeText)) return 'json';
    if (/^(?:\$\s*)?(?:pip3?|uv|npm|npx|git|curl|docker|python3?|pytest|cd|mkdir|export|claude)\b/m.test(codeText)) return 'bash';
    if (/^[A-Z][A-Z0-9_]{2,}=/m.test(codeText) && !/\b(?:def|class|import|from)\b/.test(codeText)) return 'env';
    if (/\b(?:const|let|function|=>)\b/.test(codeText)) return 'javascript';
    if (/\b(?:def|class|import|from|return|TypedDict|StateGraph|None|True|False)\b/.test(codeText)) return 'python';
    return 'code';
  };

  // 4) Pass: group ASCII diagrams, code blocks, and colon-introduced bullet lists
  const structured = [];
  let i = 0;
  while (i < merged.length) {
    const cur = merged[i];
    const curTrim = cur.trim();
    const nxt = merged[i + 1];

    // 4a) ASCII flowchart diagram: Node + ↓ + Node (+ ↓ + Node ...)
    if (
      nxt &&
      isArrowConnector(nxt) &&
      !curTrim.includes('\n') &&
      curTrim.length <= 75 &&
      !curTrim.endsWith(':') &&
      !curTrim.startsWith('[')
    ) {
      const diag = [curTrim];
      let j = i + 1;
      while (j < merged.length && isArrowConnector(merged[j])) {
        diag.push(merged[j].trim());
        j++;
        if (j < merged.length && !merged[j].includes('\n') && merged[j].trim().length <= 85 && !isArrowConnector(merged[j])) {
          diag.push(merged[j].trim());
          j++;
        }
      }
      structured.push(`\`\`\`text\n${diag.join('\n')}\n\`\`\``);
      i = j;
      continue;
    }

    // 4b) Standalone tree / box-drawing diagram block
    if (isTreeOrBoxBlock(cur)) {
      const diag = [cur];
      let j = i + 1;
      while (j < merged.length && (isTreeOrBoxBlock(merged[j]) || isArrowConnector(merged[j]))) {
        diag.push(merged[j]);
        j++;
      }
      structured.push(`\`\`\`text\n${diag.join('\n')}\n\`\`\``);
      i = j;
      continue;
    }

    // 4c) Code block (and merge consecutive code blocks separated by blank lines)
    if (isCodeLikeBlock(cur)) {
      const codeParts = [cur];
      let j = i + 1;
      while (j < merged.length && isCodeLikeBlock(merged[j])) {
        codeParts.push(merged[j]);
        j++;
      }
      const combinedCode = codeParts.join('\n\n');
      const lang = detectCodeLang(combinedCode);
      structured.push(`\`\`\`${lang}\n${combinedCode}\n\`\`\``);
      i = j;
      continue;
    }

    // 4d) Intro line ending in ":" followed by 2+ consistent short list items -> Markdown bullet list
    if (
      !curTrim.includes('\n') &&
      curTrim.endsWith(':') &&
      !/^(?:Example|For example|Output|Result|Note|Warning|Tip)\b[^:]*:$/i.test(curTrim)
    ) {
      structured.push(curTrim);
      const listItems = [];
      let j = i + 1;
      let firstEndsPeriod = null;
      while (j < merged.length) {
        const cand = merged[j].trim();
        const candNext = merged[j + 1];
        if (
          cand.includes('\n') ||
          cand.length > 90 ||
          isCodeLikeBlock(merged[j]) ||
          isArrowConnector(cand) ||
          (candNext && isArrowConnector(candNext)) ||
          cand.startsWith('[') ||
          cand.startsWith('- ') ||
          cand.endsWith(':') ||
          cand.endsWith('?') ||
          (cand.split(/[.!?]\s+/).length >= 2 && cand.length > 65)
        ) {
          break;
        }
        const endsPeriod = /\.$/.test(cand);
        if (firstEndsPeriod === null) {
          firstEndsPeriod = endsPeriod;
        } else if (endsPeriod !== firstEndsPeriod) {
          // Punctuation style flipped (e.g. phrase bullets -> prose sentence, or sentence bullets -> next heading)
          break;
        }
        if (firstEndsPeriod && /^(?:Every |This |These |That |However,|Although |Together,|Once |In |As |Overall,)/i.test(cand)) {
          break;
        }
        listItems.push(cand);
        j++;
      }
      if (listItems.length >= 2) {
        structured.push(listItems.map((it) => `- ${it}`).join('\n'));
        i = j;
        continue;
      }
      i++;
      continue;
    }

    structured.push(curTrim);
    i++;
  }

  // 5) Promote clear title & section headings (never touching fenced code blocks or lists)
  const out = [];
  let hasTitle = false;
  const isMetaPillLine = (l) =>
    /^(?:📚|Zero to Hero\b|\d+\s+min read|\d+\s+of\s+\d+\s+published|Day\s+\d+\s+of\s+\d+|Previous|Next|\d+\s+lessons\s+live|\d+%|Complete|·\s*Updated|SK$|Shahnawaz Khan$|[A-Z][a-z]{2}\s+\d{1,2},\s+20\d{2}$)/i.test(
      l
    );
  for (let idx = 0; idx < structured.length; idx++) {
    const cur = structured[idx];
    const nxt = structured[idx + 1] || '';
    if (cur.startsWith('```') || cur.startsWith('#') || cur.startsWith('- ') || cur.startsWith('[')) {
      out.push(cur);
      continue;
    }
    if (isMetaPillLine(cur)) {
      out.push(cur);
      continue;
    }
    if (!hasTitle && !cur.includes('\n') && cur.length >= 10 && cur.length <= 120 && !/[.!?]$/.test(cur)) {
      out.push(`# ${cur}`);
      hasTitle = true;
      continue;
    }
    const looksHeading =
      !cur.includes('\n') &&
      cur.length >= 6 &&
      cur.length <= 86 &&
      !/[.!;:,]$/.test(cur) &&
      !/^https?:\/\//i.test(cur) &&
      (
        /^(?:Step\s+\d+|Lesson\s+\d+|Part\s+\d+|\d{1,2}\.\s+[A-Z]|⚡\s|What\s|Why\s|How\s|When\s|Course Lessons|Quick Answer|Summary|Conclusion|Prerequisites|Architecture|Installation|Usage|Examples|FAQ|Key Takeaways|Creating\s|Building\s|Running\s|Managing\s|Understanding\s|Testing\s|Deploying\s|Debugging\s|Best Practices|Common Pitfalls|The Evolution of)/i.test(
          cur
        ) ||
        (nxt.length >= 90 && !nxt.startsWith('```') && /^[A-Z0-9⚡📌🛠️🎯]/.test(cur) && cur.split(/\s+/).length <= 10)
      );
    if (looksHeading) {
      out.push(`## ${cur}`);
      continue;
    }
    out.push(cur);
  }

  return out.join('\n\n');
}

function renderMarkdownToHtml(md) {
  let src = String(md || '').replace(/\r\n/g, '\n');
  // Strip empty anchor links [](url) and MkDocs pilcrow anchors [¶](#...)
  src = src.replace(/\[\]\([^)]+\)/g, '').replace(/\[¶\]\(#[^)]+\)/g, '');
  // Convert Setext headings (Title\n=== or Title ====) into ATX headings
  src = src.replace(/^([^\n]+)\n={3,}\s*$/gm, '## $1');
  src = src.replace(/^([^\n]+?)\s+={4,}\s*$/gm, '## $1');
  src = src.replace(/^([^\n]+)\n-{3,}\s*$/gm, '### $1');
  const codeBlocks = [];
  const withPlaceholders = src.replace(/```([a-zA-Z0-9_+-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push({ lang: lang || 'code', code: code.replace(/\n$/, '') });
    return `\n@@CODEBLOCK_${idx}@@\n`;
  });

  const renderInline = (text) => {
    let s = escapeHtml(text);
    // Images: ![alt](url)
    s = s.replace(/!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g, '<img src="$2" alt="$1" loading="lazy" referrerpolicy="no-referrer" />');
    // Links: [text](url)
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    // Inline code
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    // Bold & italic
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    return s;
  };

  const lines = withPlaceholders.split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    const cbMatch = trimmed.match(/^@@CODEBLOCK_(\d+)@@$/);
    if (cbMatch) {
      const cb = codeBlocks[Number(cbMatch[1])];
      out.push(
        `<div class="kb-code-wrap"><div class="kb-code-head"><span>${escapeHtml(cb.lang)}</span><button type="button" class="btn-ghost-sm kb-copy-code" data-code="${encodeURIComponent(cb.code)}">复制代码</button></div><pre class="kb-code-pre"><code>${escapeHtml(cb.code)}</code></pre></div>`
      );
      i++;
      continue;
    }

    if (/^---+$|^\*\*\*+$/.test(trimmed)) {
      out.push('<hr />');
      i++;
      continue;
    }

    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const lvl = hMatch[1].length;
      out.push(`<h${lvl}>${renderInline(hMatch[2])}</h${lvl}>`);
      i++;
      continue;
    }

    if (trimmed.startsWith('>')) {
      const bq = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        bq.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      out.push(`<blockquote>${bq.map((l) => renderInline(l)).join('<br />')}</blockquote>`);
      continue;
    }

    // Markdown table
    if (trimmed.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
      const parseRow = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const headers = parseRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      out.push(
        `<div class="kb-table-wrap"><table class="kb-table"><thead><tr>${headers
          .map((h) => `<th>${renderInline(h)}</th>`)
          .join('')}</tr></thead><tbody>${rows
          .map((r) => `<tr>${r.map((c) => `<td>${renderInline(c)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`
      );
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, ''));
        i++;
      }
      out.push(`<ul>${items.map((it) => `<li>${renderInline(it)}</li>`).join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      out.push(`<ol>${items.map((it) => `<li>${renderInline(it)}</li>`).join('')}</ol>`);
      continue;
    }

    // Paragraph
    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^@@CODEBLOCK_\d+@@$/.test(lines[i].trim()) &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>')
    ) {
      para.push(lines[i].trim());
      i++;
    }
    out.push(`<p>${renderInline(para.join(' '))}</p>`);
  }

  return out.join('\n');
}

function resolveNotebookCodeFromUrl(url) {
  if (!url || !state.plan?.notebooks) return null;
  const m = String(url).match(/notebook\.google\.com\/notebook\/([a-zA-Z0-9-]+)/);
  if (!m) return null;
  const nb = state.plan.notebooks.find((n) => n.id === m[1]);
  return nb ? nb.code : null;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ---------- Helpers ---------- */
function formatShortTime(isoStr) {
  if (!isoStr) return '';
  try {
    return new Date(isoStr).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '';
  }
}

function formatClockHHMM(isoStr) {
  if (!isoStr) return '';
  try {
    return new Date(isoStr).toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '';
  }
}

function formatDurationBadge(mins) {
  if (!mins || mins <= 0) return '0m';
  if (mins >= 60) {
    const h = (mins / 60).toFixed(1).replace(/\.0$/, '');
    return `${h}h`;
  }
  return `${mins}m`;
}

function calcCalendarStreak() {
  const activeDates = Object.keys(state.dailyRecords)
    .filter((d) => getDayMinutes(d) > 0 && d <= getLocalDateStr())
    .sort();
  if (!activeDates.length) return 0;

  const set = new Set(activeDates);
  const cursor = new Date();
  if (!set.has(getLocalDateStr(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let streak = 0;
  while (set.has(getLocalDateStr(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/* ---------- Minimal Activity Ring SVG Generator ---------- */
function buildCalendarRingHTML(day, minutes) {
  const goal = getDailyGoalMinutes();
  const ratio = Math.min(1, Math.max(0, minutes / goal));
  const r = 17;
  const C = 2 * Math.PI * r;
  const dashOffset = C * (1 - ratio);
  const strokeColor =
    minutes >= goal ? '#34D399' : minutes > 0 ? '#818CF8' : 'transparent';

  return `
    <div class="cal-ring-wrap">
      <svg class="cal-ring-svg" viewBox="0 0 42 42" aria-hidden="true">
        <circle class="cal-ring-track" cx="21" cy="21" r="${r}" />
        <circle class="cal-ring-arc" cx="21" cy="21" r="${r}" stroke="${strokeColor}" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}" />
      </svg>
      <span class="cal-ring-day">${day}</span>
    </div>`;
}

function buildDetailRingHTML(minutes) {
  const goal = getDailyGoalMinutes();
  const ratio = Math.min(1, Math.max(0, minutes / goal));
  const pct = Math.round(ratio * 100);
  const r = 25;
  const C = 2 * Math.PI * r;
  const dashOffset = C * (1 - ratio);
  const strokeColor =
    minutes >= goal ? '#34D399' : minutes > 0 ? '#818CF8' : 'transparent';

  return `
    <div class="detail-ring-wrap">
      <svg class="detail-ring-svg" viewBox="0 0 62 62" aria-hidden="true">
        <circle class="cal-ring-track" cx="31" cy="31" r="${r}" stroke-width="4.5" />
        <circle class="cal-ring-arc" cx="31" cy="31" r="${r}" stroke="${strokeColor}" stroke-width="4.8" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}" />
      </svg>
      <span class="detail-ring-pct">${pct}%</span>
    </div>`;
}

function getCurriculumLessonByDay(dayNum) {
  const days = state.curriculum?.days;
  if (!Array.isArray(days) || !days.length) return null;
  const clamped = Math.max(1, Math.min(days.length, Number(dayNum) || 1));
  return days.find((d) => Number(d.dayNumber) === clamped) || days[clamped - 1] || null;
}

function resolvePersonalizedBriefEntry(dateStr) {
  const sharedEntries = state.dailyData?.entries || [];
  const sharedEntry = sharedEntries.find((e) => e.date === dateStr) || sharedEntries[0];
  if (!sharedEntry) return null;

  const targetDate = sharedEntry.date;
  const todayStr = getLocalDateStr();
  const userEntry = (state.userDailyData?.entries || []).find((e) => e.date === targetDate) || null;
  const totalCurrDays = state.curriculum?.days?.length || 0;

  if (!totalCurrDays) {
    return userEntry ? { ...userEntry, news: sharedEntry.news || userEntry.news || [] } : sharedEntry;
  }

  const completedDays = recomputeCompletedDays();
  let assignedDay;
  if (targetDate >= todayStr) {
    // Active / today brief: strictly advance by how many earlier dates this user completed all 3 tasks!
    const doneBefore = completedDays.filter((d) => d < targetDate).length;
    assignedDay = Math.min(totalCurrDays, doneBefore + 1);
    state.dayLessonMap = state.dayLessonMap || {};
    state.dayLessonMap[targetDate] = assignedDay;
  } else {
    // Historical date: respect this user's own historical lesson assignment
    const mapped = Number(state.dayLessonMap?.[targetDate] || userEntry?.dayNumber);
    if (Number.isFinite(mapped) && mapped >= 1) {
      assignedDay = Math.min(totalCurrDays, mapped);
    } else if (completedDays.includes(targetDate)) {
      assignedDay = Math.min(totalCurrDays, completedDays.indexOf(targetDate) + 1);
    } else {
      const doneBefore = completedDays.filter((d) => d < targetDate).length;
      assignedDay = Math.min(totalCurrDays, doneBefore + 1);
    }
  }

  const lesson = getCurriculumLessonByDay(assignedDay);
  if (!lesson) {
    return userEntry ? { ...userEntry, news: sharedEntry.news || userEntry.news || [] } : sharedEntry;
  }

  return {
    date: targetDate,
    dayNumber: lesson.dayNumber,
    courseId: lesson.courseId || '',
    lessonNumber: lesson.lessonNumber || lesson.dayNumber,
    badge: lesson.badge,
    headline: `${lesson.headline} · 3 赛道前沿速递`,
    focusNotebook: lesson.focusNotebook,
    focusTrack: lesson.focusTrack,
    mission: lesson.mission,
    missionLinks: lesson.missionLinks,
    // Shared layer: global 3-track news intel (1 fetch serves all users!)
    news: sharedEntry.news || [],
    studyTips: lesson.studyTips,
    practicePlaybook: lesson.practicePlaybook,
    reviewGuide: lesson.reviewGuide || sharedEntry.reviewGuide || null,
  };
}

function getMissionLinksFor(dateStr, mKey) {
  const entry = resolvePersonalizedBriefEntry(dateStr);
  const cfg = entry?.missionLinks?.[mKey];
  if (!cfg) return null;
  if (Array.isArray(cfg.links) && cfg.links.length) return cfg.links;
  return cfg.url ? [{ label: cfg.label || '查看资料', url: cfg.url }] : null;
}

function syncCompletedResourcesToDailyRecords() {
  if (!state.plan?.resources) return;
  const allMap = Object.fromEntries(buildAllResources().map((i) => [i.id, i]));
  let changed = false;

  // 1. Ensure every checked resource has a daily record
  Object.entries(state.completedResources).forEach(([resId, meta]) => {
    const resItem = allMap[resId];
    if (!resItem) return;
    const itemId = `resource::${resId}`;
    const alreadyLogged = Object.values(state.dailyRecords).some((rec) =>
      rec?.items?.some((x) => x.id === itemId)
    );
    if (!alreadyLogged) {
      const dateStr =
        meta?.date ||
        (meta?.completedAt ? getLocalDateStr(new Date(meta.completedAt)) : getLocalDateStr());
      if (!meta.date) state.completedResources[resId] = { ...meta, date: dateStr };
      const rec = ensureDayRecord(dateStr);
      rec.items.unshift({
        id: itemId,
        type: 'resource',
        track: resItem.track || null,
        title: resItem.title,
        url: resItem.url,
        minutes: meta?.minutes || resItem.minutes,
        completedAt: meta?.completedAt || new Date().toISOString(),
      });
      changed = true;
    }
  });

  // 2. Strict 1:1 reconciliation & deduplication between checkbox states and dailyRecords
  const seenGlobalIds = new Set();
  const sortedDates = Object.keys(state.dailyRecords).sort().reverse();
  const liveBriefDates = new Set((state.dailyData?.entries || []).map((e) => e.date));

  sortedDates.forEach((d) => {
    const rec = state.dailyRecords[d];
    if (!rec || !Array.isArray(rec.items)) return;

    // Sort newest first inside the day so dedupe keeps the latest completion
    const ordered = [...rec.items].sort((a, b) =>
      String(b.completedAt || '').localeCompare(String(a.completedAt || ''))
    );
    const seenMissionSlotsOnDay = new Set();
    const cleaned = [];

    ordered.forEach((it) => {
      if (!it?.id) {
        changed = true;
        return;
      }

      // (a) Roadmap task must match state.completedTasks 1:1
      if (it.type === 'task' && it.id.startsWith('task::')) {
        const taskKey = it.id.slice(6);
        if (!state.completedTasks[taskKey] || seenGlobalIds.has(it.id)) {
          changed = true;
          return;
        }
        seenGlobalIds.add(it.id);
        cleaned.push(it);
        return;
      }

      // (b) Curated resource must match state.completedResources 1:1
      if (it.type === 'resource' && it.id.startsWith('resource::')) {
        const resId = it.id.slice(10);
        if (!state.completedResources[resId] || seenGlobalIds.has(it.id)) {
          changed = true;
          return;
        }
        seenGlobalIds.add(it.id);
        cleaned.push(it);
        return;
      }

      // (c) Daily mission must match state.missionsDone 1:1 and never duplicate a slot on the same day
      if (it.type === 'mission' && it.id.startsWith('mission::')) {
        const parts = it.id.split('::');
        const mDate = parts[1];
        const mKey = parts[2];
        const isChecked = Boolean(state.missionsDone?.[mDate]?.[mKey]);
        if (!isChecked) {
          changed = true;
          return;
        }
        // If a pre-update mission from an older brief date (mDate !== d) is sitting in day d's record
        // while day d now has its own brief, drop the stale ghost so record & checkbox status match 1:1
        if (mDate && mDate !== d && liveBriefDates.has(d)) {
          changed = true;
          state.deletedItems[it.id] = new Date().toISOString();
          if (state.missionsDone?.[mDate]?.[mKey]) {
            const existsOnOwnDay = (state.dailyRecords[mDate]?.items || []).some((x) => x.id === it.id);
            if (!existsOnOwnDay) {
              state.missionsDone[mDate][mKey] = false;
            }
          }
          return;
        }
        if (seenGlobalIds.has(it.id) || (mKey && seenMissionSlotsOnDay.has(mKey))) {
          changed = true;
          return;
        }
        seenGlobalIds.add(it.id);
        if (mKey) seenMissionSlotsOnDay.add(mKey);

        // Auto-enrich multi-link chips from current dailyData so older check-ins also display all links
        const latestLinks = getMissionLinksFor(mDate, mKey);
        if (latestLinks && latestLinks.length > 1 && (!Array.isArray(it.links) || it.links.length !== latestLinks.length)) {
          it = { ...it, links: latestLinks };
          changed = true;
        }
        cleaned.push(it);
        return;
      }

      // (d) Other item types (timer, kb): dedupe by exact id within the same day
      const dayKey = `${d}::${it.id}`;
      if (seenGlobalIds.has(dayKey)) {
        changed = true;
        return;
      }
      seenGlobalIds.add(dayKey);
      cleaned.push(it);
    });

    if (cleaned.length !== rec.items.length) changed = true;
    rec.items = cleaned;
  });

  // 3. Reverse check: if missionsDone[mDate][mKey] is true but no matching item exists in dailyRecords, uncheck it to stay 1:1
  Object.entries(state.missionsDone).forEach(([mDate, map]) => {
    if (!map || typeof map !== 'object') return;
    Object.entries(map).forEach(([mKey, val]) => {
      if (!val) return;
      const expectedId = `mission::${mDate}::${mKey}`;
      const exists = Object.values(state.dailyRecords).some((r) =>
        (r?.items || []).some((x) => x.id === expectedId)
      );
      if (!exists) {
        state.missionsDone[mDate][mKey] = false;
        changed = true;
      }
    });
  });

  if (changed) saveLocalState();
}

/* ---------- Renderers ---------- */
function renderHeroTracks() {
  const totalSrc = state.kbIndex?.totalSources || state.plan?.meta?.totalSources || 448;
  const liveEl = $('#live-status-text');
  if (liveEl) {
    liveEl.textContent = `每日 00:30 自动同步更新 · 联动 8 大 NotebookLM 知识库（${totalSrc} 份权威来源）`;
  }
  $('#hero-tracks').innerHTML = state.plan.tracks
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
  const today = getLocalDateStr();
  const goal = getDailyGoalMinutes();
  const todayMins = getDayMinutes(today);
  const todayPct = Math.min(100, Math.round((todayMins / goal) * 100));
  const goalMet = todayMins >= goal;

  const activeDates = Object.keys(state.dailyRecords).filter((d) => getDayMinutes(d) > 0 && d <= today);
  const goalMetDays = activeDates.filter((d) => getDayMinutes(d) >= goal).length;
  const totalMins = activeDates.reduce((s, d) => s + getDayMinutes(d), 0);
  const totalHours = (totalMins / 60).toFixed(1);
  const avgMins = activeDates.length ? Math.round(totalMins / activeDates.length) : 0;

  // Categorized completed item counts across all daily records
  const catCounts = { mission: 0, kb: 0, resource: 0, task: 0, focus: 0, other: 0 };
  let totalItems = 0;
  Object.values(state.dailyRecords).forEach((r) => {
    (r.items || []).forEach((it) => {
      totalItems += 1;
      const t = it.type || 'other';
      if (Object.prototype.hasOwnProperty.call(catCounts, t)) catCounts[t] += 1;
      else catCounts.other += 1;
    });
  });
  const todayItemsCount = (state.dailyRecords[today]?.items || []).length;
  const completedLessonsCount = recomputeCompletedDays().length;
  const streak = calcCalendarStreak();

  // Hero Ring shows Today's Goal Progress (spacious inner label + clear caption below)
  const C = 2 * Math.PI * 66;
  const ringEl = $('#overall-ring');
  if (ringEl) ringEl.style.strokeDashoffset = C * (1 - todayPct / 100);
  $('#overall-percent').textContent = formatDurationBadge(todayMins);

  const pctPill = $('#overall-pct-pill');
  if (pctPill) {
    pctPill.textContent = `${todayPct}%`;
    pctPill.classList.toggle('met', goalMet);
  }
  const captionEl = $('#overall-days-sub');
  if (captionEl) {
    const remainMins = Math.max(0, goal - todayMins);
    captionEl.textContent = goalMet
      ? `✅ 已达今日目标 ${formatDurationBadge(goal)}`
      : `目标 ${formatDurationBadge(goal)} · 还差 ${formatDurationBadge(remainMins)}`;
    captionEl.classList.toggle('met', goalMet);
  }

  // Card 1: Cumulative Study Days & Hours
  $('#kpi-days').textContent = activeDates.length;
  $('#kpi-hours').textContent = totalHours;
  const avgBadge = $('#kpi-avg-badge');
  if (avgBadge) avgBadge.textContent = activeDates.length ? `日均 ${formatDurationBadge(avgMins)}` : '今日起步';
  const studyMetaEl = $('#kpi-study-meta');
  if (studyMetaEl) {
    studyMetaEl.innerHTML = `
      <span class="kpi-micro-chip">🎓 已通关 <strong>${completedLessonsCount}</strong> 课</span>
      <span class="kpi-micro-chip">🏅 达标 <strong>${goalMetDays}</strong> 天</span>
      ${todayItemsCount ? `<span class="kpi-micro-chip">⚡ 今日 <strong>+${todayItemsCount}</strong> 项</span>` : ''}
    `;
  }

  // Card 2: Categorized Completed Items Breakdown
  $('#kpi-items').textContent = totalItems;
  const breakdownEl = $('#kpi-items-breakdown');
  if (breakdownEl) {
    const pills = [
      { cls: 'mission', icon: '🎯', label: '每日任务', count: catCounts.mission, always: true },
      { cls: 'kb', icon: '📖', label: '站内精读', count: catCounts.kb, always: true },
      { cls: 'resource', icon: '⭐', label: '精选资源', count: catCounts.resource, always: true },
      { cls: 'task', icon: '🗺️', label: '路线任务', count: catCounts.task, always: false },
      { cls: 'focus', icon: '⏱️', label: '专注计时', count: catCounts.focus, always: false },
    ].filter((p) => p.always || p.count > 0);
    breakdownEl.innerHTML = pills
      .map(
        (p) =>
          `<span class="kpi-cat-pill ${p.cls}">${p.icon} ${p.label} <strong>${p.count}</strong></span>`
      )
      .join('');
  }

  // Card 3: Live Knowledge Base Source & Track Breakdown
  const notebooks = state.plan?.notebooks || [];
  const kbIdxMap = state.kbIndex?.notebooks || {};
  let totalKbSources = 0;
  let totalZhDocs = 0;
  const trackKb = { coding: 0, bio: 0, hardware: 0 };
  notebooks.forEach((nb) => {
    const meta = kbIdxMap[nb.code];
    const cnt = Number(meta?.fullTextCount || meta?.sourceCount || nb.sources || 0);
    totalKbSources += cnt;
    totalZhDocs += Number(meta?.zhCount || 0);
    if (Object.prototype.hasOwnProperty.call(trackKb, nb.track)) {
      trackKb[nb.track] += cnt;
    }
  });
  const kbSrcEl = $('#kpi-kb-sources');
  if (kbSrcEl && totalKbSources > 0) kbSrcEl.textContent = totalKbSources;
  const kbZhBadge = $('#kpi-kb-zh-badge');
  if (kbZhBadge) {
    kbZhBadge.textContent = totalZhDocs ? `🇨🇳 ${totalZhDocs} 篇中文精读` : `${notebooks.length || 8} 大知识库`;
  }
  const kbBreakEl = $('#kpi-kb-breakdown');
  if (kbBreakEl && totalKbSources > 0) {
    kbBreakEl.innerHTML = `
      <span class="kpi-micro-chip"><i class="kpi-dot indigo"></i>编程 <strong>${trackKb.coding}</strong></span>
      <span class="kpi-micro-chip"><i class="kpi-dot emerald"></i>医疗生物 <strong>${trackKb.bio}</strong></span>
      <span class="kpi-micro-chip"><i class="kpi-dot amber"></i>AIoT硬件 <strong>${trackKb.hardware}</strong></span>
    `;
  }

  $('#streak-badge').textContent = `🔥 连续 ${streak} 天`;

  // Track Curriculum Progress Bars
  const trackWrap = $('#track-progress-list');
  let totalRoadmapTasks = 0;
  let totalRoadmapDone = 0;

  trackWrap.innerHTML = state.plan.tracks
    .map((t) => {
      const trackWeeks = state.plan.weeks.filter((w) => t.weeks.includes(w.week));
      let count = 0;
      let done = 0;
      trackWeeks.forEach((w) => {
        w.tasks.forEach((_, idx) => {
          count++;
          if (state.completedTasks[`w${w.week}-t${idx}`]) done++;
        });
      });
      totalRoadmapTasks += count;
      totalRoadmapDone += done;
      const pct = count ? Math.round((done / count) * 100) : 0;
      return `
        <div class="track-bar-item">
          <div class="row">
            <strong>${t.name}</strong>
            <span class="mono-muted">${done}/${count} (${pct}%)</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${pct}%; background:${t.color}"></div>
          </div>
        </div>`;
    })
    .join('');

  $('#milestone-summary').textContent = `课程任务已完成 ${totalRoadmapDone} / ${totalRoadmapTasks} 项`;
}

/* ---------- Real Calendar + Historical Day Detail ---------- */
function renderCalendar() {
  const year = state.calYear;
  const month = state.calMonth;
  const today = getLocalDateStr();
  $('#cal-month-title').textContent = `${year}年${String(month + 1).padStart(2, '0')}月`;

  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const grid = $('#calendar-grid');
  grid.innerHTML = '';

  for (let i = 0; i < startOffset; i++) {
    const empty = document.createElement('div');
    empty.className = 'cal-empty';
    grid.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isFuture = dateStr > today;
    const isToday = dateStr === today;
    const isSelected = dateStr === state.selectedCalDate;
    const mins = getDayMinutes(dateStr);

    const goal = getDailyGoalMinutes();
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = [
      'cal-cell',
      isFuture ? 'future' : '',
      isToday ? 'today' : '',
      isSelected ? 'selected' : '',
      mins > 0 ? 'has-study' : '',
      mins >= goal ? 'goal-met' : '',
    ]
      .filter(Boolean)
      .join(' ');

    if (isFuture) {
      cell.disabled = true;
      cell.title = `${dateStr}（未来日期不可点击）`;
    } else {
      cell.title = `${dateStr} · 已学习 ${mins} 分钟（点击查看当日详情与总结）`;
      cell.addEventListener('click', () => {
        if (dateStr > getLocalDateStr()) return;
        state.selectedCalDate = dateStr;
        renderCalendar();
        renderDayDetail();
      });
    }

    const label = isFuture ? '' : mins >= goal ? `${formatDurationBadge(mins)} ✓` : mins > 0 ? formatDurationBadge(mins) : '·';
    cell.innerHTML = `
      ${isToday ? '<span class="cal-today-tag">今</span>' : ''}
      ${buildCalendarRingHTML(day, mins)}
      <span class="cal-mins-label">${label}</span>
    `;
    grid.appendChild(cell);
  }
}

function renderDayDetail() {
  const dateStr = state.selectedCalDate;
  const today = getLocalDateStr();
  const rec = state.dailyRecords[dateStr] || { items: [], summary: '' };
  const mins = getDayMinutes(dateStr);
  const pct = Math.min(100, Math.round((mins / getDailyGoalMinutes()) * 100));

  $('#detail-date-badge').textContent = dateStr === today ? 'TODAY · 今日记录' : 'HISTORY · 历史学习日';
  $('#detail-date-title').textContent = `${dateStr} 学习详情`;
  $('#detail-clock-wrap').innerHTML = buildDetailRingHTML(mins);

  $('#detail-stats-strip').innerHTML = `
    <div class="detail-stat-box">
      <span>自动累计时长</span>
      <strong>${mins}m</strong>
    </div>
    <div class="detail-stat-box">
      <span>圆盘进度</span>
      <strong>${pct}%</strong>
    </div>
    <div class="detail-stat-box">
      <span>完成内容项</span>
      <strong>${rec.items.length} 项</strong>
    </div>
  `;

  const typeLabelMap = {
    mission: { text: '今日任务', cls: '' },
    task: { text: '路线任务', cls: '' },
    resource: { text: '精选资源', cls: 'resource' },
    kb: { text: '知识精读', cls: 'resource' },
    timer: { text: '专注计时', cls: 'timer' },
  };

  const listEl = $('#detail-items-list');
  if (!rec.items.length) {
    listEl.innerHTML = `<div class="detail-empty">${dateStr === today ? '今天还没有已完成的任务或专注记录；勾选任务/精选资源或运行专注仪后将自动记录到这里。' : '该历史日暂无已完成的学习内容记录。'}</div>`;
  } else {
    listEl.innerHTML = rec.items
      .map((item) => {
        const badge = typeLabelMap[item.type] || { text: '学习', cls: '' };
        const trackBadgeHtml = item.track ? renderTrackBadge(item.track, true) : '';
        let multiLinks = Array.isArray(item.links) && item.links.length > 1 ? item.links : null;
        if (!multiLinks && item.type === 'mission' && String(item.id || '').startsWith('mission::')) {
          const [, mDate, mKey] = item.id.split('::');
          const resolved = getMissionLinksFor(mDate, mKey);
          if (resolved && resolved.length > 1) multiLinks = resolved;
        }

        if (multiLinks) {
          const chipsHtml = multiLinks
            .map((lk) => {
              if (lk.nbCode) {
                const tab = lk.sourceId ? 'articles' : 'guide';
                return `<button type="button" class="mission-link-chip compact" data-open-kb-code="${escapeHtml(lk.nbCode)}" data-open-kb-tab="${tab}" data-open-kb-src="${escapeHtml(lk.sourceId || '')}" title="站内直达精读">${escapeHtml(lk.label)}</button>`;
              }
              return `<a class="mission-link-chip compact" href="${escapeHtml(lk.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(lk.label)} ↗</a>`;
            })
            .join('');
          return `
            <div class="detail-item has-links">
              <div class="detail-item-top">
                <div class="detail-item-main">
                  <span class="detail-item-type ${badge.cls}">${badge.text}</span>${trackBadgeHtml}
                  <span class="detail-item-title">${escapeHtml(item.title)}</span>
                  <span class="detail-item-meta">${formatClockHHMM(item.completedAt)} · +${item.minutes}m</span>
                </div>
              </div>
              <div class="detail-item-links">${chipsHtml}</div>
            </div>`;
        }

        const inner = `
          <div class="detail-item-main">
            <span class="detail-item-type ${badge.cls}">${badge.text}</span>${trackBadgeHtml}
            <span class="detail-item-title">${escapeHtml(item.title)}</span>
            <span class="detail-item-meta">${formatClockHHMM(item.completedAt)} · +${item.minutes}m</span>
          </div>
          ${item.url ? '<span class="detail-item-arrow">打开 ↗</span>' : ''}
        `;
        return item.url
          ? `<a class="detail-item" href="${item.url}" target="_blank" rel="noopener noreferrer">${inner}</a>`
          : `<div class="detail-item">${inner}</div>`;
      })
      .join('');

    listEl.querySelectorAll('[data-open-kb-code]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openKbReader(btn.dataset.openKbCode, btn.dataset.openKbTab || 'guide', btn.dataset.openKbSrc || null);
      });
    });
  }

  const summaryInput = $('#detail-summary-input');
  if (summaryInput && document.activeElement !== summaryInput) {
    summaryInput.value = rec.summary || '';
  }
  $('#detail-save-state').textContent = '可编辑 · 自动保存';
}

/* ---------- Daily Briefing ---------- */
function isPastDailyBriefDate(dateStr, todayStr = getLocalDateStr()) {
  return Boolean(dateStr && todayStr && String(dateStr) < String(todayStr));
}

function formatReviewAnswerHtml(text) {
  return escapeHtml(String(text || ''))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>');
}

function renderReviewGuideHtml(guide, { context = 'brief', dateStr = '' } = {}) {
  if (!guide || !Array.isArray(guide.referenceAnswer) || !guide.referenceAnswer.length) return '';
  const todayStr = getLocalDateStr();
  const targetDate = dateStr || todayStr;
  const fillLabel =
    context === 'brief'
      ? `📋 一键填入${targetDate === todayStr ? '今日' : '当日'}学习总结`
      : '📝 填入今日学习总结';

  const answersHtml = guide.referenceAnswer
    .map((ans) => `<li class="review-guide-item">${formatReviewAnswerHtml(ans)}</li>`)
    .join('');

  const refs = Array.isArray(guide.sourceRefs) ? guide.sourceRefs : [];
  const refsHtml = refs.length
    ? `
      <div class="review-guide-refs">
        <span class="review-guide-refs-label">📚 对应原文与讲义出处</span>
        <div class="review-guide-refs-chips">
          ${refs
            .map((rf) => {
              if (rf.nbCode) {
                const tab = rf.sourceId ? 'articles' : 'guide';
                return `<button type="button" class="mission-link-chip compact" data-rg-kb-code="${escapeHtml(rf.nbCode)}" data-rg-kb-tab="${tab}" data-rg-kb-src="${escapeHtml(rf.sourceId || '')}" title="打开站内精读原文/讲义">${escapeHtml(rf.label || rf.nbCode)}</button>`;
              }
              if (rf.url) {
                return `<a class="mission-link-chip compact" href="${escapeHtml(rf.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(rf.label || '查看资料')} ↗</a>`;
              }
              return '';
            })
            .join('')}
        </div>
      </div>`
    : '';

  const actionsHtml = guide.summaryTemplate
    ? `
      <div class="review-guide-actions">
        <button type="button" class="review-guide-btn primary" data-rg-fill-summary="${escapeHtml(targetDate)}">${fillLabel}</button>
        <button type="button" class="review-guide-btn" data-rg-copy-template="1">📄 复制复盘模板</button>
      </div>`
    : '';

  return `
    <details class="review-guide-box">
      <summary class="review-guide-summary">
        <span class="review-guide-summary-title">💡 查看参考答案与原文出处</span>
        <span class="review-guide-hint">建议先独立思考 1 分钟</span>
      </summary>
      <div class="review-guide-body">
        ${guide.question ? `<div class="review-guide-q">🎯 核心自测：${formatReviewAnswerHtml(guide.question)}</div>` : ''}
        <ul class="review-guide-list">${answersHtml}</ul>
        ${refsHtml}
        ${actionsHtml}
      </div>
    </details>`;
}

function bindReviewGuideActions(container, guide, { dateStr = '' } = {}) {
  if (!container || !guide) return;

  container.querySelectorAll('[data-rg-kb-code]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openKbReader(btn.dataset.rgKbCode, btn.dataset.rgKbTab || 'guide', btn.dataset.rgKbSrc || null);
    });
  });

  container.querySelectorAll('[data-rg-fill-summary]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const tpl = String(guide.summaryTemplate || '').trim();
      if (!tpl) return;
      const todayStr = getLocalDateStr();
      const targetDate = btn.dataset.rgFillSummary || dateStr || todayStr;
      if (targetDate > todayStr) {
        showToast('⚠️ 未来日期暂不支持写入总结');
        return;
      }
      const rec = ensureDayRecord(targetDate);
      rec.summary = tpl;
      rec.summaryUpdatedAt = new Date().toISOString();
      saveLocalState();
      if (targetDate === todayStr) {
        const noteEl = $('#daily-note-input');
        if (noteEl) noteEl.value = rec.summary;
      }
      if (state.selectedCalDate === targetDate) {
        const detailEl = $('#detail-summary-input');
        if (detailEl) detailEl.value = rec.summary;
        const saveStateEl = $('#detail-save-state');
        if (saveStateEl) saveStateEl.textContent = '✓ 已自动保存';
      }
      showToast(`✅ 已覆盖填入 ${targetDate} 学习总结，建议按自己的话再润色`);
    });
  });

  container.querySelectorAll('[data-rg-copy-template]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const tpl = String(guide.summaryTemplate || '').trim();
      if (!tpl) return;
      try {
        await navigator.clipboard.writeText(tpl);
        showToast('📋 已复制复盘模板到剪贴板');
      } catch {
        showToast('⚠️ 复制失败，请手动选中复制');
      }
    });
  });
}

const BRIEF_WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function getBriefDateParts(dateStr) {
  const m = String(dateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return { md: String(dateStr || ''), weekday: '', isWeekend: false };
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const dow = dt.getDay();
  return {
    md: `${m[2]}-${m[3]}`,
    weekday: BRIEF_WEEKDAYS[dow] || '',
    isWeekend: dow === 0 || dow === 6,
  };
}

function renderDailyBrief() {
  const data = state.dailyData;
  const updated = new Date(data.lastUpdated);
  $('#daily-updated-at').textContent = `最近同步：${updated.toLocaleString('zh-CN', { hour12: false })}`;

  const pills = $('#daily-date-pills');
  const BRIEF_WEEK_SIZE = 7;
  const entries = Array.isArray(data.entries) ? data.entries : [];
  const totalWeekPages = Math.max(1, Math.ceil(entries.length / BRIEF_WEEK_SIZE));
  state.briefWeekPage = Math.min(Math.max(0, state.briefWeekPage || 0), totalWeekPages - 1);
  const startIdx = state.briefWeekPage * BRIEF_WEEK_SIZE;
  const pageSlice = entries.slice(startIdx, startIdx + BRIEF_WEEK_SIZE);
  const displayEntries = [...pageSlice].reverse();
  const hasPrevWeek = state.briefWeekPage < totalWeekPages - 1;
  const hasNextWeek = state.briefWeekPage > 0;

  pills.innerHTML = [
    `<button type="button" class="date-nav-btn" data-brief-week="prev" title="前一周（更早）" aria-label="前一周" ${hasPrevWeek ? '' : 'disabled'}>‹</button>`,
    `<div class="date-pills-track">${displayEntries
      .map((e) => {
        const parts = getBriefDateParts(e.date);
        const cls = `date-pill${e.date === state.selectedBriefDate ? ' active' : ''}${parts.isWeekend ? ' weekend' : ''}`;
        return `<button type="button" class="${cls}" data-date="${e.date}" title="${e.date}${parts.weekday ? `（${parts.weekday}）` : ''}"><span class="date-pill-wk">${parts.weekday}</span><span class="date-pill-md">${parts.md}</span></button>`;
      })
      .join('')}</div>`,
    `<button type="button" class="date-nav-btn" data-brief-week="next" title="后一周（更新）" aria-label="后一周" ${hasNextWeek ? '' : 'disabled'}>›</button>`,
    state.briefWeekPage > 0
      ? `<button type="button" class="date-nav-latest" data-brief-week="latest" title="回到最新一周">最新</button>`
      : '',
  ].join('');

  pills.querySelectorAll('.date-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedBriefDate = btn.dataset.date;
      renderDailyBrief();
    });
  });

  const prevWeekBtn = pills.querySelector('[data-brief-week="prev"]');
  if (prevWeekBtn) {
    prevWeekBtn.addEventListener('click', () => {
      if (!hasPrevWeek) return;
      state.briefWeekPage += 1;
      renderDailyBrief();
    });
  }
  const nextWeekBtn = pills.querySelector('[data-brief-week="next"]');
  if (nextWeekBtn) {
    nextWeekBtn.addEventListener('click', () => {
      if (!hasNextWeek) return;
      state.briefWeekPage -= 1;
      renderDailyBrief();
    });
  }
  const latestWeekBtn = pills.querySelector('[data-brief-week="latest"]');
  if (latestWeekBtn) {
    latestWeekBtn.addEventListener('click', () => {
      state.briefWeekPage = 0;
      state.selectedBriefDate = data.latestDate || entries[0]?.date;
      renderDailyBrief();
    });
  }

  const entry = resolvePersonalizedBriefEntry(state.selectedBriefDate);
  if (!entry) return;
  const todayStr = getLocalDateStr();
  const isPastBrief = isPastDailyBriefDate(entry.date, todayStr);
  const badgeEl = $('#daily-badge');
  const rawBadge = entry.badge || '今日简报';
  badgeEl.textContent = isPastBrief ? `🔒 历史只读 · ${rawBadge}` : rawBadge;
  badgeEl.classList.toggle('readonly', isPastBrief);

  const userPill = $('#daily-user-course-pill');
  if (userPill) {
    const profile = getActiveUserProfile();
    const uname = profile?.username || profile?.id || 'default';
    const totalCurr = state.curriculum?.days?.length || 30;
    const totalPlanned = state.courseTracks?.totalPlannedDays || totalCurr;
    const doneCnt = recomputeCompletedDays().length;
    userPill.textContent = `👤 ${uname} · 个人进度 Day ${entry.dayNumber} / 已导入 ${totalCurr} 课（总 ${totalPlanned} 课 · 已通关 ${doneCnt} 天）`;
  }
  const openCurrBtn = $('#daily-open-curriculum-btn');
  if (openCurrBtn) {
    const importedN = state.curriculum?.days?.length || 0;
    const totalN = state.courseTracks?.totalPlannedDays || importedN;
    openCurrBtn.textContent = `📚 总体课程计划 (${importedN}/${totalN})`;
  }
  $('#daily-headline').textContent = entry.headline;

  const nbMap = Object.fromEntries(state.plan.notebooks.map((n) => [n.code, n]));
  const focusNb = nbMap[entry.focusNotebook] || state.plan.notebooks[0];
  const defaultTrack = entry.focusTrack || focusNb.track || 'coding';
  const mLinks = entry.missionLinks || {};
  const normalizeMissionLinks = (cfg) => {
    if (Array.isArray(cfg?.links) && cfg.links.length) return cfg.links;
    return [{ url: cfg?.url || focusNb.url, label: cfg?.label || `打开 ${focusNb.code}` }];
  };

  const blocks = [
    {
      key: 'input40',
      mins: 40,
      track: mLinks.input40?.track || defaultTrack,
      label: '0:00 – 0:40 · 40分钟输入精读',
      text: entry.mission.input40,
      url: mLinks.input40?.url || focusNb.url,
      linkLabel: mLinks.input40?.label || `打开 ${focusNb.code}`,
      links: normalizeMissionLinks(mLinks.input40),
    },
    {
      key: 'practice60',
      mins: 60,
      track: mLinks.practice60?.track || defaultTrack,
      label: '0:40 – 1:40 · 60分钟动手实战',
      text: entry.mission.practice60,
      url: mLinks.practice60?.url || focusNb.url,
      linkLabel: mLinks.practice60?.label || `打开 ${focusNb.code}`,
      links: normalizeMissionLinks(mLinks.practice60),
    },
    {
      key: 'review20',
      mins: 20,
      track: mLinks.review20?.track || defaultTrack,
      label: '1:40 – 2:00 · 20分钟复盘沉淀',
      text: entry.mission.review20,
      url: mLinks.review20?.url || focusNb.url,
      linkLabel: mLinks.review20?.label || `打开 ${focusNb.code}`,
      links: normalizeMissionLinks(mLinks.review20),
    },
  ];

  const dayMissions = state.missionsDone[entry.date] || {};
  const readonlyBannerHtml = isPastBrief
    ? `<div class="mission-readonly-banner">🔒 正在查看历史日期（${escapeHtml(entry.date)}），任务完成状态已锁定不可修改；资料与站内精读链接仍可正常查阅。</div>`
    : '';
  $('#mission-blocks').innerHTML =
    readonlyBannerHtml +
    blocks
      .map((b) => {
        const done = Boolean(dayMissions[b.key]);
        const hasPlaybook = b.key === 'practice60' && Boolean(entry.practicePlaybook);
        const hasReviewGuide = b.key === 'review20' && Boolean(entry.reviewGuide?.referenceAnswer?.length);
        const hasMulti = b.links.length > 1 || hasPlaybook || hasReviewGuide;
        const itemCls = `mission-item ${done ? 'done' : ''} ${isPastBrief ? 'locked' : ''}`;
        const checkCls = `mission-check ${isPastBrief ? 'locked' : ''}`;
        const checkIcon = done ? '✓' : isPastBrief ? '🔒' : '';
        const checkTitle = isPastBrief
          ? done
            ? '历史日期任务已完成（已锁定，不可修改）'
            : '历史日期任务未完成（已锁定，不可修改）'
          : '点击复选框标记完成';
        const disabledAttr = isPastBrief ? 'disabled aria-disabled="true"' : '';

        if (!hasMulti) {
          return `
            <div class="${itemCls}">
              <button type="button" class="${checkCls}" data-mkey="${b.key}" aria-label="${checkTitle}：${b.label}" title="${checkTitle}" ${disabledAttr}>${checkIcon}</button>
              <a class="mission-body" href="${b.url}" target="_blank" rel="noopener noreferrer">
                <div class="mission-head-line">
                  <span class="mission-head-left">${renderTrackBadge(b.track, true)}<span class="mission-tag">${b.label}</span></span>
                  <span class="item-link-hint">${b.linkLabel} ↗</span>
                </div>
                <div class="mission-text">${b.text}</div>
              </a>
            </div>`;
        }
        const playbookChipHtml = hasPlaybook
          ? `<button type="button" class="mission-link-chip playbook-trigger-chip" data-open-playbook="${escapeHtml(entry.date)}" title="打开零 API Key 保姆级分步实战手册">🛠️ 分步实战手册（零 API Key 可跑）</button>`
          : '';
        const chipsHtml =
          playbookChipHtml +
          b.links
            .map((lk) => {
              if (lk.nbCode) {
                const tab = lk.sourceId ? 'articles' : 'guide';
                return `<button type="button" class="mission-link-chip" data-open-kb-code="${escapeHtml(lk.nbCode)}" data-open-kb-tab="${tab}" data-open-kb-src="${escapeHtml(lk.sourceId || '')}" title="站内直达精读">${escapeHtml(lk.label)}</button>`;
              }
              return `<a class="mission-link-chip" href="${escapeHtml(lk.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(lk.label)} ↗</a>`;
            })
            .join('');
        const reviewGuideHtml = hasReviewGuide
          ? renderReviewGuideHtml(entry.reviewGuide, { context: 'brief', dateStr: entry.date })
          : '';
        return `
          <div class="${itemCls}">
            <button type="button" class="${checkCls}" data-mkey="${b.key}" aria-label="${checkTitle}：${b.label}" title="${checkTitle}" ${disabledAttr}>${checkIcon}</button>
            <div class="mission-body">
              <div class="mission-head-line">
                <span class="mission-head-left">${renderTrackBadge(b.track, true)}<span class="mission-tag">${b.label}</span></span>
                <span class="item-link-hint">${hasPlaybook ? '含分步实操手册 · ' : ''}${hasReviewGuide ? '含折叠参考答案 · ' : ''}${b.links.length} 份参考资料</span>
              </div>
              <div class="mission-text">${b.text}</div>
              <div class="mission-links-row">${chipsHtml}</div>
              ${reviewGuideHtml}
            </div>
          </div>`;
      })
      .join('');

  bindReviewGuideActions($('#mission-blocks'), entry.reviewGuide, { dateStr: entry.date });

  $$('#mission-blocks [data-open-playbook]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPracticePlaybook(btn.dataset.openPlaybook);
    });
  });

  $$('#mission-blocks [data-open-kb-code]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const nbCode = btn.dataset.openKbCode;
      const tab = btn.dataset.openKbTab || 'guide';
      const srcId = btn.dataset.openKbSrc || null;
      openKbReader(nbCode, tab, srcId);
    });
  });

  $$('#mission-blocks .mission-check').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (isPastDailyBriefDate(entry.date)) {
        showToast('🔒 历史日期的任务状态已锁定，不可修改');
        return;
      }
      const k = btn.dataset.mkey;
      const blk = blocks.find((b) => b.key === k);
      state.missionsDone[entry.date] = state.missionsDone[entry.date] || {};
      const alreadyDone = Boolean(state.missionsDone[entry.date][k]);
      const itemId = `mission::${entry.date}::${k}`;

      if (alreadyDone) {
        state.missionsDone[entry.date][k] = false;
        removeCompletedItem(itemId);
        // Also clear any same-slot mission record on entry.date to keep status & log strictly 1:1
        const recDay = state.dailyRecords[entry.date];
        if (recDay?.items) {
          recDay.items = recDay.items.filter(
            (x) => !(x.type === 'mission' && String(x.id || '').split('::')[2] === k)
          );
        }
        showToast('↩ 已取消该阶段任务并移出当日记录');
      } else {
        const chosenMins = await askStudyDuration(`${blk.label}：${blk.text}`, blk.mins, `mission:${k}`);
        if (chosenMins == null) return;
        state.missionsDone[entry.date] = state.missionsDone[entry.date] || {};
        state.missionsDone[entry.date][k] = true;
        recordCompletedItem(
          {
            id: itemId,
            type: 'mission',
            track: blk.track,
            title: `${blk.label}：${blk.text.slice(0, 36)}`,
            url: blk.url,
            links: blk.links,
            minutes: chosenMins,
          },
          entry.date
        );
        fireConfetti();
        showToast(`✅ 已记入 ${entry.date} 学习 +${chosenMins}m`);
      }
      saveLocalState();
      renderDailyBrief();
      renderProgressUI();
      renderCalendar();
      renderDayDetail();
    });
  });

  $('#daily-news-grid').innerHTML = entry.news
    .map(
      (n) => `
      <a class="news-card" data-track="${n.track || 'coding'}" href="${n.url}" target="_blank" rel="noopener noreferrer">
        <div class="news-head-row">
          ${renderTrackBadge(n.track, true)}
          <span class="news-subtag">${n.tag} ↗</span>
        </div>
        <span class="news-title">${n.title}</span>
        <p class="news-summary">${n.summary}</p>
      </a>`
    )
    .join('');

  $('#daily-tips-box').innerHTML = `
    <strong>💡 今日教练提示</strong>
    <ul>${entry.studyTips.map((t) => `<li>${t}</li>`).join('')}</ul>
  `;

  // Sync top right Today's summary input with today's calendar summary
  const dailyNoteEl = $('#daily-note-input');
  if (dailyNoteEl && document.activeElement !== dailyNoteEl) {
    dailyNoteEl.value = state.dailyRecords[getLocalDateStr()]?.summary || '';
  }
}

/* ---------- Roadmap ---------- */
function renderRoadmap() {
  const grid = $('#roadmap-grid');
  const nbMap = Object.fromEntries(state.plan.notebooks.map((n) => [n.code, n]));
  const weeks =
    state.roadmapFilter === 'all'
      ? state.plan.weeks
      : state.plan.weeks.filter((w) => w.track === state.roadmapFilter);

  grid.innerHTML = weeks
    .map((w) => {
      const totalTasks = w.tasks.length;
      const doneTasks = w.tasks.filter((_, idx) => Boolean(state.completedTasks[`w${w.week}-t${idx}`])).length;
      const pct = Math.round((doneTasks / totalTasks) * 100);

      const tasksHtml = w.tasks
        .map((t, idx) => {
          const taskKey = `w${w.week}-t${idx}`;
          const taskRec = state.completedTasks[taskKey];
          const isDone = Boolean(taskRec);
          const fallbackNb = nbMap[w.notebooks[0]];
          const taskUrl = t.link || fallbackNb?.url || '#notebooks';
          const linkLabel = t.linkLabel || (fallbackNb ? `打开 ${fallbackNb.code}` : '查看资料');
          const durNote = isDone && taskRec.minutes ? ` · 已学 ${taskRec.minutes}m` : '';
          return `
            <div class="task-row ${isDone ? 'done' : ''}">
              <button type="button" class="task-check" data-week="${w.week}" data-tidx="${idx}" aria-label="标记完成：${t.title}" title="点击复选框选择学习时长并标记完成">${isDone ? '✓' : ''}</button>
              <a class="task-body" href="${taskUrl}" target="_blank" rel="noopener noreferrer">
                <div class="task-head-line">
                  <span class="task-day-tag">模块 ${idx + 1}${durNote}</span>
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
        <article class="week-card glass spotlight" data-track="${w.track}">
          <div class="week-top">
            <div>
              <div class="week-badge-row">
                ${renderTrackBadge(w.track)}
                <span class="week-badge ${w.track}">阶段 ${w.week}</span>
              </div>
              <h3 class="week-title">${w.title}</h3>
            </div>
            <span class="week-pct">${pct}%</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%; background:${TRACK_META[w.track]?.color || 'var(--indigo)'}"></div></div>
          <div class="week-nb-links">${nbLinksHtml}</div>
          <div class="task-list">${tasksHtml}</div>
          <div class="milestone-bar"><strong>🏆 阶段交付物：</strong>${w.milestone}</div>
        </article>`;
    })
    .join('');

  grid.querySelectorAll('.task-check').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const weekNum = Number(btn.dataset.week);
      const tidx = Number(btn.dataset.tidx);
      const w = state.plan.weeks.find((wk) => wk.week === weekNum);
      const task = w.tasks[tidx];
      const taskKey = `w${weekNum}-t${tidx}`;
      const itemId = `task::${taskKey}`;
      const fallbackNb = nbMap[w.notebooks[0]];

      if (state.completedTasks[taskKey]) {
        const oldDate = state.completedTasks[taskKey].date;
        delete state.completedTasks[taskKey];
        removeCompletedItem(itemId, oldDate);
        showToast(`↩ 已取消任务：${task.title.slice(0, 16)}`);
      } else {
        const chosenMins = await askStudyDuration(`[阶段${weekNum}] ${task.title}`, 40, 'roadmap:task');
        if (chosenMins == null) return;
        const today = getLocalDateStr();
        const now = new Date().toISOString();
        state.completedTasks[taskKey] = { date: today, minutes: chosenMins, completedAt: now };
        recordCompletedItem(
          {
            id: itemId,
            type: 'task',
            track: w.track,
            title: `[阶段${weekNum}] ${task.title}`,
            url: task.link || fallbackNb?.url || null,
            minutes: chosenMins,
            completedAt: now,
          },
          today
        );
        fireConfetti();
        showToast(`✅ 已完成并计入今日 +${chosenMins}m`);
      }
      saveLocalState();
      renderProgressUI();
      renderCalendar();
      renderDayDetail();
      renderRoadmap();
    });
  });

  attachSpotlightListeners();
}

/* ---------- Notebooks & In-Page Knowledge Base Reader ---------- */
function renderNotebooks() {
  $('#notebooks-grid').innerHTML = state.plan.notebooks
    .map(
      (nb) => `
      <article class="nb-card glass spotlight" data-track="${nb.track || 'coding'}" data-nb-code="${nb.code}" tabindex="0" role="button" aria-label="站内精读 ${nb.code} ${nb.title}">
        <div class="nb-top">
          <span class="nb-code">${nb.code}</span>
          ${renderTrackBadge(nb.track, true)}
          <span class="nb-count">${nb.sources} 篇</span>
        </div>
        <h3 class="nb-title">${nb.title}</h3>
        <p class="nb-desc">${nb.description}</p>
        <div class="nb-foot">
          <span>📖 站内精读讲义 · 来源库</span>
          <a class="nb-ext-mini" href="${nb.url}" target="_blank" rel="noopener noreferrer" data-ext-nb="1" title="在 NotebookLM 官网打开">原站 ↗</a>
        </div>
      </article>`
    )
    .join('');

  $$('#notebooks-grid .nb-card').forEach((card) => {
    const code = card.dataset.nbCode;
    card.addEventListener('click', (e) => {
      if (e.target.closest('[data-ext-nb]')) return;
      openKbReader(code, null);
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openKbReader(code, null);
      }
    });
  });
}

function saveCurrentKbScrollPosition(triggerCloud = false) {
  const key = state.kbReader.activeScrollKey;
  if (!key || !state.kbReader.open || state.kbReader.restoringScroll) return;
  const body = $('#kb-reader-body');
  if (!body) return;
  const maxScroll = Math.max(0, body.scrollHeight - body.clientHeight);
  if (maxScroll < 80) return;
  const top = Math.max(0, Math.round(body.scrollTop));
  const ratio = Math.max(0, Math.min(1, top / maxScroll));
  state.kbScrollProgress = state.kbScrollProgress || {};
  if (top <= 16 || ratio < 0.015) {
    if (state.kbScrollProgress[key]) {
      delete state.kbScrollProgress[key];
      saveLocalState(!triggerCloud);
    }
    return;
  }
  state.kbScrollProgress[key] = {
    ratio: Number(ratio.toFixed(4)),
    top,
    updatedAt: new Date().toISOString(),
  };
  // Cap history at newest 200 pages to keep localStorage & Gist lean
  const keys = Object.keys(state.kbScrollProgress);
  if (keys.length > 200) {
    keys
      .sort((a, b) => String(state.kbScrollProgress[a]?.updatedAt || '').localeCompare(String(state.kbScrollProgress[b]?.updatedAt || '')))
      .slice(0, keys.length - 200)
      .forEach((oldKey) => delete state.kbScrollProgress[oldKey]);
  }
  saveLocalState(!triggerCloud);
}

function restoreKbScrollPosition(pageKey, opts = {}) {
  const body = $('#kb-reader-body');
  if (!body) return;
  const prevKey = state.kbReader.activeScrollKey;
  state.kbReader.activeScrollKey = pageKey || null;
  state.kbReader.restoringScroll = true;
  // Immediately reset to top so a brand-new page NEVER flashes at the previous page's bottom
  body.scrollTop = 0;

  const saved = pageKey ? state.kbScrollProgress?.[pageKey] : null;
  if (!saved || !(Number(saved.ratio) > 0.015 || Number(saved.top) > 16)) {
    requestAnimationFrame(() => {
      body.scrollTop = 0;
      state.kbReader.restoringScroll = false;
    });
    return;
  }

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const maxScroll = Math.max(0, body.scrollHeight - body.clientHeight);
      if (maxScroll > 40) {
        const targetTop =
          Number.isFinite(Number(saved.ratio)) && saved.ratio > 0
            ? Math.round(Math.min(1, Math.max(0, saved.ratio)) * maxScroll)
            : Math.min(maxScroll, Number(saved.top) || 0);
        body.scrollTop = targetTop;
        if (opts.showHint && prevKey !== pageKey && saved.ratio >= 0.08) {
          showToast(`📖 已定位到上次阅读进度（${Math.round(saved.ratio * 100)}%）`);
        }
      } else {
        body.scrollTop = 0;
      }
      state.kbReader.restoringScroll = false;
    });
  });
}

function getSavedKbTab(code) {
  const valid = new Set(['guide', 'articles', 'sources', 'map']);
  const t = state.uiTabs?.kbTabByCode?.[code];
  return valid.has(t) ? t : 'guide';
}

function recordKbTabState(code, tab, articleId = undefined) {
  if (!code) return;
  state.uiTabs = normalizeUiTabs(state.uiTabs);
  const valid = new Set(['guide', 'articles', 'sources', 'map']);
  if (valid.has(tab)) {
    state.uiTabs.kbTabByCode[code] = tab;
  }
  if (articleId !== undefined && articleId) {
    state.uiTabs.kbArticleByCode[code] = articleId;
  }
  persistUiTabs(true);
}

function openKbReader(code, tab = null, articleId = null) {
  if (!state.plan?.notebooks) return;
  if (state.kbReader.open) saveCurrentKbScrollPosition(false);
  const exists = state.plan.notebooks.some((n) => n.code === code);
  const targetCode = exists ? code : state.plan.notebooks[0].code;
  const resolvedTab = tab || getSavedKbTab(targetCode);
  const resolvedArticleId =
    articleId || (resolvedTab === 'articles' ? state.uiTabs?.kbArticleByCode?.[targetCode] || null : null);
  state.kbReader.code = targetCode;
  state.kbReader.tab = resolvedTab;
  state.kbReader.articleId = resolvedArticleId;
  state.kbReader.sourceSearch = '';
  state.kbReader.activeScrollKey = null;
  state.kbReader.open = true;
  recordKbTabState(targetCode, resolvedTab, resolvedArticleId || undefined);
  const modal = $('#kb-reader-modal');
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  renderKbReader();
}

function closeKbReader() {
  saveCurrentKbScrollPosition(true);
  state.kbReader.activeScrollKey = null;
  state.kbReader.open = false;
  $('#kb-reader-modal').classList.add('hidden');
  document.body.style.overflow = '';
}

async function renderKbReader() {
  const code = state.kbReader.code;
  const nb = state.plan.notebooks.find((n) => n.code === code) || state.plan.notebooks[0];
  const idxMeta = state.kbIndex?.notebooks?.[code];
  const body = $('#kb-reader-body');
  const sideSub = $('#kb-sidebar-sub');

  // Render header + left 8-notebook sidebar immediately using tiny index.json
  $('#kb-reader-title').textContent = nb.title;
  $('#kb-ext-link').href = nb.url;

  const totalCountInit = idxMeta?.sourceCount ?? nb.sources;
  const ftCountInit = idxMeta?.fullTextCount ?? 0;
  const ytCountInit = idxMeta?.youtubeCount ?? 0;
  const zhCountInit = idxMeta?.zhCount ?? 0;
  $('#kb-meta-row').innerHTML = `
    ${renderTrackBadge(nb.track)}
    <span class="nb-code">${nb.code}</span>
    <span class="nb-count">${totalCountInit} 篇有效来源</span>
    ${idxMeta?.readingMinutes ? `<span class="nb-count">约 ${idxMeta.readingMinutes} 分钟精读</span>` : ''}
    ${ftCountInit ? `<span class="kb-source-inpage-badge">📄 已同步 ${ftCountInit} 篇原文${ytCountInit ? ` · 🎬 ${ytCountInit} 视频` : ''}</span>` : ''}
    ${zhCountInit ? `<span class="kb-source-inpage-badge zh">🇨🇳 含 ${zhCountInit} 篇中文分析+译文</span>` : ''}
  `;
  $('#kb-sources-badge').textContent = totalCountInit;
  $('#kb-articles-badge').textContent = ftCountInit || totalCountInit;

  $('#kb-switcher').innerHTML = state.plan.notebooks
    .map((n) => {
      const nIdx = state.kbIndex?.notebooks?.[n.code];
      const cnt = nIdx?.fullTextCount || nIdx?.sourceCount || n.sources;
      const shortName = n.title.replace(/^\d+\.\s*/, '');
      return `
        <button type="button" class="kb-nav-item ${n.code === code ? 'active' : ''}" data-nb="${n.code}">
          <span class="kb-nav-left">
            <i class="track-pill-dot ${n.track || 'coding'}"></i>
            <span class="kb-nav-text">
              <span class="kb-nav-code">${n.code}</span>
              <span class="kb-nav-name" title="${escapeHtml(shortName)}">${escapeHtml(shortName)}</span>
            </span>
          </span>
          ${cnt ? `<span class="kb-nav-badge">${cnt}篇</span>` : ''}
        </button>`;
    })
    .join('');

  $$('#kb-switcher .kb-nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      saveCurrentKbScrollPosition(true);
      const nextCode = btn.dataset.nb;
      const savedTab = state.uiTabs?.kbTabByCode?.[nextCode];
      const nextTab = savedTab || state.kbReader.tab || 'guide';
      state.kbReader.code = nextCode;
      state.kbReader.tab = nextTab;
      state.kbReader.articleId =
        nextTab === 'articles' ? state.uiTabs?.kbArticleByCode?.[nextCode] || null : null;
      state.kbReader.sourceSearch = '';
      state.kbReader.sourceKindFilter = 'all';
      state.kbReader.sideSearch = '';
      recordKbTabState(nextCode, nextTab, state.kbReader.articleId || undefined);
      renderKbReader();
    });
  });

  $$('#kb-tabs .kb-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.tab === state.kbReader.tab);
  });

  // Lazy-load per-notebook guide JSON
  let doc = state.kbCache[code];
  if (!doc) {
    sideSub.innerHTML = '';
    body.innerHTML = `<div class="kb-loading-state">⏳ 正在按需加载 ${nb.code} 精读数据...</div>`;
    doc = await ensureKbDocLoaded(code);
    if (!state.kbReader.open || state.kbReader.code !== code) return;
  }
  if (!doc) {
    sideSub.innerHTML = '';
    body.innerHTML = `<div class="detail-empty">精读数据尚未加载，请刷新页面或点击右上角前往 NotebookLM 查看。</div>`;
    return;
  }

  const allSources = doc.sources || [];
  const fullTextSources = allSources.filter((s) => s.hasContent);
  const ytSources = fullTextSources.filter((s) => s.kind === 'youtube');
  $('#kb-sources-badge').textContent = allSources.length;
  $('#kb-articles-badge').textContent = fullTextSources.length;

  const bindCodeCopy = () => {
    body.querySelectorAll('.kb-copy-code').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(decodeURIComponent(btn.dataset.code));
          showToast('📋 代码已复制到剪贴板');
        } catch {
          showToast('请手动选中复制');
        }
      });
    });
  };

  if (state.kbReader.tab === 'guide') {
    const tocItems = [
      { id: 'kb-sec-tldr', label: '核心心智模型' },
      { id: 'kb-sec-arch', label: '知识体系架构' },
      ...(doc.sections || []).map((s) => ({ id: `kb-sec-${s.id}`, label: s.title.replace(/^[一二三四五六]、/, '') })),
      { id: 'kb-sec-lab', label: '60分钟动手实战' },
      { id: 'kb-sec-quiz', label: '主动回忆自测' },
    ];

    sideSub.innerHTML = `
      <div class="kb-toc" aria-label="本篇目录">
        <span class="kb-toc-label">本篇目录</span>
        ${tocItems.map((it) => `<a href="#${it.id}" data-toc-target="${it.id}">${escapeHtml(it.label)}</a>`).join('')}
      </div>`;

    sideSub.querySelectorAll('[data-toc-target]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const target = body.querySelector(`#${a.dataset.tocTarget}`);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    const sectionsHtml = (doc.sections || [])
      .map((sec) => {
        const bulletsHtml = sec.bullets?.length
          ? `<ul class="kb-bullets">${sec.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
          : '';
        const tableHtml = sec.table
          ? `<div class="kb-table-wrap"><table class="kb-table">
              <thead><tr>${sec.table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
              <tbody>${sec.table.rows
                .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`)
                .join('')}</tbody>
            </table></div>`
          : '';
        const codeHtml = sec.code
          ? `<div class="kb-code-wrap">
              <div class="kb-code-head">
                <span>工程参考代码</span>
                <button type="button" class="btn-ghost-sm kb-copy-code" data-code="${encodeURIComponent(sec.code)}">复制代码</button>
              </div>
              <pre class="kb-code-pre">${escapeHtml(sec.code)}</pre>
            </div>`
          : '';
        const pitfallHtml = sec.pitfall
          ? `<div class="kb-pitfall"><strong>⚠️ 工程避坑：</strong>${escapeHtml(sec.pitfall)}</div>`
          : '';
        return `
          <section class="kb-section" id="kb-sec-${sec.id}">
            <h3>${escapeHtml(sec.title)}</h3>
            <p class="kb-lead">${escapeHtml(sec.summary)}</p>
            ${bulletsHtml}${tableHtml}${codeHtml}${pitfallHtml}
          </section>`;
      })
      .join('');

    const labHtml = doc.handsOnLab
      ? `<section class="kb-lab-card" id="kb-sec-lab">
          <h3>🛠️ ${escapeHtml(doc.handsOnLab.title)}</h3>
          <p class="kb-lead">${escapeHtml(doc.handsOnLab.goal)}</p>
          <ol class="kb-lab-steps">${doc.handsOnLab.steps.map((st) => `<li>${escapeHtml(st)}</li>`).join('')}</ol>
          <div class="kb-lab-out"><strong>验收标准：</strong>${escapeHtml(doc.handsOnLab.expectedOutput)}</div>
        </section>`
      : '';

    const quizHtml = doc.selfCheck?.length
      ? `<section class="kb-section" id="kb-sec-quiz">
          <h3>🧠 主动回忆自测（点击展开参考解析）</h3>
          <div class="kb-quiz-list">
            ${doc.selfCheck
              .map(
                (q, idx) => `
                <details class="kb-quiz-item">
                  <summary>Q${idx + 1}. ${escapeHtml(q.q)}</summary>
                  <p>${escapeHtml(q.a)}</p>
                </details>`
              )
              .join('')}
          </div>
        </section>`
      : '';

    const quickArtsHtml = fullTextSources.length
      ? `<div class="kb-stage-banner">
          <span><strong>📄 ${nb.code} 已全量同步 ${fullTextSources.length} 篇站内原文</strong>${ytSources.length ? `（含 <strong>🎬 ${ytSources.length} 个 YouTube 视频站内播放 + 字幕</strong>）` : ''}，按需懒加载秒开阅读。</span>
          <button type="button" class="btn btn-secondary btn-sm" id="kb-jump-articles-btn">进入全库原文 →</button>
        </div>`
      : '';

    const todayGuideStr = getLocalDateStr();
    const existingGuideRec = (state.dailyRecords[todayGuideStr]?.items || []).find(
      (x) => x.id === `kb::${nb.code}::${todayGuideStr}`
    );
    const guideBtnLabel = existingGuideRec
      ? `✅ 今日已记入 (+${existingGuideRec.minutes}m) · 修改时长`
      : '✓ 记入今日精读打卡';
    body.innerHTML = `
      <div class="kb-guide-layout">
        <article class="kb-prose">
          ${quickArtsHtml}
          <div class="kb-tldr" id="kb-sec-tldr" data-track="${nb.track || 'coding'}">
            <div class="kb-tldr-head">CORE MENTAL MODEL · 一句话精华</div>
            <p>${escapeHtml(doc.tldr)}</p>
          </div>
          <div class="kb-arch-card" id="kb-sec-arch">
            <div class="kb-arch-head"><span>知识体系架构图</span><span>${nb.code}</span></div>
            <pre class="kb-arch-pre">${escapeHtml(doc.architectureDiagram)}</pre>
          </div>
          ${sectionsHtml}
          ${labHtml}
          ${quizHtml}
          <div class="kb-checkin-bar">
            <div>
              <strong>读完这份精读讲义了吗？</strong>
              <div class="mono-muted">点击右侧按钮选择实际精读时长，直接记入今日打卡圆盘与完成清单。</div>
            </div>
            <button type="button" class="btn btn-success btn-sm" id="kb-log-study-btn">${guideBtnLabel}</button>
          </div>
        </article>
      </div>`;

    bindCodeCopy();

    const jumpArtsBtn = body.querySelector('#kb-jump-articles-btn');
    if (jumpArtsBtn) {
      jumpArtsBtn.addEventListener('click', () => {
        saveCurrentKbScrollPosition(true);
        state.kbReader.tab = 'articles';
        state.kbReader.articleId = state.uiTabs?.kbArticleByCode?.[nb.code] || fullTextSources[0]?.id || null;
        recordKbTabState(nb.code, 'articles', state.kbReader.articleId || undefined);
        renderKbReader();
      });
    }

    const logBtn = body.querySelector('#kb-log-study-btn');
    if (logBtn) {
      logBtn.addEventListener('click', async () => {
        const chosenMins = await askStudyDuration(`站内精读 · ${nb.code} ${nb.title}`, doc.readingMinutes || 30, 'kb:guide');
        if (chosenMins == null) return;
        const today = getLocalDateStr();
        recordCompletedItem(
          {
            id: `kb::${nb.code}::${today}`,
            type: 'kb',
            track: nb.track || 'coding',
            title: `站内精读：${nb.code} ${nb.title}`,
            url: nb.url,
            minutes: chosenMins,
            completedAt: new Date().toISOString(),
          },
          today
        );
        fireConfetti();
        logBtn.textContent = `✅ 今日已记入 (+${chosenMins}m) · 修改时长`;
        renderProgressUI();
        renderCalendar();
        renderDayDetail();
        showToast(`✅ 已记入今日学习 +${chosenMins}m`);
      });
    }
    restoreKbScrollPosition(`guide::${nb.code}`, { showHint: true });
  } else if (state.kbReader.tab === 'articles') {
    if (!fullTextSources.length) {
      sideSub.innerHTML = '';
      body.innerHTML = `<div class="detail-empty">${nb.code} 暂无已同步原文，可在「全部来源」中直接查看原链接。</div>`;
      return;
    }

    // Lazy-load per-notebook full-text sources + Chinese analysis/translation pack in parallel
    let srcPayload = state.kbSourcesCache[code];
    let zhPayload = Object.prototype.hasOwnProperty.call(state.kbZhCache, code)
      ? state.kbZhCache[code]
      : undefined;
    if (!srcPayload || zhPayload === undefined) {
      body.innerHTML = `<div class="kb-loading-state">⏳ 正在按需懒加载 ${nb.code} 全库原文${idxMeta?.zhCount ? '与中文精读包' : ''}（加载后内存缓存，秒速切换）...</div>`;
      [srcPayload, zhPayload] = await Promise.all([
        srcPayload ? Promise.resolve(srcPayload) : ensureKbSourcesLoaded(code),
        zhPayload !== undefined ? Promise.resolve(zhPayload) : ensureKbZhLoaded(code),
      ]);
      if (!state.kbReader.open || state.kbReader.code !== code || state.kbReader.tab !== 'articles') return;
    }

    const activeMeta = fullTextSources.find((s) => s.id === state.kbReader.articleId) || fullTextSources[0];
    state.kbReader.articleId = activeMeta.id;
    if (state.uiTabs?.kbArticleByCode?.[code] !== activeMeta.id) {
      recordKbTabState(code, 'articles', activeMeta.id);
    }
    const activeContent = srcPayload?.contents?.[activeMeta.id];
    const zhItemsMap = zhPayload?.items || {};
    const zhEntry = zhItemsMap[activeMeta.id] || null;
    const zhAvailableCount = Object.keys(zhItemsMap).length;

    const renderSideSources = () => {
      const sq = state.kbReader.sideSearch.trim().toLowerCase();
      const filteredSide = sq
        ? fullTextSources.filter((s) => {
            const zt = zhItemsMap[s.id]?.zhTitle || '';
            return `${s.title} ${zt} ${s.domain}`.toLowerCase().includes(sq);
          })
        : fullTextSources;
      const listHtml = filteredSide
        .map((s) => {
          const icon = s.kind === 'youtube' ? '🎬 ' : '';
          const isCur = s.id === state.kbReader.articleId;
          const zItem = zhItemsMap[s.id];
          const displayTitle = zItem?.zhTitle || s.title;
          const zhTag = zItem ? '<span class="kb-side-zh-tag" title="含中文实战分析与中文版原文">中</span>' : '';
          return `<a href="#" data-jump-src="${s.id}" class="kb-side-src-link ${isCur ? 'active' : ''}" title="${escapeHtml(displayTitle)}${zItem ? `\n${s.title}` : ''}"><span>${icon}${escapeHtml(displayTitle.slice(0, 22))}${displayTitle.length > 22 ? '…' : ''}</span>${zhTag}</a>`;
        })
        .join('');
      const wrap = sideSub.querySelector('#kb-side-src-list');
      if (wrap) wrap.innerHTML = listHtml || `<span class="mono-muted" style="padding:6px 8px">无匹配来源</span>`;
      sideSub.querySelectorAll('[data-jump-src]').forEach((a) => {
        a.addEventListener('click', (e) => {
          e.preventDefault();
          saveCurrentKbScrollPosition(true);
          state.kbReader.articleId = a.dataset.jumpSrc;
          recordKbTabState(code, 'articles', state.kbReader.articleId);
          renderKbReader();
        });
      });
    };

    sideSub.innerHTML = `
      <div class="kb-toc" aria-label="${nb.code} 已同步全文">
        <span class="kb-toc-label">${nb.code} 全库原文 (${fullTextSources.length})</span>
        <input type="text" id="kb-side-src-search" class="kb-side-search" value="${escapeHtml(state.kbReader.sideSearch)}" placeholder="按中英文标题筛选..." />
        <div id="kb-side-src-list" style="display:flex;flex-direction:column;gap:2px"></div>
      </div>`;
    renderSideSources();
    sideSub.querySelector('#kb-side-src-search')?.addEventListener('input', (e) => {
      state.kbReader.sideSearch = e.target.value;
      renderSideSources();
    });

    const isYt = activeMeta.kind === 'youtube' && activeMeta.youtubeId;
    const ytEmbedHtml = isYt
      ? `<div class="kb-yt-player-wrap">
          <iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(activeMeta.youtubeId)}?rel=0" title="${escapeHtml(activeMeta.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>
        </div>
        <div class="kb-transcript-head">
          <strong>📝 YouTube 视频完整字幕（由 NotebookLM 自动提取）</strong>
          <span>共 ${(activeContent?.charCount || activeMeta.charCount || 0).toLocaleString()} 字 · 可边看上方视频边对照精读</span>
        </div>`
      : '';

    const rawText = activeContent?.text || '暂无已同步正文内容，请点击右上角查看原网页。';
    const hasZh = Boolean(zhEntry && zhEntry.zhContent);
    const articleLangKey = `${code}::${activeMeta.id}`;
    const savedArticleLang =
      state.uiTabs?.kbArticleLangByKey?.[articleLangKey] ||
      state.uiTabs?.kbArticleLangMode ||
      state.kbReader.articleLangMode ||
      getAppConfig().reader?.defaultArticleLangMode ||
      'zh';
    const validLangs = new Set(['zh', 'en', 'bilingual']);
    const resolvedLangPref = validLangs.has(savedArticleLang) ? savedArticleLang : 'zh';
    const activeLangMode = hasZh ? resolvedLangPref : 'en';
    if (hasZh) state.kbReader.articleLangMode = activeLangMode;

    const analysisHtml = zhEntry?.analysis
      ? `<section class="kb-analysis-card ${state.kbReader.analysisCollapsed ? 'collapsed' : ''}" id="kb-analysis-card">
          <div class="kb-analysis-head">
            <div class="kb-analysis-title-wrap">
              <span class="kb-analysis-pill">🧭 中文实战分析</span>
              <span class="kb-analysis-sub">核心观点 · 关键技术要点 · 动手实操指南</span>
            </div>
            <button type="button" class="btn-ghost-sm" id="kb-toggle-analysis-btn">${state.kbReader.analysisCollapsed ? '展开分析 ▾' : '收起 ▴'}</button>
          </div>
          <div class="kb-analysis-body">
            <div class="kb-analysis-tldr">
              <span class="kb-analysis-kicker">核心主旨 · TL;DR</span>
              <p>${escapeHtml(zhEntry.analysis.tldr)}</p>
            </div>
            <div class="kb-analysis-grid">
              <div class="kb-analysis-col">
                <h4>📌 关键技术要点</h4>
                <ul>${(zhEntry.analysis.keyPoints || []).map((pt) => `<li>${escapeHtml(pt)}</li>`).join('')}</ul>
              </div>
              <div class="kb-analysis-col practice">
                <h4>🛠️ 动手实践操作</h4>
                <ol>${(zhEntry.analysis.practiceSteps || []).map((st) => `<li>${escapeHtml(st)}</li>`).join('')}</ol>
              </div>
            </div>
            ${zhEntry.analysis.pitfalls ? `<div class="kb-analysis-pitfall"><strong>⚠️ 工程避坑与适用边界：</strong>${escapeHtml(zhEntry.analysis.pitfalls)}</div>` : ''}
          </div>
        </section>`
      : `<div class="kb-zh-pending-banner">📚 <strong>${nb.code}</strong> 该篇非课程补充来源的中文译文将在后续按需补齐；当前可先阅读英文原文${isYt ? '与视频字幕' : ''}（<strong>NB-1 全部 63 篇</strong>及全站 <strong>Day 1–30 全部已上线课程</strong>均已配备中文实战分析与双语精读）。</div>`;

    const langToolbarHtml = hasZh
      ? `<div class="kb-lang-toolbar">
          <div class="kb-lang-seg" role="tablist" aria-label="原文语言视图切换">
            <button type="button" class="kb-lang-btn ${activeLangMode === 'zh' ? 'active' : ''}" data-lang-mode="zh" role="tab" aria-selected="${activeLangMode === 'zh'}">🇨🇳 中文版</button>
            <button type="button" class="kb-lang-btn ${activeLangMode === 'en' ? 'active' : ''}" data-lang-mode="en" role="tab" aria-selected="${activeLangMode === 'en'}">🇺🇸 英文原文</button>
            <button type="button" class="kb-lang-btn ${activeLangMode === 'bilingual' ? 'active' : ''}" data-lang-mode="bilingual" role="tab" aria-selected="${activeLangMode === 'bilingual'}">⚖️ 双语对照</button>
          </div>
          <span class="kb-lang-meta">
            ${
              activeLangMode === 'zh'
                ? `中文精译 · 约 ${(zhEntry.zhCharCount || zhEntry.zhContent.length).toLocaleString()} 字`
                : activeLangMode === 'en'
                  ? `英文原文 · 约 ${(activeContent?.charCount || activeMeta.charCount || 0).toLocaleString()} 字`
                  : '左右分栏对照阅读 · 完整保留代码块与表格'
            }
          </span>
        </div>`
      : '';

    let articleBodyHtml = '';
    const isNativeMd = activeContent?.format === 'markdown';
    const cleanedEnText = isNativeMd ? rawText : cleanRawEnglishForReader(rawText, activeMeta);
    if (hasZh && activeLangMode === 'zh') {
      articleBodyHtml = `<article class="kb-md-article">${renderMarkdownToHtml(zhEntry.zhContent)}</article>`;
    } else if (hasZh && activeLangMode === 'bilingual') {
      articleBodyHtml = `
        <div class="kb-bilingual-grid">
          <div class="kb-bilingual-col">
            <div class="kb-bilingual-col-head">🇨🇳 中文版原文</div>
            <article class="kb-md-article">${renderMarkdownToHtml(zhEntry.zhContent)}</article>
          </div>
          <div class="kb-bilingual-col">
            <div class="kb-bilingual-col-head">🇺🇸 英文原文${isNativeMd ? '（原网页结构）' : '（已清理重排）'}</div>
            <article class="kb-md-article">${renderMarkdownToHtml(cleanedEnText)}</article>
          </div>
        </div>`;
    } else {
      articleBodyHtml = `<article class="kb-md-article">${renderMarkdownToHtml(cleanedEnText)}</article>`;
    }

    const extBtnHtml = activeMeta.url
      ? `<a class="btn btn-secondary btn-sm" href="${activeMeta.url}" target="_blank" rel="noopener noreferrer" data-ext-nb="1">${isYt ? '在 YouTube 打开 ↗' : '查看原网页 ↗'}</a>`
      : '';

    const primaryTitle = zhEntry?.zhTitle || activeMeta.title;
    const origSubTitle = zhEntry?.zhTitle
      ? `<div class="kb-article-orig-title">${escapeHtml(activeMeta.title)}</div>`
      : '';

    body.innerHTML = `
      <div class="kb-guide-layout ${hasZh && activeLangMode === 'bilingual' ? 'bilingual-wide' : ''}">
        <div class="kb-stage-banner">
          <span><strong>📦 ${nb.code} 分文件懒加载原文库</strong>：已收录 <strong>${fullTextSources.length}</strong> 篇有效全文${ytSources.length ? `（含 <strong>${ytSources.length}</strong> 个视频）` : ''}${zhAvailableCount ? ` · 🇨🇳 <strong>${zhAvailableCount}</strong> 篇含中文实战分析与译文` : ''}。</span>
          <button type="button" class="btn-ghost-sm" id="kb-back-sources-btn">← 返回来源目录</button>
        </div>
        <div class="kb-article-header">
          <div>
            <h3>${isYt ? '🎬 ' : ''}${escapeHtml(primaryTitle)}</h3>
            ${origSubTitle}
            <div class="kb-meta-row" style="margin-bottom:0">
              ${renderTrackBadge(nb.track, true)}
              <span class="nb-count">${escapeHtml(activeMeta.domain || 'NotebookLM 来源')}</span>
              <span class="nb-count">约 ${activeMeta.readingMinutes || 5} 分钟 · ${(activeMeta.charCount || 0).toLocaleString()} 字</span>
            </div>
          </div>
          ${extBtnHtml}
        </div>
        ${ytEmbedHtml}
        ${analysisHtml}
        ${langToolbarHtml}
        ${articleBodyHtml}
        <div class="kb-checkin-bar" style="margin-top:30px">
          <div>
            <strong>${isYt ? '看完并精读完这个视频了吗？' : '精读完这篇原文了吗？'}</strong>
            <div class="mono-muted">点击记录实际学习时长，直接计入今日打卡圆盘与完成清单。</div>
          </div>
          <button type="button" class="btn btn-success btn-sm" id="kb-log-art-btn">${(() => {
            const td = getLocalDateStr();
            const ex = (state.dailyRecords[td]?.items || []).find((x) => x.id === `kb-art::${activeMeta.id}::${td}`);
            return ex ? `✅ 今日已记入 (+${ex.minutes}m) · 修改时长` : `✓ 记入今日${isYt ? '视频' : '原文'}精读`;
          })()}</button>
        </div>
      </div>`;

    bindCodeCopy();

    body.querySelector('#kb-toggle-analysis-btn')?.addEventListener('click', () => {
      state.kbReader.analysisCollapsed = !state.kbReader.analysisCollapsed;
      const card = body.querySelector('#kb-analysis-card');
      const btn = body.querySelector('#kb-toggle-analysis-btn');
      if (card) card.classList.toggle('collapsed', state.kbReader.analysisCollapsed);
      if (btn) btn.textContent = state.kbReader.analysisCollapsed ? '展开分析 ▾' : '收起 ▴';
    });

    body.querySelectorAll('[data-lang-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.langMode;
        if (nextMode === activeLangMode) return;
        saveCurrentKbScrollPosition(false);
        state.kbReader.articleLangMode = nextMode;
        state.uiTabs = normalizeUiTabs(state.uiTabs);
        state.uiTabs.kbArticleLangMode = nextMode;
        state.uiTabs.kbArticleLangByKey[articleLangKey] = nextMode;
        persistUiTabs(true);
        renderKbReader();
      });
    });

    body.querySelector('#kb-back-sources-btn')?.addEventListener('click', () => {
      saveCurrentKbScrollPosition(true);
      state.kbReader.tab = 'sources';
      recordKbTabState(code, 'sources');
      renderKbReader();
    });

    const logArtBtn = body.querySelector('#kb-log-art-btn');
    if (logArtBtn) {
      logArtBtn.addEventListener('click', async () => {
        const defaultMins = isYt ? 30 : Math.max(10, Math.round((activeMeta.readingMinutes || 15) / 10) * 10 || 20);
        const chosenMins = await askStudyDuration(
          `${isYt ? '视频精读' : '原文精读'}：${activeMeta.title}`,
          defaultMins,
          isYt ? 'kb:youtube' : 'kb:article'
        );
        if (chosenMins == null) return;
        const today = getLocalDateStr();
        recordCompletedItem(
          {
            id: `kb-art::${activeMeta.id}::${today}`,
            type: 'kb',
            track: nb.track || 'coding',
            title: `${isYt ? '视频精读' : '原文精读'}：${activeMeta.title}`,
            url: activeMeta.url || nb.url,
            minutes: chosenMins,
            completedAt: new Date().toISOString(),
          },
          today
        );
        fireConfetti();
        logArtBtn.textContent = `✅ 今日已记入 (+${chosenMins}m) · 修改时长`;
        renderProgressUI();
        renderCalendar();
        renderDayDetail();
        showToast(`✅ 已记入今日学习 +${chosenMins}m`);
      });
    }
    restoreKbScrollPosition(`article::${nb.code}::${activeMeta.id}`, { showHint: true });
  } else if (state.kbReader.tab === 'sources') {
    sideSub.innerHTML = `<div class="kb-toc"><span class="kb-toc-label">站内阅读说明</span><p class="mono-muted" style="padding:0 8px;margin:0;line-height:1.6">点击任意文献即可在站内直接阅读全文；YouTube 视频支持站内嵌入播放 + 完整字幕对照。右侧 ↗ 按钮可一键直达原网页。</p></div>`;

    const renderSourcesList = () => {
      const q = state.kbReader.sourceSearch.trim().toLowerCase();
      const kf = state.kbReader.sourceKindFilter;
      const filtered = allSources.filter((s) => {
        if (kf === 'youtube' && s.kind !== 'youtube') return false;
        if (kf === 'doc' && s.kind === 'youtube') return false;
        if (q && !`${s.title} ${s.domain}`.toLowerCase().includes(q)) return false;
        return true;
      });
      const statsEl = body.querySelector('#kb-sources-stats');
      if (statsEl) {
        statsEl.textContent = `显示 ${filtered.length} / ${allSources.length} 篇（${fullTextSources.length} 篇支持站内原文 · ${ytSources.length} 个视频）`;
      }
      const listEl = body.querySelector('#kb-sources-list');
      if (!filtered.length) {
        listEl.innerHTML = `<div class="detail-empty">未找到匹配条件的来源。</div>`;
        return;
      }
      listEl.innerHTML = filtered
        .map((s, idx) => {
          const isYt = s.kind === 'youtube' && s.youtubeId;
          const extHref = s.url || '';
          const extBtn = extHref
            ? `<a class="kb-source-ext-btn" href="${extHref}" target="_blank" rel="noopener noreferrer" data-ext-nb="1" title="在新标签页打开原网页">↗</a>`
            : '';
          if (s.hasContent) {
            return `
              <div class="kb-source-row-wrap">
                <button type="button" class="kb-source-row" data-read-inpage="${s.id}" style="text-align:left;cursor:pointer">
                  <span class="kb-source-idx">${String(idx + 1).padStart(2, '0')}</span>
                  <div class="kb-source-main">
                    <span class="kb-source-title">${isYt ? '🎬 ' : ''}${escapeHtml(s.title)}</span>
                    <span class="kb-source-domain">${escapeHtml(s.domain || 'NotebookLM 来源')} · 约 ${s.readingMinutes || 3} 分钟 · ${(s.charCount || 0).toLocaleString()} 字</span>
                  </div>
                  <span class="kb-source-inpage-badge${isYt ? ' yt' : ''}">${isYt ? '🎬 站内播放 & 字幕' : '📖 站内读原文'}</span>
                </button>
                ${extBtn}
              </div>`;
          }
          const href = extHref || `https://www.google.com/search?q=${encodeURIComponent(s.title)}`;
          return `
            <a class="kb-source-row" href="${href}" target="_blank" rel="noopener noreferrer" data-ext-nb="1">
              <span class="kb-source-idx">${String(idx + 1).padStart(2, '0')}</span>
              <div class="kb-source-main">
                <span class="kb-source-title">${escapeHtml(s.title)}</span>
                <span class="kb-source-domain">${escapeHtml(s.domain || 'NotebookLM 收录文献')}</span>
              </div>
              <span class="kb-source-action">直达原文 ↗</span>
            </a>`;
        })
        .join('');

      listEl.querySelectorAll('[data-read-inpage]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.kbReader.tab = 'articles';
          state.kbReader.articleId = btn.dataset.readInpage;
          recordKbTabState(code, 'articles', state.kbReader.articleId);
          renderKbReader();
        });
      });
    };

    const kf = state.kbReader.sourceKindFilter;
    body.innerHTML = `
      <div class="kb-guide-layout">
        <div class="kb-sources-toolbar">
          <div class="search-box" style="flex:1;min-width:220px">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input type="text" id="kb-source-search-input" value="${escapeHtml(state.kbReader.sourceSearch)}" placeholder="在 ${nb.code} 的 ${allSources.length} 篇权威来源中按关键词检索..." />
          </div>
          <div class="kb-source-kind-filters" id="kb-kind-filters">
            <button type="button" class="kb-kind-btn ${kf === 'all' ? 'active' : ''}" data-kind="all">全部 ${allSources.length}</button>
            <button type="button" class="kb-kind-btn ${kf === 'doc' ? 'active' : ''}" data-kind="doc">📄 文献 ${allSources.length - ytSources.length}</button>
            <button type="button" class="kb-kind-btn ${kf === 'youtube' ? 'active' : ''}" data-kind="youtube">🎬 视频 ${ytSources.length}</button>
          </div>
          <span class="mono-muted" id="kb-sources-stats"></span>
        </div>
        <div class="kb-sources-list" id="kb-sources-list"></div>
      </div>`;

    renderSourcesList();

    body.querySelectorAll('#kb-kind-filters .kb-kind-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.kbReader.sourceKindFilter = btn.dataset.kind;
        body.querySelectorAll('#kb-kind-filters .kb-kind-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderSourcesList();
      });
    });
    body.querySelector('#kb-source-search-input').addEventListener('input', (e) => {
      state.kbReader.sourceSearch = e.target.value;
      renderSourcesList();
    });
    restoreKbScrollPosition(null);
  } else {
    sideSub.innerHTML = `<div class="kb-toc"><span class="kb-toc-label">个人笔记提示</span><p class="mono-muted" style="padding:0 8px;margin:0;line-height:1.6">每个知识库拥有独立笔记空间，输入即自动保存到本地，并随 JSON 备份一起导出。</p></div>`;
    const artifactsHtml = doc.studioArtifacts?.length
      ? `<div class="kb-artifact-chips">${doc.studioArtifacts
          .map(
            (a) =>
              `<span class="res-badge">${a.type === 'infographic' ? '🖼️ 信息图' : '📊 PPT'} · ${escapeHtml(a.title)}</span>`
          )
          .join('')}</div>`
      : '<div class="mono-muted" style="margin-top:8px">本知识库暂无 Studio 信息图产物，可直接参考下方核心架构图谱。</div>';

    body.innerHTML = `
      <div class="kb-guide-layout">
        <div class="kb-map-grid">
          <div class="kb-infographic-box">
            <div class="kb-notes-head">
              <strong>🗺️ 知识架构图谱 &amp; NotebookLM Studio 产物</strong>
              <a class="item-link-hint" href="${nb.url}" target="_blank" rel="noopener noreferrer" data-ext-nb="1">在 NotebookLM 查看 Studio ↗</a>
            </div>
            ${artifactsHtml}
            <div id="kb-infographic-slot"></div>
            <div class="kb-arch-card" style="margin-top:14px;margin-bottom:0">
              <div class="kb-arch-head"><span>站内高清架构速览</span><span>${nb.code}</span></div>
              <pre class="kb-arch-pre">${escapeHtml(doc.architectureDiagram)}</pre>
            </div>
          </div>
          <div class="kb-notes-box">
            <div class="kb-notes-head">
              <strong>✍️ 我的 ${nb.code} 专属精读笔记</strong>
              <span class="mono-muted" id="kb-note-save-state">本地自动保存 · 支持导出 JSON</span>
            </div>
            <textarea id="kb-personal-note" class="note-textarea" rows="8" placeholder="在这里记下你精读 ${nb.code} 时的思考、实操踩坑、命令备忘或想追问 NotebookLM 的问题...">${escapeHtml(state.kbNotes[code] || '')}</textarea>
          </div>
        </div>
      </div>`;

    if (doc.infographicPath) {
      const img = new Image();
      img.alt = `${nb.code} 信息图`;
      img.className = 'kb-infographic-img';
      img.onload = () => {
        const slot = body.querySelector('#kb-infographic-slot');
        if (slot) {
          slot.appendChild(img);
          img.addEventListener('click', () => window.open(doc.infographicPath, '_blank', 'noopener,noreferrer'));
        }
      };
      img.src = `./${doc.infographicPath}`;
    }

    const noteEl = body.querySelector('#kb-personal-note');
    noteEl.addEventListener('input', (e) => {
      state.kbNotes[code] = e.target.value;
      state.kbNotesMeta[code] = new Date().toISOString();
      saveLocalState();
      body.querySelector('#kb-note-save-state').textContent = '✓ 已自动保存';
    });
    restoreKbScrollPosition(null);
  }
}

function initKbReader() {
  const modal = $('#kb-reader-modal');
  const sheet = $('#kb-sheet');
  const readerBody = $('#kb-reader-body');
  if (readerBody) {
    readerBody.addEventListener(
      'scroll',
      () => {
        if (!state.kbReader.open || state.kbReader.restoringScroll || !state.kbReader.activeScrollKey) return;
        clearTimeout(state.kbReader.scrollSaveTimer);
        state.kbReader.scrollSaveTimer = setTimeout(() => {
          saveCurrentKbScrollPosition(false);
        }, 220);
      },
      { passive: true }
    );
  }
  $('#kb-close-btn').addEventListener('click', closeKbReader);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeKbReader();
  });
  $$('#kb-tabs .kb-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      saveCurrentKbScrollPosition(true);
      state.kbReader.tab = btn.dataset.tab;
      if (btn.dataset.tab === 'articles' && !state.kbReader.articleId) {
        state.kbReader.articleId = state.uiTabs?.kbArticleByCode?.[state.kbReader.code] || null;
      }
      recordKbTabState(state.kbReader.code, state.kbReader.tab, state.kbReader.articleId || undefined);
      renderKbReader();
    });
  });
  $('#kb-font-toggle').addEventListener('click', () => {
    state.kbReader.largeText = !state.kbReader.largeText;
    sheet.classList.toggle('kb-large-text', state.kbReader.largeText);
    $('#kb-font-toggle').textContent = state.kbReader.largeText ? 'A−' : 'A+';
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.kbReader.open) closeKbReader();
  });

  // Intercept NotebookLM links AND synced Stage full-text original article links (except explicit external links & WeChat official URLs)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || a.dataset.extNb || a.id === 'kb-ext-link' || a.closest('.kb-md-article')) return;
    const href = a.getAttribute('href');
    if (/^https?:\/\/mp\.weixin\.qq\.com\//i.test(href || '')) return;
    const matchedArt = findStageArticleByUrl(href);
    if (matchedArt) {
      e.preventDefault();
      openKbReader(matchedArt.nbCode, 'articles', matchedArt.id);
      return;
    }
    const code = resolveNotebookCodeFromUrl(href);
    if (code) {
      e.preventDefault();
      openKbReader(code, null);
    }
  });
}

/* ---------- Curated Resources with Completion Tracking ---------- */
const DISCOVERY_SOURCE_LABELS = {
  github_code_search: 'GitHub 检索',
  hn_algolia: 'HN 趋势检索',
  youtube_search: 'YouTube 趋势检索',
  bilibili_search: 'B站热门检索',
  agent_tool_watch: '三大工具官方追踪',
  web_search: '全网定向搜索',
  curated_seed: '官方/人工严选',
};

const DISLIKE_REASON_LABELS = {
  off_topic_no_ai: '与 AI / 本赛道无关',
  wrong_track: '赛道分类不准',
  low_quality_ad: '软文 / 广告 / 缺干货',
  too_old: '内容过时 / 旧闻',
  duplicate_content: '内容重复 / 搬运',
  bad_source_account: '屏蔽此公众号 / 作者',
};

function formatDiscoverySummaryHtml(discovery) {
  if (!discovery || typeof discovery !== 'object') return '';
  const srcLabel = DISCOVERY_SOURCE_LABELS[discovery.source] || discovery.source || '自动检索';
  const kws = Array.isArray(discovery.matchedKeywords) ? discovery.matchedKeywords.filter(Boolean).slice(0, 3) : [];
  const queryText = String(discovery.query || '').trim();
  const reasonText = String(discovery.reason || '').trim();
  const tooltipParts = [
    `发现渠道：${srcLabel}`,
    queryText ? `检索词：${queryText}` : '',
    kws.length ? `命中关键词：${kws.join(' / ')}` : '',
    reasonText ? `说明：${reasonText}` : '',
  ].filter(Boolean);
  const inlineText = kws.length
    ? `${srcLabel} · 命中「${kws.join(' / ')}」`
    : queryText
      ? `${srcLabel} · ${queryText.slice(0, 32)}${queryText.length > 32 ? '…' : ''}`
      : srcLabel;
  return `<div class="res-provenance" title="${escapeHtml(tooltipParts.join('\n'))}">🔍 ${escapeHtml(inlineText)}</div>`;
}

function buildAllResources() {
  const res = state.plan.resources;
  const all = [];
  const discSearchText = (d) =>
    d ? `${d.source || ''} ${d.query || ''} ${(d.matchedKeywords || []).join(' ')} ${d.reason || ''}` : '';
  res.youtube.forEach((v) => {
    const tr = v.track || 'coding';
    all.push({
      id: `youtube::${v.url}`,
      platform: 'youtube',
      track: tr,
      title: v.title,
      url: v.url,
      author: v.channel || '',
      discovery: v.discovery || null,
      minutes: 30,
      dateLabel: v.publishDate || '2026',
      addedDate: v.addedDate || '',
      searchBlob: `${TRACK_META[tr]?.label || ''} ${v.title} ${v.channel} ${v.tool} ${v.publishDate || ''} ${v.summary} ${discSearchText(v.discovery)}`.toLowerCase(),
      badgesHtml: `${renderTrackBadge(tr, true)}<span class="res-badge yt">YouTube</span><span class="res-badge verified">${v.viewsLabel}</span>`,
      meta: `${v.channel} · ${v.tool}`,
      summary: v.summary,
      linkText: '观看原视频 ↗',
    });
  });
  res.bilibili.forEach((v) => {
    const tr = v.track || 'coding';
    all.push({
      id: `bilibili::${v.url}`,
      platform: 'bilibili',
      track: tr,
      title: v.title,
      url: v.url,
      author: v.author || '',
      discovery: v.discovery || null,
      minutes: 30,
      dateLabel: v.publishDate || '2026',
      addedDate: v.addedDate || '',
      searchBlob: `${TRACK_META[tr]?.label || ''} ${v.title} ${v.author || ''} ${v.tag} ${v.bvid} ${v.publishDate || ''} ${v.summary} ${discSearchText(v.discovery)}`.toLowerCase(),
      badgesHtml: `${renderTrackBadge(tr, true)}<span class="res-badge bili">Bilibili</span><span class="res-badge">${v.tag}</span>`,
      meta: v.author ? `UP主：${v.author} · ${v.bvid}` : v.bvid,
      summary: v.summary,
      linkText: '前往 B 站观看 ↗',
    });
  });
  res.blogs.forEach((b) => {
    const tr = b.track || 'coding';
    const dt = b.publishDate || b.updatedAt || '2026';
    all.push({
      id: `blogs::${b.url}`,
      platform: 'blogs',
      track: tr,
      title: b.title,
      url: b.url,
      author: b.org || '',
      discovery: b.discovery || null,
      minutes: 20,
      dateLabel: dt,
      addedDate: b.addedDate || '',
      datePrefix: '更新于 ',
      prominentDate: true,
      searchBlob: `${TRACK_META[tr]?.label || ''} ${b.title} ${b.org} ${b.tag} ${dt} ${b.summary} ${b.excerpt || ''} ${discSearchText(b.discovery)}`.toLowerCase(),
      badgesHtml: `${renderTrackBadge(tr, true)}<span class="res-badge blog">${b.org}</span><span class="res-badge">${b.tag}</span>`,
      meta: `${b.org} 官方博客`,
      summary: b.summary,
      excerpt: b.excerpt || '',
      linkText: '阅读官方原文 ↗',
    });
  });
  res.x.forEach((x) => {
    const tr = x.track || 'coding';
    const dt = x.publishDate || x.updatedAt || '2026';
    all.push({
      id: `x::${x.url}`,
      platform: 'x',
      track: tr,
      title: x.title,
      url: x.url,
      author: x.handle || x.author || '',
      discovery: x.discovery || null,
      minutes: 10,
      dateLabel: dt,
      addedDate: x.addedDate || '',
      datePrefix: '更新于 ',
      prominentDate: true,
      searchBlob: `${TRACK_META[tr]?.label || ''} ${x.title} ${x.author || ''} ${x.handle} ${x.tag} ${dt} ${x.summary} ${x.excerpt || ''} ${discSearchText(x.discovery)}`.toLowerCase(),
      badgesHtml: `${renderTrackBadge(tr, true)}<span class="res-badge">X 精选热帖</span><span class="res-badge">${x.tag}</span>`,
      meta: x.author ? `${x.author} (${x.handle})` : x.handle,
      summary: x.summary,
      excerpt: x.excerpt || '',
      linkText: '查看 X 原帖 ↗',
    });
  });
  res.wechat.forEach((w) => {
    const tr = w.track || 'coding';
    all.push({
      id: `wechat::${w.url}`,
      platform: 'wechat',
      track: tr,
      title: w.title,
      url: w.url,
      author: w.author || '',
      discovery: w.discovery || null,
      minutes: 20,
      dateLabel: w.publishDate || '2026',
      addedDate: w.addedDate || '',
      searchBlob: `${TRACK_META[tr]?.label || ''} ${w.title} ${w.author} ${w.category} ${w.publishDate || ''} ${w.summary} ${discSearchText(w.discovery)}`.toLowerCase(),
      badgesHtml: `${renderTrackBadge(tr, true)}<span class="res-badge wx">微信公众号</span><span class="res-badge verified">${w.category} · ${w.wordCount || '原文'}</span>`,
      meta: `公众号：${w.author}`,
      summary: w.summary,
      linkText: '阅读微信原文 ↗',
    });
  });
  return all;
}

const RESOURCE_DONE_RETENTION_DAYS = 7;

function diffCalendarDays(fromDateStr, toDateStr) {
  if (!fromDateStr || !toDateStr) return 0;
  const [fy, fm, fd] = String(fromDateStr).split('-').map(Number);
  const [ty, tm, td] = String(toDateStr).split('-').map(Number);
  if (!fy || !ty) return 0;
  return Math.floor((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
}

function getResourceCompletionState(resId, todayStr = getLocalDateStr()) {
  const retentionDays = getResourceDoneRetentionDays();
  const lockAfterSameDay = getResourceLockAfterSameDay();
  const rec = state.completedResources[resId];
  if (!rec) {
    return {
      isDone: false,
      rec: null,
      doneDate: null,
      daysElapsed: 0,
      isLocked: false,
      isArchived: false,
      daysLeft: retentionDays,
    };
  }
  const doneDate = rec.date || (rec.completedAt ? getLocalDateStr(new Date(rec.completedAt)) : todayStr);
  const daysElapsed = Math.max(0, diffCalendarDays(doneDate, todayStr));
  return {
    isDone: true,
    rec,
    doneDate,
    daysElapsed,
    isLocked: lockAfterSameDay && daysElapsed > 0,
    isArchived: daysElapsed >= retentionDays,
    daysLeft: Math.max(0, retentionDays - daysElapsed),
  };
}

async function toggleResourceDone(item) {
  const itemId = `resource::${item.id}`;
  const today = getLocalDateStr();
  if (state.completedResources[item.id]) {
    const cs = getResourceCompletionState(item.id, today);
    if (cs.isLocked) {
      showToast(`🔒 该资源完成于 ${cs.doneDate}，仅完成当天可修改状态`);
      return;
    }
    const oldDate = cs.doneDate || null;
    delete state.completedResources[item.id];
    removeCompletedItem(itemId, oldDate);
    showToast(`↩ 已移回未完成：${item.title.slice(0, 18)}`);
  } else {
    const chosenMins = await askStudyDuration(item.title, item.minutes, `resource:${item.platform}`);
    if (chosenMins == null) return;
    const now = new Date().toISOString();
    state.completedResources[item.id] = { date: today, minutes: chosenMins, completedAt: now };
    recordCompletedItem(
      {
        id: itemId,
        type: 'resource',
        track: item.track,
        title: item.title,
        url: item.url,
        minutes: chosenMins,
        completedAt: now,
      },
      today
    );
    fireConfetti();
    showToast(`✅ 已记入今日学习 +${chosenMins}m`);
  }
  saveLocalState();
  renderProgressUI();
  renderCalendar();
  renderDayDetail();
  renderResources();
}

function isResourceNewToday(item, todayStr = getLocalDateStr()) {
  if (!item || !todayStr) return false;
  const daysWindow = getNewBadgeDays();
  if (daysWindow <= 0) return false;
  const cfgField = getAppConfig().resources?.newBadgeDateField || 'addedDate';
  const rawDate = String(
    (cfgField === 'publishDate' ? item.dateLabel : item.addedDate) || item.dateLabel || ''
  ).trim();
  const m = rawDate.match(/^(\d{4}-\d{2}-\d{2})/);
  if (!m) return false;
  const diff = diffCalendarDays(m[1], todayStr);
  return diff >= 0 && diff < daysWindow;
}

function parseResourceSortDate(label) {
  const str = String(label || '').trim();
  const full = str.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (full) return Number(`${full[1]}${full[2]}${full[3]}`);
  const ym = str.match(/(\d{4})-(\d{2})/);
  if (ym) return Number(`${ym[1]}${ym[2]}00`);
  const y = str.match(/(\d{4})/);
  if (y) return Number(`${y[1]}0000`);
  return 0;
}

function buildPaginationPages(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('…');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push('…');
  pages.push(total);
  return pages;
}

function renderResourcesPagination(totalItems, totalPages, startIdx, endIdx) {
  const nav = $('#resources-pagination');
  if (!nav) return;
  if (totalItems <= 0) {
    nav.classList.add('hidden');
    nav.innerHTML = '';
    return;
  }
  nav.classList.remove('hidden');
  const current = state.resourcePage;
  const pageTokens = buildPaginationPages(current, totalPages);

  const pageButtonsHtml =
    totalPages > 1
      ? `<div class="res-page-controls">
          <button type="button" class="res-page-btn" data-res-page="${current - 1}" ${current <= 1 ? 'disabled' : ''}>← 上一页</button>
          ${pageTokens
            .map((tok) =>
              tok === '…'
                ? `<span class="res-page-ellipsis">…</span>`
                : `<button type="button" class="res-page-btn ${tok === current ? 'active' : ''}" data-res-page="${tok}" aria-current="${tok === current ? 'page' : 'false'}">${tok}</button>`
            )
            .join('')}
          <button type="button" class="res-page-btn" data-res-page="${current + 1}" ${current >= totalPages ? 'disabled' : ''}>下一页 →</button>
        </div>`
      : '';

  const sizeButtonsHtml = [9, 18, 30]
    .map(
      (sz) =>
        `<button type="button" class="res-size-btn ${state.resourcePageSize === sz ? 'active' : ''}" data-res-size="${sz}">${sz}/页</button>`
    )
    .join('');

  nav.innerHTML = `
    <span class="res-page-info">显示 <strong>${startIdx + 1}–${endIdx}</strong> / 共 <strong>${totalItems}</strong> 条 · 第 <strong>${current}</strong> / ${totalPages} 页</span>
    ${pageButtonsHtml}
    <div class="res-page-size" aria-label="每页显示条数">${sizeButtonsHtml}</div>
  `;

  nav.querySelectorAll('[data-res-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = Number(btn.dataset.resPage);
      if (!Number.isFinite(target) || target < 1 || target > totalPages || target === state.resourcePage) return;
      state.resourcePage = target;
      renderResources();
      $('#resources')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  nav.querySelectorAll('[data-res-size]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sz = Number(btn.dataset.resSize);
      if (!sz || sz === state.resourcePageSize) return;
      state.resourcePageSize = sz;
      state.resourcePage = 1;
      renderResources();
    });
  });
}

function matchesResourceSearch(it, q) {
  if (!q) return true;
  if (it.searchBlob.includes(q)) return true;
  const bm = state.bookmarkedResources?.[it.id];
  if (!bm) return false;
  return `${bm.categoryLabel || ''} ${bm.note || ''}`.toLowerCase().includes(q);
}

function renderResourceBookmarkBar(bookmarkedItems, allPlatformBookmarkedCount, pf) {
  const bar = $('#resource-bookmark-bar');
  if (!bar) return;
  if (state.resourceStatusFilter !== 'bookmarked') {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }

  const countByCat = {};
  const catList = getAllBookmarkCategories().map((c) => ({ ...c }));
  const knownIds = new Set(catList.map((c) => c.id));
  bookmarkedItems.forEach((it) => {
    const bm = state.bookmarkedResources?.[it.id];
    const cid = bm?.categoryId || 'core';
    countByCat[cid] = (countByCat[cid] || 0) + 1;
    if (!knownIds.has(cid)) {
      knownIds.add(cid);
      catList.push({
        id: cid,
        label: bm?.categoryLabel || '已收藏',
        icon: '🏷️',
        isCustom: true,
      });
    }
  });

  if (state.resourceBookmarkCategoryFilter !== 'all' && !knownIds.has(state.resourceBookmarkCategoryFilter)) {
    state.resourceBookmarkCategoryFilter = 'all';
  }

  const activeCat = state.resourceBookmarkCategoryFilter;
  const chipsHtml = [
    `<button type="button" class="bm-cat-filter-chip${activeCat === 'all' ? ' active' : ''}" data-bm-cat="all">全部收藏 <span>${bookmarkedItems.length}</span></button>`,
    ...catList.map((cat) => {
      const cnt = countByCat[cat.id] || 0;
      return `<button type="button" class="bm-cat-filter-chip${activeCat === cat.id ? ' active' : ''}${cnt === 0 ? ' is-empty' : ''}" data-bm-cat="${escapeHtml(cat.id)}">${escapeHtml(cat.icon)} ${escapeHtml(cat.label)} <span>${cnt}</span></button>`;
    }),
  ].join('');

  const crossPlatformHtml =
    pf !== 'all' && allPlatformBookmarkedCount > bookmarkedItems.length
      ? `<button type="button" class="bm-cross-platform-btn" id="bm-show-all-platforms-btn">🌐 查看全渠道收藏 (${allPlatformBookmarkedCount})</button>`
      : '';

  bar.innerHTML = `${chipsHtml}${crossPlatformHtml}`;
  bar.classList.remove('hidden');

  bar.querySelectorAll('[data-bm-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.resourceBookmarkCategoryFilter = btn.dataset.bmCat || 'all';
      state.resourcePage = 1;
      renderResources();
    });
  });

  const crossBtn = $('#bm-show-all-platforms-btn');
  if (crossBtn) {
    crossBtn.addEventListener('click', () => {
      state.platformFilter = 'all';
      state.resourcePage = 1;
      syncTabButtonActiveStates();
      state.uiTabs = normalizeUiTabs(state.uiTabs);
      state.uiTabs.platformFilter = 'all';
      persistUiTabs(true);
      renderResources();
    });
  }
}

function renderResources() {
  const q = state.resourceSearch.trim().toLowerCase();
  const pf = state.platformFilter;
  const tf = state.resourceTrackFilter;
  const sf = state.resourceStatusFilter;
  const today = getLocalDateStr();
  const notice = $('#resource-notice');
  if (notice) notice.classList.add('hidden');

  const allItems = buildAllResources();
  const allMap = Object.fromEntries(allItems.map((i) => [i.id, i]));
  const platformScopedAll = pf === 'all' ? allItems : allItems.filter((it) => it.platform === pf);

  // Exclude resources completed 7+ days ago from the active display list (preserved in Calendar History)
  let archivedCount = 0;
  const platformScoped = platformScopedAll.filter((it) => {
    const cs = getResourceCompletionState(it.id, today);
    if (cs.isArchived) {
      archivedCount++;
      return false;
    }
    return true;
  });

  const searchedBeforeTrackAll = q ? platformScoped.filter((it) => matchesResourceSearch(it, q)) : platformScoped;
  const searchedBeforeTrack = searchedBeforeTrackAll.filter((it) => !state.dislikedResources?.[it.id]);

  // Bookmarked items are NEVER auto-hidden after 7 days of completion so they remain available for repeated study
  const bookmarkedPlatformAll = platformScopedAll.filter(
    (it) => Boolean(state.bookmarkedResources?.[it.id]) && !state.dislikedResources?.[it.id] && matchesResourceSearch(it, q)
  );
  const bookmarkedItems = tf === 'all' ? bookmarkedPlatformAll : bookmarkedPlatformAll.filter((it) => it.track === tf);
  const allPlatformBookmarkedCount = allItems.filter(
    (it) => Boolean(state.bookmarkedResources?.[it.id]) && !state.dislikedResources?.[it.id]
  ).length;

  // Live track breakdown counts for current platform & search (active display list, excluding disliked)
  $('#res-track-all').textContent = searchedBeforeTrack.length;
  $('#res-track-coding').textContent = searchedBeforeTrack.filter((it) => it.track === 'coding').length;
  $('#res-track-bio').textContent = searchedBeforeTrack.filter((it) => it.track === 'bio').length;
  $('#res-track-hardware').textContent = searchedBeforeTrack.filter((it) => it.track === 'hardware').length;

  const searchedAll = tf === 'all' ? searchedBeforeTrackAll : searchedBeforeTrackAll.filter((it) => it.track === tf);
  const searched = searchedAll.filter((it) => !state.dislikedResources?.[it.id]);
  const dislikedItems = searchedAll.filter((it) => Boolean(state.dislikedResources?.[it.id]));

  const doneCount = searched.filter((it) => Boolean(state.completedResources[it.id])).length;
  const totalCount = searched.length;
  const todoCount = totalCount - doneCount;
  const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;

  $('#res-count-all').textContent = totalCount;
  $('#res-count-todo').textContent = todoCount;
  $('#res-count-done').textContent = doneCount;
  const bmCountEl = $('#res-count-bookmarked');
  if (bmCountEl) bmCountEl.textContent = bookmarkedItems.length;
  const disCountEl = $('#res-count-disliked');
  if (disCountEl) disCountEl.textContent = dislikedItems.length;
  $('#res-progress-text').textContent = archivedCount
    ? `${doneCount}/${totalCount} · ${pct}%（已归档${archivedCount}）`
    : `${doneCount}/${totalCount} · ${pct}%`;
  $('#res-progress-bar').style.width = `${pct}%`;

  renderResourceBookmarkBar(bookmarkedItems, allPlatformBookmarkedCount, pf);

  const visibleSource = sf === 'disliked' ? dislikedItems : sf === 'bookmarked' ? bookmarkedItems : searched;
  const visible = visibleSource
    .filter((it) => {
      if (sf === 'disliked') return true;
      if (sf === 'bookmarked') {
        const bmCatFilter = state.resourceBookmarkCategoryFilter;
        if (bmCatFilter === 'all') return true;
        return (state.bookmarkedResources?.[it.id]?.categoryId || 'core') === bmCatFilter;
      }
      const isDone = Boolean(state.completedResources[it.id]);
      if (sf === 'done') return isDone;
      if (sf === 'todo') return !isDone;
      return true;
    })
    .map((it, idx) => {
      const bm = state.bookmarkedResources?.[it.id];
      return {
        it,
        idx,
        isNew: sf === 'disliked' || sf === 'bookmarked' ? 0 : isResourceNewToday(it, today) ? 1 : 0,
        sortDate: parseResourceSortDate(it.addedDate || it.dateLabel),
        bmTime: String(bm?.updatedAt || bm?.bookmarkedAt || ''),
      };
    })
    .sort((a, b) => {
      if (sf === 'bookmarked') {
        return a.bmTime !== b.bmTime ? b.bmTime.localeCompare(a.bmTime) : a.idx - b.idx;
      }
      return b.isNew !== a.isNew ? b.isNew - a.isNew : b.sortDate !== a.sortDate ? b.sortDate - a.sortDate : a.idx - b.idx;
    })
    .map((x) => x.it);

  if (!visible.length) {
    const emptyMsg =
      sf === 'bookmarked'
        ? bookmarkedItems.length === 0 && allPlatformBookmarkedCount > 0 && pf !== 'all'
          ? `当前渠道下暂无已收藏资源（全渠道共 ${allPlatformBookmarkedCount} 条收藏）。点击上方「查看全渠道收藏」或切换到「全部精选」即可查看。`
          : state.resourceBookmarkCategoryFilter !== 'all'
          ? '该收藏类别下暂无资源，点击「全部收藏」查看其他类别，或在任意资源卡片右上角点击 ☆ 加入本类别。'
          : '还没有收藏的精选资源。点击任意资源卡片右上角的 ☆ 按钮，即可按类别收藏，方便后续反复学习！'
        : sf === 'disliked'
        ? '目前没有已屏蔽的资源。点击任意资源卡片右上角的 👎 按钮，可标记不喜欢并选择原因以优化后续检索。'
        : sf === 'done'
        ? archivedCount
          ? `近 7 日内暂无已完成资源（另有 ${archivedCount} 条超过 7 天的已完成项已自动归档隐藏，可在历史日历查看）。`
          : '当前筛选下还没有标记已完成的资源，点击资源卡片左侧复选框即可记录！'
        : sf === 'todo'
        ? '🎉 太棒了！当前筛选下的全部资源均已学习完成！'
        : `未找到匹配 “${state.resourceSearch}” 的资源，请更换关键词。`;
    $('#resources-grid').innerHTML = `<div class="glass" style="padding:28px;grid-column:1/-1;text-align:center;color:var(--text-secondary)">${emptyMsg}</div>`;
    renderResourcesPagination(0, 1, 0, 0);
    return;
  }

  const pageSize = state.resourcePageSize || 9;
  const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
  if (state.resourcePage > totalPages) state.resourcePage = totalPages;
  if (state.resourcePage < 1) state.resourcePage = 1;
  const startIdx = (state.resourcePage - 1) * pageSize;
  const endIdx = Math.min(visible.length, startIdx + pageSize);
  const pageItems = visible.slice(startIdx, endIdx);

  $('#resources-grid').innerHTML = pageItems
    .map((it) => {
      const cs = getResourceCompletionState(it.id, today);
      const isDone = cs.isDone;
      const isLocked = cs.isLocked;
      const dislikeRec = state.dislikedResources?.[it.id] || null;
      const isDisliked = Boolean(dislikeRec);
      const bookmarkRec = !isDisliked ? state.bookmarkedResources?.[it.id] || null : null;
      const isBookmarked = Boolean(bookmarkRec);
      const bmCat = isBookmarked ? getBookmarkCategoryMeta(bookmarkRec.categoryId, bookmarkRec.categoryLabel) : null;
      const isNewToday = !isDisliked && isResourceNewToday(it, today);
      const newDays = getNewBadgeDays();
      const newTitle = newDays <= 1 ? '今日新更新入库' : `近 ${newDays} 天内新更新入库`;
      const newBadgeHtml = isNewToday
        ? `<span class="res-new-tag" title="${newTitle}">NEW</span>`
        : '';
      const rec = cs.rec;
      const doneStamp = isDone
        ? cs.isArchived
          ? `<span class="res-done-time locked">✓ 已学 · 完成于 ${cs.doneDate}${rec.minutes ? ` · ${rec.minutes}m` : ''} · 收藏永久保留</span>`
          : isLocked
          ? `<span class="res-done-time locked">🔒 已锁定 · 完成于 ${cs.doneDate}${rec.minutes ? ` · ${rec.minutes}m` : ''} · ${cs.daysLeft}天后隐藏</span>`
          : `<span class="res-done-time">✓ 完成于 ${formatShortTime(rec.completedAt)}${rec.minutes ? ` · ${rec.minutes}m` : ''} · 今日可修改</span>`
        : '';
      const checkTitle = isLocked
        ? `完成于 ${cs.doneDate}（仅完成当天可修改，${cs.daysLeft} 天后自动从列表隐藏）`
        : isDone
        ? '点击取消今日完成状态'
        : '点击复选框标记已完成';
      const provHtml = formatDiscoverySummaryHtml(it.discovery);
      const bookmarkBannerHtml = isBookmarked
        ? `<div class="res-bookmark-banner">
            <span class="res-bookmark-cat-pill">⭐ ${escapeHtml(bmCat.icon)} ${escapeHtml(bmCat.label)}</span>
            ${bookmarkRec.note ? `<span class="res-bookmark-note">${escapeHtml(bookmarkRec.note)}</span>` : ''}
          </div>`
        : '';
      const dislikeInfoHtml = isDisliked
        ? `<div class="res-disliked-banner">
            <strong>👎 已屏蔽</strong>：${(dislikeRec.reasons || []).map((r) => escapeHtml(DISLIKE_REASON_LABELS[r] || r)).join(' · ') || '已标记不喜欢'}
            ${dislikeRec.excludeKeywords?.length ? `<span class="res-disliked-kw">排除词：${escapeHtml(dislikeRec.excludeKeywords.join(', '))}</span>` : ''}
            ${dislikeRec.note ? `<span class="res-disliked-note">备注：${escapeHtml(dislikeRec.note)}</span>` : ''}
          </div>`
        : '';
      const bodyInner = `
        <div class="res-badges">${it.badgesHtml}</div>
        <h3 class="res-title">${it.title}${newBadgeHtml}</h3>
        <div class="res-meta-row">
          <span class="res-meta">${it.meta}</span>
          ${it.dateLabel ? `<span class="res-date-chip${it.prominentDate ? ' prominent' : ''}" title="内容发布/更新时间">🕒 ${it.datePrefix || ''}${it.dateLabel}</span>` : ''}
        </div>
        ${provHtml}
        <p class="res-summary">${it.summary}</p>
        ${it.excerpt ? `<blockquote class="res-excerpt">“${escapeHtml(it.excerpt)}”</blockquote>` : ''}
        ${bookmarkBannerHtml}
        ${dislikeInfoHtml}
        ${doneStamp}
        ${it.url ? `<span class="res-link">${it.linkText}</span>` : `<button type="button" class="copy-btn" data-copy="${it.copyKeyword}">复制搜一搜关键词</button>`}
      `;
      const extAttr = it.platform === 'wechat' ? ' data-ext-nb="1"' : '';
      const bodyTag = it.url
        ? `<a class="res-body" href="${it.url}" target="_blank" rel="noopener noreferrer"${extAttr}>${bodyInner}</a>`
        : `<div class="res-body">${bodyInner}</div>`;
      const bookmarkActionBtn = !isDisliked
        ? `<button type="button" class="res-bookmark-btn${isBookmarked ? ' active' : ''}" data-bookmark-id="${encodeURIComponent(it.id)}" aria-label="${isBookmarked ? '管理收藏：' : '收藏：'}${escapeHtml(it.title)}" title="${isBookmarked ? escapeHtml(`已收藏至「${bmCat.label}」· 点击修改类别/备注或取消收藏`) : '收藏此资源并选择学习类别'}">${isBookmarked ? '★' : '☆'}</button>`
        : '';
      const feedbackActionBtn = isDisliked
        ? `<button type="button" class="res-undo-dislike-btn" data-undo-dislike="${encodeURIComponent(it.id)}" title="撤销屏蔽并恢复显示">↩ 恢复</button>`
        : `<button type="button" class="res-dislike-btn" data-dislike-id="${encodeURIComponent(it.id)}" aria-label="不喜欢：${escapeHtml(it.title)}" title="不喜欢此来源并选择原因（优化后续检索）">👎</button>`;
      const cardActionsHtml = `<div class="res-card-actions">${bookmarkActionBtn}${feedbackActionBtn}</div>`;
      return `
        <article class="res-card glass spotlight ${isDone ? 'done' : ''} ${isLocked ? 'locked' : ''}${isNewToday ? ' is-new' : ''}${isBookmarked ? ' bookmarked' : ''}${isDisliked ? ' disliked' : ''}" data-track="${it.track}">
          <button type="button" class="res-check ${isLocked ? 'locked' : ''}" data-resid="${encodeURIComponent(it.id)}" ${isLocked || isDisliked ? 'disabled aria-disabled="true"' : ''} aria-label="标记完成：${it.title}" title="${escapeHtml(checkTitle)}">${isLocked ? '🔒' : isDone ? '✓' : ''}</button>
          ${bodyTag}
          ${cardActionsHtml}
        </article>`;
    })
    .join('');

  $$('#resources-grid .res-check').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const item = allMap[decodeURIComponent(btn.dataset.resid)];
      if (item) toggleResourceDone(item);
    });
  });

  $$('#resources-grid [data-bookmark-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const item = allMap[decodeURIComponent(btn.dataset.bookmarkId)];
      if (item) openBookmarkModal(item);
    });
  });

  $$('#resources-grid [data-dislike-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const item = allMap[decodeURIComponent(btn.dataset.dislikeId)];
      if (item) openDislikeModal(item);
    });
  });

  $$('#resources-grid [data-undo-dislike]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = decodeURIComponent(btn.dataset.undoDislike);
      if (state.dislikedResources?.[id]) {
        delete state.dislikedResources[id];
        state.deletedItems[`dislike::${id}`] = new Date().toISOString();
        saveLocalState();
        renderResources();
        showToast('↩ 已恢复该资源显示');
      }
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

  renderResourcesPagination(visible.length, totalPages, startIdx, endIdx);
  attachSpotlightListeners();
}

/* ---------- Focus Timer (Auto-Logs Real Study Minutes) ---------- */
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
  } catch { /* ignore */ }
}

function flushElapsedTimerMinutes(finished = false) {
  const elapsedSecs = state.timer.totalSeconds - state.timer.remainingSeconds;
  const elapsedMins = Math.floor(elapsedSecs / 60);
  const delta = elapsedMins - state.timer.loggedMinutesThisRun;
  if (delta > 0) {
    state.timer.loggedMinutesThisRun = elapsedMins;
    recordCompletedItem({
      id: `timer::${Date.now()}`,
      type: 'timer',
      title: `专注计时 · ${state.timer.label}${finished ? '（完整达成）' : '（阶段累计）'}`,
      url: null,
      minutes: delta,
    });
    renderProgressUI();
    renderCalendar();
    renderDayDetail();
    return delta;
  }
  return 0;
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

function stopTimer() {
  state.timer.running = false;
  clearInterval(state.timer.intervalId);
  $('#timer-toggle-btn').textContent = '开始专注';
}

function initTimer() {
  $$('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      flushElapsedTimerMinutes(false);
      $$('.preset-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      stopTimer();
      const mins = Number(btn.dataset.mins);
      state.timer.totalSeconds = mins * 60;
      state.timer.remainingSeconds = mins * 60;
      state.timer.loggedMinutesThisRun = 0;
      state.timer.label = btn.dataset.label;
      $('#timer-state').textContent = '准备就绪';
      updateTimerView();
    });
  });

  $('#timer-toggle-btn').addEventListener('click', () => {
    if (state.timer.running) {
      stopTimer();
      const added = flushElapsedTimerMinutes(false);
      $('#timer-state').textContent = added > 0 ? `已暂停（+${added}m 已记入今日）` : '已暂停';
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
          const added = flushElapsedTimerMinutes(true);
          $('#timer-state').textContent = '🎉 本阶段完成！';
          playSoftChime();
          fireConfetti();
          showToast(`🎉 完成 ${state.timer.label}，自动记入今日 +${added}m！`);
          return;
        }
        updateTimerView();
      }, 1000);
    }
  });

  $('#timer-reset-btn').addEventListener('click', () => {
    const added = flushElapsedTimerMinutes(false);
    stopTimer();
    state.timer.remainingSeconds = state.timer.totalSeconds;
    state.timer.loggedMinutesThisRun = 0;
    $('#timer-state').textContent = '准备就绪';
    updateTimerView();
    if (added > 0) showToast(`已将本次 ${added} 分钟自动保存至今日记录`);
  });

  updateTimerView();
}

/* ---------- Command Palette (⌘K) ---------- */
function buildSearchIndex() {
  const list = [];
  state.plan.notebooks.forEach((n) =>
    list.push({ title: `${n.code} ${n.title}`, meta: `站内精读 · ${n.sources}篇`, nbCode: n.code })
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
  state.plan.resources.wechat.forEach((w) =>
    list.push({ title: w.title, meta: `公众号 · ${w.author}`, url: w.url })
  );
  state.plan.weeks.forEach((w) =>
    list.push({ title: `阶段 ${w.week}: ${w.title}`, meta: w.phase, anchor: '#roadmap' })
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
        if (it.nbCode) openKbReader(it.nbCode, null);
        else if (it.url) window.open(it.url, '_blank', 'noopener,noreferrer');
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

/* ---------- Spotlight & Scroll Reveal ---------- */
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
    const payload = {
      schema_version: 2,
      daily_goal_minutes: DAILY_GOAL_MINUTES,
      daily_records: state.dailyRecords,
      completed_tasks: state.completedTasks,
      completed_resources: state.completedResources,
      disliked_resources: state.dislikedResources || {},
      bookmarked_resources: state.bookmarkedResources || {},
      custom_bookmark_categories: state.customBookmarkCategories || [],
      missions_done: state.missionsDone,
      kb_notes: state.kbNotes,
      exported_at: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ai-learning-log-${getLocalDateStr()}.json`;
    a.click();
    showToast('📦 已导出每日学习记录 JSON');
  });

  $('#import-progress-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data.daily_records && typeof data.daily_records === 'object') {
        state.dailyRecords = { ...state.dailyRecords, ...data.daily_records };
      }
      if (data.completed_tasks && typeof data.completed_tasks === 'object') {
        state.completedTasks = { ...state.completedTasks, ...data.completed_tasks };
      }
      if (data.completed_resources && typeof data.completed_resources === 'object') {
        state.completedResources = { ...state.completedResources, ...data.completed_resources };
      }
      if (data.disliked_resources && typeof data.disliked_resources === 'object') {
        state.dislikedResources = { ...state.dislikedResources, ...data.disliked_resources };
      }
      if (data.bookmarked_resources && typeof data.bookmarked_resources === 'object') {
        state.bookmarkedResources = { ...state.bookmarkedResources, ...data.bookmarked_resources };
      }
      if (Array.isArray(data.custom_bookmark_categories)) {
        const catMap = new Map();
        [...(state.customBookmarkCategories || []), ...data.custom_bookmark_categories].forEach((c) => {
          if (c && c.id && c.label) catMap.set(String(c.id), { ...c, id: String(c.id), label: String(c.label) });
        });
        state.customBookmarkCategories = Array.from(catMap.values());
      }
      if (data.missions_done && typeof data.missions_done === 'object') {
        state.missionsDone = { ...state.missionsDone, ...data.missions_done };
      }
      if (data.kb_notes && typeof data.kb_notes === 'object') {
        state.kbNotes = { ...state.kbNotes, ...data.kb_notes };
      }
      syncCompletedResourcesToDailyRecords();
      saveLocalState();
      renderProgressUI();
      renderCalendar();
      renderDayDetail();
      renderRoadmap();
      renderDailyBrief();
      renderResources();
      showToast(`✅ 已成功导入学习记录`);
    } catch {
      showToast('❌ JSON 格式无效，导入失败');
    }
    e.target.value = '';
  });
}

/* ---------- Bind UI Events ---------- */
function bindEvents() {
  // Smooth-scroll internal section anchors without leaving a sticky #hash that jumps on page reload
  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href') || '';
      if (href.length <= 1 || href.startsWith('#sync=')) return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      if (href === '#top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      if (window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    });
  });

  // Calendar Month Navigation
  $('#cal-prev-btn').addEventListener('click', () => {
    state.calMonth--;
    if (state.calMonth < 0) {
      state.calMonth = 11;
      state.calYear--;
    }
    renderCalendar();
  });

  $('#cal-next-btn').addEventListener('click', () => {
    state.calMonth++;
    if (state.calMonth > 11) {
      state.calMonth = 0;
      state.calYear++;
    }
    renderCalendar();
  });

  $('#cal-today-btn').addEventListener('click', () => {
    const now = new Date();
    state.calYear = now.getFullYear();
    state.calMonth = now.getMonth();
    state.selectedCalDate = getLocalDateStr(now);
    renderCalendar();
    renderDayDetail();
  });

  // Editable Historical Day Summary (auto-saves + syncs with Today's sidebar box)
  $('#detail-summary-input').addEventListener('input', (e) => {
    const d = state.selectedCalDate;
    if (!d || d > getLocalDateStr()) return;
    const rec = ensureDayRecord(d);
    rec.summary = e.target.value;
    rec.summaryUpdatedAt = new Date().toISOString();
    saveLocalState();
    $('#detail-save-state').textContent = '✓ 已自动保存';
    if (d === getLocalDateStr()) {
      $('#daily-note-input').value = e.target.value;
    }
  });

  // Today's sidebar summary input syncs directly with today's calendar record
  $('#daily-note-input').addEventListener('input', (e) => {
    const today = getLocalDateStr();
    const rec = ensureDayRecord(today);
    rec.summary = e.target.value;
    rec.summaryUpdatedAt = new Date().toISOString();
    saveLocalState();
    if (state.selectedCalDate === today) {
      $('#detail-summary-input').value = e.target.value;
      $('#detail-save-state').textContent = '✓ 已自动保存';
    }
  });

  // Roadmap filter
  $$('#roadmap-filters .filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('#roadmap-filters .filter-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.roadmapFilter = btn.dataset.track;
      state.uiTabs = normalizeUiTabs(state.uiTabs);
      state.uiTabs.roadmapFilter = state.roadmapFilter;
      persistUiTabs(true);
      renderRoadmap();
    });
  });

  // Resource platform & status filters
  $$('#platform-tabs .platform-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('#platform-tabs .platform-tab').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.platformFilter = btn.dataset.platform;
      state.resourcePage = 1;
      state.uiTabs = normalizeUiTabs(state.uiTabs);
      state.uiTabs.platformFilter = state.platformFilter;
      persistUiTabs(true);
      renderResources();
    });
  });

  $$('#resource-track-filters .status-seg').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('#resource-track-filters .status-seg').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.resourceTrackFilter = btn.dataset.track;
      state.resourcePage = 1;
      renderResources();
    });
  });

  $$('#resource-status-filters .status-seg').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('#resource-status-filters .status-seg').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.resourceStatusFilter = btn.dataset.status;
      state.resourcePage = 1;
      renderResources();
    });
  });

  $('#resource-search').addEventListener('input', (e) => {
    state.resourceSearch = e.target.value;
    state.resourcePage = 1;
    renderResources();
  });

  $('#refresh-data-btn').addEventListener('click', async () => {
    const btn = $('#refresh-data-btn');
    btn.classList.add('spinning');
    try {
      await loadAllData(true);
      renderDailyBrief();
      renderProgressUI();
      if (getActiveUserProfile().gistToken) {
        await syncWithCloud({ silent: true });
        showToast('✨ 已刷新学习内容并完成云端进度同步');
      } else {
        showToast('✨ 已拉取最新每日学习数据');
      }
    } catch {
      showToast('刷新失败，请检查网络连接');
    } finally {
      setTimeout(() => btn.classList.remove('spinning'), 450);
    }
  });
}

/* ---------- Hands-On Practice Playbook Modal ---------- */
function loadPlaybookStepsMap() {
  const uid = state.sync.activeUserId || 'default';
  try {
    return JSON.parse(localStorage.getItem(storageKeyForUser(PLAYBOOK_STEPS_KEY, uid)) || '{}') || {};
  } catch {
    return {};
  }
}

function savePlaybookStepsMap(map) {
  const uid = state.sync.activeUserId || 'default';
  try {
    localStorage.setItem(storageKeyForUser(PLAYBOOK_STEPS_KEY, uid), JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function getPlaybookTabKey(entry) {
  if (entry?.dayNumber != null && Number.isFinite(Number(entry.dayNumber))) {
    return `day-${Number(entry.dayNumber)}`;
  }
  return entry?.date ? `date-${entry.date}` : 'default';
}

function getSavedPlaybookCodeTab(tabKey) {
  const valid = new Set(['starter', 'solution', 'output']);
  const saved = state.uiTabs?.playbookCodeTabs?.[tabKey];
  return valid.has(saved) ? saved : 'starter';
}

function openPracticePlaybook(dateStr) {
  const entry = resolvePersonalizedBriefEntry(dateStr);
  if (!entry?.practicePlaybook) {
    showToast('该日期暂未配置分步实战手册');
    return;
  }
  state.playbook.open = true;
  state.playbook.date = dateStr;
  state.playbook.dayNumber = null;
  state.playbook.codeTab = getSavedPlaybookCodeTab(getPlaybookTabKey(entry));
  renderPracticePlaybook();
  $('#playbook-modal')?.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function openPracticePlaybookByDay(dayNumber) {
  const lesson = getCurriculumLessonByDay(dayNumber);
  if (!lesson?.practicePlaybook) {
    showToast(`Day ${dayNumber} 暂未配置分步实战手册`);
    return;
  }
  state.playbook.open = true;
  state.playbook.date = null;
  state.playbook.dayNumber = Number(dayNumber);
  state.playbook.codeTab = getSavedPlaybookCodeTab(getPlaybookTabKey(lesson));
  renderPracticePlaybook();
  $('#playbook-modal')?.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closePracticePlaybook() {
  state.playbook.open = false;
  $('#playbook-modal')?.classList.add('hidden');
  if (!state.kbReader.open && !state.curriculumModal.open) document.body.style.overflow = '';
}

function renderPracticePlaybook() {
  const isPreviewByDay = state.playbook.dayNumber != null && !state.playbook.date;
  const entry = isPreviewByDay
    ? getCurriculumLessonByDay(state.playbook.dayNumber)
    : resolvePersonalizedBriefEntry(state.playbook.date);
  const pb = entry?.practicePlaybook;
  if (!pb) return;

  const stepStoreKey = isPreviewByDay ? `day-${entry.dayNumber}` : entry.date;
  const tabStoreKey = getPlaybookTabKey(entry);
  const isPast = isPreviewByDay ? false : isPastDailyBriefDate(entry.date);
  const isDone = isPreviewByDay ? false : Boolean(state.missionsDone?.[entry.date]?.practice60);
  const stepsState = loadPlaybookStepsMap()[stepStoreKey] || {};
  const steps = Array.isArray(pb.steps) ? pb.steps : [];
  const doneStepCount = steps.filter((s) => Boolean(stepsState[String(s.step)])).length;

  $('#playbook-badges').innerHTML = `
    <span class="pb-badge-date">${isPreviewByDay ? `Day ${entry.dayNumber}` : escapeHtml(entry.date)} · ${escapeHtml(entry.badge || '实战任务')}</span>
    ${pb.modeBadge ? `<span class="pb-badge-free">${escapeHtml(pb.modeBadge)}</span>` : ''}
    ${pb.estimatedMinutes ? `<span class="nb-count">预计 ${pb.estimatedMinutes} 分钟</span>` : ''}
  `;
  $('#playbook-title').textContent = pb.title || '60 分钟分步实战手册';

  const prereqHtml = (pb.prerequisites || [])
    .map(
      (p) => `
      <div class="pb-cmd-block">
        <div class="pb-cmd-label">
          <span>${escapeHtml(p.label)}</span>
          <button type="button" class="btn-ghost-sm pb-copy-btn" data-copy="${encodeURIComponent(p.cmd)}">📋 复制命令</button>
        </div>
        <pre class="kb-code-pre"><code>${escapeHtml(p.cmd)}</code></pre>
      </div>`
    )
    .join('');

  const stepsHtml = steps
    .map((st) => {
      const checked = Boolean(stepsState[String(st.step)]);
      return `
        <div class="pb-step-card ${checked ? 'done' : ''}">
          <div class="pb-step-top">
            <button type="button" class="pb-step-check" data-pb-step="${st.step}" aria-label="标记步骤 ${st.step} 完成">${checked ? '✓' : st.step}</button>
            <div class="pb-step-main">
              <h4>${escapeHtml(st.title)}</h4>
              <p>${escapeHtml(st.explain)}</p>
              ${
                st.cmd
                  ? `<div class="pb-inline-cmd">
                      <code>${escapeHtml(st.cmd)}</code>
                      <button type="button" class="btn-ghost-sm pb-copy-btn" data-copy="${encodeURIComponent(st.cmd)}">复制</button>
                    </div>`
                  : ''
              }
              ${
                st.expectedOutput
                  ? `<div class="pb-expect-box"><strong>✅ 验收标准：</strong>${escapeHtml(st.expectedOutput)}</div>`
                  : ''
              }
            </div>
          </div>
        </div>`;
    })
    .join('');

  const codeTab = state.playbook.codeTab || 'starter';
  const activeCode =
    codeTab === 'solution'
      ? pb.solutionCode || ''
      : codeTab === 'output'
        ? pb.expectedConsoleOutput || ''
        : pb.starterCode || '';
  const activeFilename =
    codeTab === 'solution'
      ? (pb.starterFilename || 'practice.py').replace(/\.py$/, '_solution.py')
      : pb.starterFilename || 'practice.py';

  const faqHtml = (pb.troubleshooting || [])
    .map(
      (f) => `
      <details class="pb-faq-item">
        <summary>❓ ${escapeHtml(f.issue)}</summary>
        <p>${escapeHtml(f.fix)}</p>
      </details>`
    )
    .join('');

  const checkinActionHtml = isPreviewByDay
    ? `<span class="pb-done-pill">📖 课程库自主预习模式（步骤进度已自动保存）</span>`
    : isDone
      ? `<span class="pb-done-pill">✅ 已完成并计入 ${escapeHtml(entry.date)} 打卡</span>`
      : isPast
        ? `<span class="pb-done-pill locked">🔒 历史日期仅支持查阅练习</span>`
        : `<button type="button" class="btn btn-success btn-sm" id="pb-complete-mission-btn">✓ 跑通了！记入今日实战打卡</button>`;

  const body = $('#playbook-body');
  body.innerHTML = `
    <div class="pb-section pb-goal-box">
      <span class="kb-analysis-kicker">PLAIN-LANGUAGE GOAL · 白话任务拆解</span>
      <p>${escapeHtml(pb.goalPlain || '')}</p>
      ${pb.architectureFlow ? `<pre class="kb-arch-pre pb-arch-pre">${escapeHtml(pb.architectureFlow)}</pre>` : ''}
    </div>

    ${
      prereqHtml
        ? `<div class="pb-section">
            <h4 class="pb-sec-title">⚙️ 第 0 步：0 门槛环境准备（无需付费 API Key）</h4>
            ${prereqHtml}
          </div>`
        : ''
    }

    <div class="pb-section">
      <div class="pb-sec-head">
        <h4 class="pb-sec-title">🪜 分步操作清单（点击圆圈逐项打勾）</h4>
        <span class="mono-muted">步骤进度：${doneStepCount} / ${steps.length}</span>
      </div>
      <div class="pb-steps-list">${stepsHtml}</div>
    </div>

    <div class="pb-section">
      <div class="pb-sec-head">
        <h4 class="pb-sec-title">💻 开箱即用代码工作区（可直接下载运行）</h4>
        <div class="pb-code-actions">
          <button type="button" class="btn-ghost-sm pb-copy-btn" data-copy="${encodeURIComponent(activeCode)}">📋 复制当前内容</button>
          ${
            codeTab !== 'output'
              ? `<button type="button" class="btn btn-secondary btn-sm" id="pb-download-code-btn">⬇️ 下载 ${escapeHtml(activeFilename)}</button>`
              : ''
          }
        </div>
      </div>
      <div class="kb-lang-seg pb-code-tabs" role="tablist">
        <button type="button" class="kb-lang-btn ${codeTab === 'starter' ? 'active' : ''}" data-pb-tab="starter">📝 起步模板 Starter（含 TODO）</button>
        <button type="button" class="kb-lang-btn ${codeTab === 'solution' ? 'active' : ''}" data-pb-tab="solution">✅ 完整参考答案 Solution</button>
        <button type="button" class="kb-lang-btn ${codeTab === 'output' ? 'active' : ''}" data-pb-tab="output">🖥️ 预期终端输出</button>
      </div>
      <div class="kb-code-wrap" style="margin-top:10px">
        <div class="kb-code-head">
          <span>${codeTab === 'output' ? 'Terminal Output' : escapeHtml(activeFilename)}</span>
          <span>${codeTab === 'starter' ? '先跑通再补齐 TODO 1–3' : codeTab === 'solution' ? '可一键下载直接验证' : '看到类似日志即过关'}</span>
        </div>
        <pre class="kb-code-pre"><code>${escapeHtml(activeCode)}</code></pre>
      </div>
    </div>

    ${
      faqHtml
        ? `<div class="pb-section">
            <h4 class="pb-sec-title">🧯 常见报错与排查</h4>
            <div class="pb-faq-list">${faqHtml}</div>
          </div>`
        : ''
    }

    ${
      pb.realModelUpgrade
        ? `<div class="pb-upgrade-box">
            <strong>🔌 进阶（可选）：零成本升级为真实大模型</strong>
            <p>${escapeHtml(pb.realModelUpgrade)}</p>
          </div>`
        : ''
    }

    ${
      pb.bonusChallenge
        ? `<div class="kb-pitfall" style="margin-top:12px">
            <strong>🚀 10 分钟进阶挑战：</strong>${escapeHtml(pb.bonusChallenge)}
          </div>`
        : ''
    }

    <div class="kb-checkin-bar" style="margin-top:20px">
      <div>
        <strong>按步骤跑通今天的实验了吗？</strong>
        <div class="mono-muted">点击右侧按钮记录实际动手时长，并自动更新今日进度圆盘。</div>
      </div>
      ${checkinActionHtml}
    </div>
  `;

  body.querySelectorAll('.pb-copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(decodeURIComponent(btn.dataset.copy));
        showToast('📋 已复制到剪贴板');
      } catch {
        showToast('请手动选中复制');
      }
    });
  });

  body.querySelectorAll('[data-pb-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prevTop = body.scrollTop;
      const stepKey = String(btn.dataset.pbStep);
      const all = loadPlaybookStepsMap();
      all[stepStoreKey] = all[stepStoreKey] || {};
      all[stepStoreKey][stepKey] = !all[stepStoreKey][stepKey];
      savePlaybookStepsMap(all);
      renderPracticePlaybook();
      body.scrollTop = prevTop;
    });
  });

  body.querySelectorAll('[data-pb-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prevTop = body.scrollTop;
      const nextTab = btn.dataset.pbTab;
      state.playbook.codeTab = nextTab;
      state.uiTabs = normalizeUiTabs(state.uiTabs);
      state.uiTabs.playbookCodeTabs[tabStoreKey] = nextTab;
      persistUiTabs(true);
      renderPracticePlaybook();
      body.scrollTop = prevTop;
    });
  });

  body.querySelector('#pb-download-code-btn')?.addEventListener('click', () => {
    const blob = new Blob([activeCode], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFilename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`⬇️ 已下载 ${activeFilename}`);
  });

  body.querySelector('#pb-complete-mission-btn')?.addEventListener('click', () => {
    closePracticePlaybook();
    const checkBtn = document.querySelector('#mission-blocks .mission-check[data-mkey="practice60"]');
    if (checkBtn && !checkBtn.disabled) checkBtn.click();
  });
}

function initPracticePlaybook() {
  $('#playbook-close-btn')?.addEventListener('click', closePracticePlaybook);
  $('#playbook-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'playbook-modal') closePracticePlaybook();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.playbook.open) {
      closePracticePlaybook();
    }
  });
}

/* ---------- Master Curriculum Catalog & Lesson Viewer Modal ---------- */
function getImportedDaySet() {
  return new Set((state.curriculum?.days || []).map((d) => Number(d.dayNumber)));
}

function openCurriculumModal(initialDay = null) {
  state.curriculumModal.open = true;
  state.curriculumModal.selectedDay = initialDay != null ? Number(initialDay) : null;
  renderCurriculumModal();
  $('#curriculum-modal')?.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeCurriculumModal() {
  state.curriculumModal.open = false;
  $('#curriculum-modal')?.classList.add('hidden');
  if (!state.kbReader.open && !state.playbook.open) document.body.style.overflow = '';
}

function renderCurriculumModal() {
  const modalBody = $('#curriculum-modal-body');
  const headBadges = $('#curriculum-head-badges');
  const headTitle = $('#curriculum-modal-title');
  if (!modalBody) return;

  const courses = state.courseTracks?.courses || [];
  const importedSet = getImportedDaySet();
  const allLessons = courses.flatMap((c) =>
    (c.lessons || []).map((l) => ({
      ...l,
      stage: c.stage,
      courseId: c.id,
      courseTitle: c.title,
      track: l.track || c.track || 'coding',
      isImported: importedSet.has(Number(l.dayNumber)),
    }))
  );
  const totalCount = allLessons.length || (state.curriculum?.days?.length || 0);
  const importedCount = allLessons.filter((l) => l.isImported).length || importedSet.size;
  const comingCount = Math.max(0, totalCount - importedCount);

  const profile = getActiveUserProfile();
  const uname = profile?.username || profile?.id || 'default';
  const completedCnt = recomputeCompletedDays().length;
  const userCurrentDay = Math.min(Math.max(1, importedCount), completedCnt + 1);

  // Sub-view B: Imported Lesson Viewer
  if (state.curriculumModal.selectedDay != null) {
    const dayNum = Number(state.curriculumModal.selectedDay);
    const lesson = getCurriculumLessonByDay(dayNum);
    if (!lesson) {
      state.curriculumModal.selectedDay = null;
      renderCurriculumModal();
      return;
    }
    const nbMap = Object.fromEntries((state.plan?.notebooks || []).map((n) => [n.code, n]));
    const focusNb = nbMap[lesson.focusNotebook] || state.plan?.notebooks?.[0];
    const hasPrev = importedSet.has(dayNum - 1);
    const hasNext = importedSet.has(dayNum + 1);
    const userTag =
      dayNum <= completedCnt
        ? '<span class="pb-badge-free">✅ 你已通关本课</span>'
        : dayNum === userCurrentDay
          ? '<span class="pb-badge-date">🔥 你当前正在学本课</span>'
          : '<span class="nb-count">📖 抢先预览模式</span>';

    headBadges.innerHTML = `
      <span class="pb-badge-date">Day ${lesson.dayNumber} · ${escapeHtml(lesson.badge || '')}</span>
      ${renderTrackBadge(lesson.focusTrack, true)}
      ${userTag}
    `;
    headTitle.textContent = lesson.headline;

    const renderLinkChips = (cfg) => {
      const list = Array.isArray(cfg?.links) && cfg.links.length
        ? cfg.links
        : cfg?.url
          ? [{ label: cfg.label || '查看资料', url: cfg.url, nbCode: cfg.nbCode, sourceId: cfg.sourceId }]
          : [];
      return list
        .map((lk) => {
          if (lk.nbCode) {
            const tab = lk.sourceId ? 'articles' : 'guide';
            return `<button type="button" class="mission-link-chip" data-curr-kb-code="${escapeHtml(lk.nbCode)}" data-curr-kb-tab="${tab}" data-curr-kb-src="${escapeHtml(lk.sourceId || '')}">${escapeHtml(lk.label)}</button>`;
          }
          return `<a class="mission-link-chip" href="${escapeHtml(lk.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(lk.label)} ↗</a>`;
        })
        .join('');
    };

    const mLinks = lesson.missionLinks || {};
    modalBody.innerHTML = `
      <div class="curr-viewer-nav">
        <button type="button" class="btn-ghost-sm" id="curr-back-catalog-btn">← 返回总体课程计划</button>
        <div class="curr-viewer-pager">
          <button type="button" class="btn-ghost-sm" id="curr-prev-day-btn" ${hasPrev ? '' : 'disabled'}>← Day ${dayNum - 1}</button>
          <button type="button" class="btn-ghost-sm" id="curr-next-day-btn" ${hasNext ? '' : 'disabled'}>Day ${dayNum + 1} →</button>
        </div>
      </div>

      ${
        lesson.studyTips?.length
          ? `<div class="tips-box">
              <strong>💡 本课零基础前置桥接与教练提示</strong>
              <ul>${lesson.studyTips.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
            </div>`
          : ''
      }

      <div class="curr-viewer-blocks">
        <div class="curr-viewer-block">
          <div class="curr-viewer-block-head">
            <span class="mission-tag">0:00 – 0:40 · 40分钟输入精读</span>
            ${focusNb ? `<span class="nb-count">${focusNb.code}</span>` : ''}
          </div>
          <p>${escapeHtml(lesson.mission?.input40 || '')}</p>
          <div class="mission-links-row">${renderLinkChips(mLinks.input40)}</div>
        </div>

        <div class="curr-viewer-block practice">
          <div class="curr-viewer-block-head">
            <span class="mission-tag">0:40 – 1:40 · 60分钟动手实战</span>
            <span class="pb-badge-free">🆓 零 API Key 本地可跑</span>
          </div>
          <p>${escapeHtml(lesson.mission?.practice60 || '')}</p>
          <div class="mission-links-row">
            ${
              lesson.practicePlaybook
                ? `<button type="button" class="mission-link-chip playbook-trigger-chip" id="curr-open-playbook-btn">🛠️ 打开 Day ${lesson.dayNumber} 分步实战手册</button>`
                : ''
            }
            ${renderLinkChips(mLinks.practice60)}
          </div>
        </div>

        <div class="curr-viewer-block">
          <div class="curr-viewer-block-head">
            <span class="mission-tag">1:40 – 2:00 · 20分钟复盘沉淀</span>
          </div>
          <p>${escapeHtml(lesson.mission?.review20 || '')}</p>
          <div class="mission-links-row">${renderLinkChips(mLinks.review20)}</div>
          ${renderReviewGuideHtml(lesson.reviewGuide, { context: 'curriculum', dateStr: getLocalDateStr() })}
        </div>
      </div>
    `;

    bindReviewGuideActions(modalBody, lesson.reviewGuide, { dateStr: getLocalDateStr() });

    modalBody.querySelector('#curr-back-catalog-btn')?.addEventListener('click', () => {
      state.curriculumModal.selectedDay = null;
      renderCurriculumModal();
      modalBody.scrollTop = 0;
    });
    modalBody.querySelector('#curr-prev-day-btn')?.addEventListener('click', () => {
      if (hasPrev) {
        state.curriculumModal.selectedDay = dayNum - 1;
        renderCurriculumModal();
        modalBody.scrollTop = 0;
      }
    });
    modalBody.querySelector('#curr-next-day-btn')?.addEventListener('click', () => {
      if (hasNext) {
        state.curriculumModal.selectedDay = dayNum + 1;
        renderCurriculumModal();
        modalBody.scrollTop = 0;
      }
    });
    modalBody.querySelector('#curr-open-playbook-btn')?.addEventListener('click', () => {
      openPracticePlaybookByDay(lesson.dayNumber);
    });
    modalBody.querySelectorAll('[data-curr-kb-code]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openKbReader(btn.dataset.currKbCode, btn.dataset.currKbTab || 'guide', btn.dataset.currKbSrc || null);
      });
    });
    return;
  }

  // Sub-view A: Full Master Curriculum Catalog
  headBadges.innerHTML = `
    <span class="pb-badge-date">总计 ${totalCount} 课 · 8 大阶段</span>
    <span class="pb-badge-free">✅ 已导入可学 ${importedCount} 课</span>
    <span class="nb-count">⏳ Coming Soon ${comingCount} 课（每日 00:30 自动 +1）</span>
    <span class="daily-user-course-pill">👤 ${escapeHtml(uname)} · 当前 Day ${userCurrentDay}</span>
  `;
  headTitle.textContent = '📚 总体课程计划（已导入可点击进入 · 未导入显示 Coming Soon）';

  const sf = state.curriculumModal.statusFilter;
  const tf = state.curriculumModal.trackFilter;

  const stagesHtml = courses
    .map((course) => {
      const stageLessons = (course.lessons || []).map((l) => ({
        ...l,
        track: l.track || course.track || 'coding',
        isImported: importedSet.has(Number(l.dayNumber)),
      }));
      const stageImported = stageLessons.filter((l) => l.isImported).length;
      const filtered = stageLessons.filter((l) => {
        if (sf === 'imported' && !l.isImported) return false;
        if (sf === 'coming_soon' && l.isImported) return false;
        if (tf !== 'all' && l.track !== tf) return false;
        return true;
      });
      if (!filtered.length) return '';

      const stagePct = stageLessons.length ? Math.round((stageImported / stageLessons.length) * 100) : 0;
      const rowsHtml = filtered
        .map((l) => {
          const dn = Number(l.dayNumber);
          if (l.isImported) {
            const personalTag =
              dn <= completedCnt
                ? '<span class="curr-status-tag done">✅ 已通关</span>'
                : dn === userCurrentDay
                  ? '<span class="curr-status-tag current">🔥 当前课</span>'
                  : '<span class="curr-status-tag ready">已导入</span>';
            return `
              <button type="button" class="curr-lesson-row imported" data-open-curr-day="${dn}">
                <span class="curr-day-num">Day ${String(dn).padStart(2, '0')}</span>
                <div class="curr-lesson-main">
                  <div class="curr-lesson-title-line">
                    <span class="curr-lesson-title">${escapeHtml(l.title)}</span>
                    ${personalTag}
                  </div>
                  <span class="curr-lesson-concept">${escapeHtml(l.concept || '')}</span>
                </div>
                <span class="curr-enter-hint">进入学习 →</span>
              </button>`;
          }
          return `
            <div class="curr-lesson-row coming-soon" aria-disabled="true" title="每日 00:30 自动增量导入 1 课，导入后即可点击进入">
              <span class="curr-day-num">Day ${String(dn).padStart(2, '0')}</span>
              <div class="curr-lesson-main">
                <div class="curr-lesson-title-line">
                  <span class="curr-lesson-title">${escapeHtml(l.title)}</span>
                </div>
                <span class="curr-lesson-concept">${escapeHtml(l.concept || '')}</span>
              </div>
              <span class="curr-coming-pill">⏳ Coming Soon</span>
            </div>`;
        })
        .join('');

      return `
        <section class="curr-stage-card" data-track="${course.track || 'coding'}">
          <div class="curr-stage-head">
            <div class="curr-stage-title-wrap">
              ${renderTrackBadge(course.track, true)}
              <h4>${escapeHtml(course.title)}</h4>
            </div>
            <span class="curr-stage-stat">${stageImported} / ${stageLessons.length} 课已导入 (${stagePct}%)</span>
          </div>
          <div class="curr-lesson-list">${rowsHtml}</div>
        </section>`;
    })
    .filter(Boolean)
    .join('');

  modalBody.innerHTML = `
    <div class="curr-toolbar">
      <div class="kb-lang-seg" role="tablist" aria-label="按导入状态筛选">
        <button type="button" class="kb-lang-btn ${sf === 'all' ? 'active' : ''}" data-curr-status="all">全部 (${totalCount})</button>
        <button type="button" class="kb-lang-btn ${sf === 'imported' ? 'active' : ''}" data-curr-status="imported">✅ 已导入可学 (${importedCount})</button>
        <button type="button" class="kb-lang-btn ${sf === 'coming_soon' ? 'active' : ''}" data-curr-status="coming_soon">⏳ Coming Soon (${comingCount})</button>
      </div>
      <div class="kb-lang-seg" role="tablist" aria-label="按赛道筛选">
        <button type="button" class="kb-lang-btn ${tf === 'all' ? 'active' : ''}" data-curr-track="all">全部赛道</button>
        <button type="button" class="kb-lang-btn ${tf === 'coding' ? 'active' : ''}" data-curr-track="coding">AI 编程</button>
        <button type="button" class="kb-lang-btn ${tf === 'bio' ? 'active' : ''}" data-curr-track="bio">AI 医疗生物</button>
        <button type="button" class="kb-lang-btn ${tf === 'hardware' ? 'active' : ''}" data-curr-track="hardware">AIoT与AI硬件</button>
      </div>
    </div>
    <div class="curr-stages-wrap">
      ${stagesHtml || '<div class="detail-empty">当前筛选条件下暂无课程。</div>'}
    </div>
  `;

  modalBody.querySelectorAll('[data-curr-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.curriculumModal.statusFilter = btn.dataset.currStatus;
      state.uiTabs = normalizeUiTabs(state.uiTabs);
      state.uiTabs.curriculumStatusFilter = state.curriculumModal.statusFilter;
      persistUiTabs(true);
      renderCurriculumModal();
    });
  });
  modalBody.querySelectorAll('[data-curr-track]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.curriculumModal.trackFilter = btn.dataset.currTrack;
      state.uiTabs = normalizeUiTabs(state.uiTabs);
      state.uiTabs.curriculumTrackFilter = state.curriculumModal.trackFilter;
      persistUiTabs(true);
      renderCurriculumModal();
    });
  });
  modalBody.querySelectorAll('[data-open-curr-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.curriculumModal.selectedDay = Number(btn.dataset.openCurrDay);
      renderCurriculumModal();
      modalBody.scrollTop = 0;
    });
  });
}

function initCurriculumModal() {
  $('#daily-open-curriculum-btn')?.addEventListener('click', () => openCurriculumModal(null));
  $('#roadmap-open-curriculum-btn')?.addEventListener('click', () => openCurriculumModal(null));
  $('#curriculum-close-btn')?.addEventListener('click', closeCurriculumModal);
  $('#curriculum-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'curriculum-modal') closeCurriculumModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.curriculumModal.open && !state.playbook.open && !state.kbReader.open) {
      closeCurriculumModal();
    }
  });
}

let pendingDislikeItem = null;

function openDislikeModal(item) {
  const modal = $('#dislike-modal');
  if (!modal || !item) return;
  pendingDislikeItem = item;
  const titleEl = $('#dislike-item-title');
  if (titleEl) {
    titleEl.innerHTML = `${renderTrackBadge(item.track, true)} <strong>${escapeHtml(item.title)}</strong>`;
  }
  const provEl = $('#dislike-provenance-box');
  if (provEl) {
    const d = item.discovery;
    const srcLabel = d ? DISCOVERY_SOURCE_LABELS[d.source] || d.source || '自动检索' : '历史入库';
    const qText = d?.query ? escapeHtml(d.query) : '未记录具体搜索词';
    const kwText = d?.matchedKeywords?.length ? escapeHtml(d.matchedKeywords.join(' / ')) : '无';
    const reasonLine = d?.reason ? `<div class="dislike-prov-row"><span>说明</span><code>${escapeHtml(d.reason)}</code></div>` : '';
    provEl.innerHTML = `
      <div class="dislike-prov-title">🔍 该来源当初为何被检索命中</div>
      <div class="dislike-prov-row"><span>发现渠道</span><strong>${escapeHtml(srcLabel)}</strong></div>
      <div class="dislike-prov-row"><span>搜索词 / Query</span><code>${qText}</code></div>
      <div class="dislike-prov-row"><span>命中关键词</span><strong>${kwText}</strong></div>
      ${reasonLine}
    `;
  }
  $$('#dislike-reasons-grid .dislike-reason-chip').forEach((chip) => chip.classList.remove('active'));
  const kwInput = $('#dislike-keywords-input');
  if (kwInput) kwInput.value = '';
  const noteInput = $('#dislike-note-input');
  if (noteInput) noteInput.value = '';
  modal.classList.remove('hidden');
}

function closeDislikeModal() {
  pendingDislikeItem = null;
  $('#dislike-modal')?.classList.add('hidden');
}

function initDislikeModal() {
  const modal = $('#dislike-modal');
  if (!modal) return;
  $$('#dislike-reasons-grid .dislike-reason-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      chip.classList.toggle('active');
    });
  });
  $('#dislike-close-btn')?.addEventListener('click', closeDislikeModal);
  $('#dislike-cancel-btn')?.addEventListener('click', closeDislikeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeDislikeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeDislikeModal();
  });
  $('#dislike-confirm-btn')?.addEventListener('click', () => {
    if (!pendingDislikeItem) return;
    const reasons = $$('#dislike-reasons-grid .dislike-reason-chip.active').map((c) => c.dataset.dislikeReason);
    if (!reasons.length) {
      showToast('请至少选择 1 个不喜欢的原因');
      return;
    }
    const rawKws = ($('#dislike-keywords-input')?.value || '').trim();
    const excludeKeywords = rawKws
      ? rawKws
          .split(/[,，、;\n]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const note = ($('#dislike-note-input')?.value || '').trim();
    const it = pendingDislikeItem;
    state.dislikedResources = state.dislikedResources || {};
    state.dislikedResources[it.id] = {
      id: it.id,
      url: it.url,
      title: it.title,
      platform: it.platform,
      track: it.track,
      author: it.author || '',
      discovery: it.discovery || null,
      reasons,
      excludeKeywords,
      note,
      dislikedAt: new Date().toISOString(),
    };
    delete state.deletedItems[`dislike::${it.id}`];
    saveLocalState();
    closeDislikeModal();
    renderResources();
    showToast('👎 已屏蔽并记录原因（云同步后将自动用于优化后续抓源）');
  });
}

let pendingBookmarkItem = null;
let selectedBookmarkCatId = 'core';

function renderBookmarkCategoryChips() {
  const grid = $('#bookmark-categories-grid');
  if (!grid) return;
  const cats = getAllBookmarkCategories();
  if (!cats.some((c) => c.id === selectedBookmarkCatId)) {
    selectedBookmarkCatId = cats[0]?.id || 'core';
  }
  grid.innerHTML = cats
    .map((c) => {
      const delHtml = c.isCustom
        ? `<span class="bm-cat-del" data-del-bm-cat="${escapeHtml(c.id)}" title="删除此自定义类别" aria-label="删除类别 ${escapeHtml(c.label)}">×</span>`
        : '';
      return `<button type="button" class="bookmark-cat-chip${c.id === selectedBookmarkCatId ? ' active' : ''}" data-bm-cat-select="${escapeHtml(c.id)}">${escapeHtml(c.icon)} ${escapeHtml(c.label)}${delHtml}</button>`;
    })
    .join('');

  grid.querySelectorAll('[data-bm-cat-select]').forEach((chip) => {
    chip.addEventListener('click', () => {
      selectedBookmarkCatId = chip.dataset.bmCatSelect;
      renderBookmarkCategoryChips();
    });
  });

  grid.querySelectorAll('[data-del-bm-cat]').forEach((delBtn) => {
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const catId = delBtn.dataset.delBmCat;
      const target = (state.customBookmarkCategories || []).find((c) => String(c.id) === catId);
      state.customBookmarkCategories = (state.customBookmarkCategories || []).filter((c) => String(c.id) !== catId);
      state.deletedItems[`bookmark_cat::${catId}`] = new Date().toISOString();
      if (selectedBookmarkCatId === catId) {
        selectedBookmarkCatId = getPresetBookmarkCategories()[0]?.id || 'core';
      }
      saveLocalState();
      renderBookmarkCategoryChips();
      renderResources();
      showToast(`已删除自定义类别${target?.label ? `「${target.label}」` : ''}`);
    });
  });
}

function openBookmarkModal(item) {
  const modal = $('#bookmark-modal');
  if (!modal || !item) return;
  pendingBookmarkItem = item;
  const existing = state.bookmarkedResources?.[item.id] || null;

  const heading = $('#bookmark-modal-heading');
  if (heading) {
    heading.textContent = existing ? '⭐ 编辑收藏类别与备注' : '⭐ 收藏资源 · 选择学习类别';
  }
  const titleEl = $('#bookmark-item-title');
  if (titleEl) {
    titleEl.innerHTML = `${renderTrackBadge(item.track, true)} <strong>${escapeHtml(item.title)}</strong>`;
  }

  selectedBookmarkCatId =
    existing?.categoryId || state.lastBookmarkCategoryId || getPresetBookmarkCategories()[0]?.id || 'core';
  renderBookmarkCategoryChips();

  const noteInput = $('#bookmark-note-input');
  if (noteInput) noteInput.value = existing?.note || '';
  const customInput = $('#bookmark-custom-cat-input');
  if (customInput) customInput.value = '';
  const removeBtn = $('#bookmark-remove-btn');
  if (removeBtn) removeBtn.classList.toggle('hidden', !existing);

  modal.classList.remove('hidden');
}

function closeBookmarkModal() {
  pendingBookmarkItem = null;
  $('#bookmark-modal')?.classList.add('hidden');
}

function handleAddCustomBookmarkCategory() {
  const input = $('#bookmark-custom-cat-input');
  if (!input) return;
  const label = input.value.trim();
  if (!label) {
    showToast('请输入自定义类别名称');
    return;
  }
  if (label.length > 16) {
    showToast('类别名称最多 16 个字符');
    return;
  }
  const existing = getAllBookmarkCategories().find((c) => c.label.toLowerCase() === label.toLowerCase());
  if (existing) {
    selectedBookmarkCatId = existing.id;
    input.value = '';
    renderBookmarkCategoryChips();
    showToast(`已选中已有类别「${existing.label}」`);
    return;
  }
  const newCat = {
    id: `custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    label,
    icon: '🏷️',
    createdAt: new Date().toISOString(),
  };
  state.customBookmarkCategories = Array.isArray(state.customBookmarkCategories)
    ? [...state.customBookmarkCategories, newCat]
    : [newCat];
  delete state.deletedItems[`bookmark_cat::${newCat.id}`];
  selectedBookmarkCatId = newCat.id;
  input.value = '';
  saveLocalState();
  renderBookmarkCategoryChips();
  showToast(`✅ 已新增类别「${label}」`);
}

function initBookmarkModal() {
  const modal = $('#bookmark-modal');
  if (!modal) return;
  $('#bookmark-close-btn')?.addEventListener('click', closeBookmarkModal);
  $('#bookmark-cancel-btn')?.addEventListener('click', closeBookmarkModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeBookmarkModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeBookmarkModal();
  });

  $('#bookmark-add-cat-btn')?.addEventListener('click', handleAddCustomBookmarkCategory);
  $('#bookmark-custom-cat-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCustomBookmarkCategory();
    }
  });

  $('#bookmark-confirm-btn')?.addEventListener('click', () => {
    if (!pendingBookmarkItem) return;
    const it = pendingBookmarkItem;
    const existing = state.bookmarkedResources?.[it.id] || null;
    const catMeta = getBookmarkCategoryMeta(selectedBookmarkCatId, existing?.categoryLabel || '');
    const note = ($('#bookmark-note-input')?.value || '').trim();
    const now = new Date().toISOString();
    state.bookmarkedResources = state.bookmarkedResources || {};
    state.bookmarkedResources[it.id] = {
      id: it.id,
      url: it.url,
      title: it.title,
      platform: it.platform,
      track: it.track,
      author: it.author || '',
      categoryId: catMeta.id,
      categoryLabel: catMeta.label,
      note,
      bookmarkedAt: existing?.bookmarkedAt || now,
      updatedAt: now,
    };
    state.lastBookmarkCategoryId = catMeta.id;
    delete state.deletedItems[`bookmark::${it.id}`];
    saveLocalState();
    closeBookmarkModal();
    renderResources();
    showToast(`⭐ 已收藏至「${catMeta.icon} ${catMeta.label}」`);
  });

  $('#bookmark-remove-btn')?.addEventListener('click', () => {
    if (!pendingBookmarkItem) return;
    const id = pendingBookmarkItem.id;
    if (state.bookmarkedResources?.[id]) {
      delete state.bookmarkedResources[id];
      state.deletedItems[`bookmark::${id}`] = new Date().toISOString();
    }
    saveLocalState();
    closeBookmarkModal();
    renderResources();
    showToast('已取消收藏');
  });
}

/* ---------- Bootstrap ---------- */
async function init() {
  initTheme();
  loadUsersRegistry();
  const importedFromLink = consumeSyncHashFromUrl();
  // Always start from the very top on page load/refresh (clear stale section #hash & override browser scroll restoration)
  if (window.location.hash && !window.location.hash.startsWith('#sync=')) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  loadLocalState();
  renderSyncPill();
  try {
    await loadAllData(false);
    syncCompletedResourcesToDailyRecords();
    renderHeroTracks();
    renderProgressUI();
    renderDailyBrief();
    renderCalendar();
    renderDayDetail();
    renderRoadmap();
    renderNotebooks();
    renderResources();
    initTimer();
    initDurationModal();
    initDislikeModal();
    initBookmarkModal();
    initKbReader();
    initPracticePlaybook();
    initCurriculumModal();
    initCloudSync();
    initCommandPalette();
    initProgressIO();
    bindEvents();
    attachSpotlightListeners();
    initScrollReveal();
    requestAnimationFrame(() => window.scrollTo(0, 0));

    if (getActiveUserProfile().gistToken) {
      await syncWithCloud({ silent: !importedFromLink });
      if (importedFromLink) {
        showToast(`☁️ 已自动登录 ${getActiveUserProfile().username} 并同步云端学习进度！`);
      }
    }
  } catch (err) {
    console.error(err);
    showToast('数据加载失败：请通过 HTTP 服务访问本页面');
  }
}

init();
