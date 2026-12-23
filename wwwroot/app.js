/* League Progression Overhaul web panel. Vanilla ES module, no dependencies. */

const API = "/leagueprogression/api";
const LANG_KEY = "leagueprogression.ui.lang";
const THEME_KEY = "leagueprogression.ui.theme";
const AUTO_REFRESH_MS = 30000;
const RANK_COUNT = 7;
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII"];
const COUNTER_KEYS = ["raids", "survivedRaids", "currentStreak", "bestStreak", "pmcKills", "bossKills", "kills", "scavRaids", "totalXp"];
const CHALLENGE_KEYS = ["raids", "survivedRaids", "survivalStreak", "pmcKills", "bossKills", "kills", "quests"];

/* ------------------------------------------------------------------- i18n */

const I18N = {
  en: {
    nav: { overview: "Overview", player: "Player", ranks: "Ranks", config: "Config", settings: "Settings" },
    navGroup: { league: "League", system: "System" },
    sub: {
      overview: "Players, their ranks and the current league round.",
      player: "Counters, cohort leaderboard, history and manual actions.",
      ranks: "The seven ranks and their rewards.",
      config: "Progression mode, league rules, milestones and rewards.",
      settings: "Panel language and theme. Stored in this browser.",
    },
    brandSub: "server panel",
    online: "Server online",
    offline: "Server offline",
    links: { label: "Links", githubTip: "Project page on GitHub" },
    act: {
      refresh: "Refresh", reload: "Reload", autoRefresh: "Auto-refresh", autoRefreshHint: "Refresh every 30 seconds",
      save: "Save", discard: "Discard", cancel: "Cancel", confirm: "Confirm", dismiss: "Dismiss", add: "Add", remove: "Remove",
    },
    theme: { label: "Theme", toggle: "Toggle theme", dark: "Dark", light: "Light", hint: "Applies immediately." },
    settings: { language: "Language", en: "English", ru: "Русский", languageHint: "Only the panel. In-game texts follow the game language." },
    loading: "Loading…",
    rank: { r0: "No rank", r1: "Rookie", r2: "Survivor", r3: "Hardened", r4: "Relentless", r5: "Reborn", r6: "Initiate", r7: "Conductor" },
    mode: { league: "League", milestones: "Milestones", instant: "Instant" },
    ov: {
      players: "Players", mode: "Mode", roundEnd: "Current round ends", roundEndHint: "Nearest round end among players",
      noRound: "No active round", leaguesScreen: "Leagues screen", on: "on", off: "off",
      unlocker: "LeagueUnlocker detected. Its mod conflicts with progression: remove it, or check the compatibility setting in Config.",
      empty: "No profiles yet. Create a profile and play a raid.",
    },
    col: {
      nickname: "Nickname", level: "Level", rank: "Rank", maxRank: "Max rank", place: "Place", score: "Score",
      endsIn: "Round ends in", time: "Time", from: "From", to: "To", xp: "XP",
    },
    pl: {
      select: "Player", none: "No players yet.", back: "All players", side: "Side", counters: "Counters",
      rewarded: "Rewarded ranks", nothing: "Nothing delivered yet.", board: "Cohort leaderboard",
      noBoard: "No active cohort for this player.", promoteZone: "Promotion: top {n}", demoteZone: "Demotion: bottom {n}",
      you: "selected player", history: "History", noHistory: "No finished rounds yet.",
      next: "Next rank requirements", nextFor: "Requirements for {rank}", noNext: "No further requirements.",
      combineAny: "Level OR all challenges", combineAll: "Level AND all challenges",
      actions: "Actions", setRank: "Set rank", apply: "Apply", endRound: "End round now", reset: "Reset progress",
      resetHint: "Reset removes the progress entry. Rewards already given stay in the profile.",
    },
    counter: {
      raids: "Raids", survivedRaids: "Survived raids", currentStreak: "Current streak", bestStreak: "Best streak",
      pmcKills: "PMC kills", bossKills: "Boss kills", kills: "All kills", scavRaids: "Scav raids", totalXp: "Total XP",
    },
    ch: {
      level: "Level", raids: "Raids", survivedRaids: "Survived raids", survivalStreak: "Survival streak",
      pmcKills: "PMC kills", bossKills: "Boss kills", kills: "All kills", quests: "Quests",
    },
    dlg: {
      setTitle: "Set rank", setBody: "Set {name} to {rank}? Rewards for newly reached ranks will be delivered.",
      endTitle: "End round", endBody: "Finish the current round of {name} now and apply promotion or demotion?",
      resetTitle: "Reset progress", resetBody: "Delete all league progress of {name}? This cannot be undone.",
    },
    ranks: { noRewards: "No rewards.", empty: "The rank catalog is empty." },
    cfg: {
      tabForm: "Form", tabJson: "JSON", general: "General", mode: "Progression mode", leaguesScreen: "Enable in-game Leagues screen",
      league: "League", inactive: "not used in the current mode", roundDays: "Round length, days", cohortSize: "Cohort size",
      countScavRaids: "Count XP from scav raids", freezeInactive: "Keep rank after a round without raids",
      perRank: "Per rank", promote: "Promote (top N)", demote: "Demote (bottom N)", botMin: "Bot XP min", botMax: "Bot XP max",
      milestones: "Milestones", combine: "Combine level and challenges", any: "any: level OR challenges", all: "all: level AND challenges",
      useLevel: "Use level thresholds", useChallenges: "Use challenges", thresholds: "Level thresholds",
      challenges: "Challenges", noChallenges: "No conditions.", questsPh: "quest ids, comma separated",
      rewards: "Rewards", includeArenaOnly: "Include Arena-only rewards", unlockCustomizations: "Unlock customizations",
      sendItemsByMail: "Send items by mail", notifications: "Notifications", mail: "Mail about rank changes",
      compat: "Compatibility", leagueUnlocker: "LeagueUnlocker", skipDelivered: "skipDelivered: do not resend delivered items", ignore: "ignore",
      unsaved: "Unsaved changes", invalid: "Fix the highlighted values", saveNote: "Changes apply on the running server right after saving.",
    },
    discard: "Discard unsaved changes?",
    toast: {
      saved: "Config saved.", saveFailed: "Saving failed", loadFailed: "Could not load data", actionFailed: "Action failed",
      invalidJson: "Invalid JSON", rankSet: "Rank updated.", roundEnded: "Round finished.", reset: "Progress reset.",
    },
  },
  ru: {
    nav: { overview: "Обзор", player: "Игрок", ranks: "Ранги", config: "Конфиг", settings: "Настройки" },
    navGroup: { league: "Лига", system: "Система" },
    sub: {
      overview: "Игроки, их ранги и текущий раунд лиги.",
      player: "Счётчики, таблица когорты, история и ручные действия.",
      ranks: "Семь рангов и награды за них.",
      config: "Режим прогрессии, правила лиги, вехи и награды.",
      settings: "Язык и тема панели. Хранятся в этом браузере.",
    },
    brandSub: "панель сервера",
    online: "Сервер в сети",
    offline: "Сервер недоступен",
    links: { label: "Ссылки", githubTip: "Страница проекта на GitHub" },
    act: {
      refresh: "Обновить", reload: "Перезагрузить", autoRefresh: "Автообновление", autoRefreshHint: "Обновлять каждые 30 секунд",
      save: "Сохранить", discard: "Отменить", cancel: "Отмена", confirm: "Подтвердить", dismiss: "Закрыть", add: "Добавить", remove: "Удалить",
    },
    theme: { label: "Тема", toggle: "Переключить тему", dark: "Тёмная", light: "Светлая", hint: "Применяется сразу." },
    settings: { language: "Язык", en: "English", ru: "Русский", languageHint: "Только панель. Тексты в игре следуют языку игры." },
    loading: "Загрузка…",
    rank: { r0: "Без ранга", r1: "Новобранец", r2: "Выживший", r3: "Матёрый", r4: "Беспощадный", r5: "Переродившийся", r6: "Посвящённый", r7: "Дирижёр" },
    mode: { league: "Лига", milestones: "Вехи", instant: "Сразу всё" },
    ov: {
      players: "Игроки", mode: "Режим", roundEnd: "Конец текущего раунда", roundEndHint: "Ближайший конец раунда среди игроков",
      noRound: "Нет активного раунда", leaguesScreen: "Экран лиг", on: "вкл", off: "выкл",
      unlocker: "Обнаружен LeagueUnlocker. Он конфликтует с прогрессией: удалите мод или проверьте настройку совместимости в конфиге.",
      empty: "Профилей пока нет. Создайте профиль и сыграйте рейд.",
    },
    col: {
      nickname: "Ник", level: "Уровень", rank: "Ранг", maxRank: "Макс. ранг", place: "Место", score: "Очки",
      endsIn: "До конца раунда", time: "Время", from: "Было", to: "Стало", xp: "Опыт",
    },
    pl: {
      select: "Игрок", none: "Игроков пока нет.", back: "Все игроки", side: "Сторона", counters: "Счётчики",
      rewarded: "Награждённые ранги", nothing: "Пока ничего не выдано.", board: "Таблица когорты",
      noBoard: "У этого игрока нет активной когорты.", promoteZone: "Повышение: первые {n}", demoteZone: "Понижение: последние {n}",
      you: "выбранный игрок", history: "История", noHistory: "Завершённых раундов пока нет.",
      next: "Требования следующего ранга", nextFor: "Требования для ранга «{rank}»", noNext: "Дальнейших требований нет.",
      combineAny: "Уровень ИЛИ все испытания", combineAll: "Уровень И все испытания",
      actions: "Действия", setRank: "Назначить ранг", apply: "Применить", endRound: "Завершить раунд", reset: "Сбросить прогресс",
      resetHint: "Сброс удаляет запись прогресса. Уже выданные награды остаются в профиле.",
    },
    counter: {
      raids: "Рейды", survivedRaids: "Выжил", currentStreak: "Текущая серия", bestStreak: "Лучшая серия",
      pmcKills: "Убито ЧВК", bossKills: "Убито боссов", kills: "Всего убийств", scavRaids: "Рейды за Дикого", totalXp: "Всего опыта",
    },
    ch: {
      level: "Уровень", raids: "Рейды", survivedRaids: "Выжить в рейдах", survivalStreak: "Серия выживаний",
      pmcKills: "Убить ЧВК", bossKills: "Убить боссов", kills: "Всего убийств", quests: "Квесты",
    },
    dlg: {
      setTitle: "Назначить ранг", setBody: "Назначить игроку {name} ранг «{rank}»? Награды за впервые достигнутые ранги будут выданы.",
      endTitle: "Завершить раунд", endBody: "Завершить текущий раунд игрока {name} и применить повышение или понижение?",
      resetTitle: "Сбросить прогресс", resetBody: "Удалить весь прогресс лиги игрока {name}? Отменить это нельзя.",
    },
    ranks: { noRewards: "Наград нет.", empty: "Каталог рангов пуст." },
    cfg: {
      tabForm: "Форма", tabJson: "JSON", general: "Общее", mode: "Режим прогрессии", leaguesScreen: "Включить экран лиг в игре",
      league: "Лига", inactive: "не используется в текущем режиме", roundDays: "Длина раунда, дней", cohortSize: "Размер когорты",
      countScavRaids: "Считать опыт за рейды Диким", freezeInactive: "Сохранять ранг после раунда без рейдов",
      perRank: "По рангам", promote: "Повышение (первые N)", demote: "Понижение (последние N)", botMin: "Опыт ботов, мин", botMax: "Опыт ботов, макс",
      milestones: "Вехи", combine: "Сочетание уровня и испытаний", any: "any: уровень ИЛИ испытания", all: "all: уровень И испытания",
      useLevel: "Учитывать пороги уровня", useChallenges: "Учитывать испытания", thresholds: "Пороги уровня",
      challenges: "Испытания", noChallenges: "Условий нет.", questsPh: "id квестов через запятую",
      rewards: "Награды", includeArenaOnly: "Включать награды только для Арены", unlockCustomizations: "Открывать кастомизацию",
      sendItemsByMail: "Отправлять предметы почтой", notifications: "Уведомления", mail: "Письма об изменении ранга",
      compat: "Совместимость", leagueUnlocker: "LeagueUnlocker", skipDelivered: "skipDelivered: не выдавать предметы повторно", ignore: "ignore: не учитывать",
      unsaved: "Есть несохранённые изменения", invalid: "Исправьте выделенные значения", saveNote: "Изменения применяются на работающем сервере сразу после сохранения.",
    },
    discard: "Отменить несохранённые изменения?",
    toast: {
      saved: "Конфиг сохранён.", saveFailed: "Не удалось сохранить", loadFailed: "Не удалось загрузить данные", actionFailed: "Действие не выполнено",
      invalidJson: "Некорректный JSON", rankSet: "Ранг изменён.", roundEnded: "Раунд завершён.", reset: "Прогресс сброшен.",
    },
  },
};

/* ---------------------------------------------------------------- helpers */

function escapeHtml(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
const h = escapeHtml;

function t(path) {
  const walk = (dict) => path.split(".").reduce((cur, p) => cur?.[p], dict);
  const v = walk(I18N[lang]);
  if (typeof v === "string") return v;
  const en = walk(I18N.en);
  return typeof en === "string" ? en : path;
}

function tp(path, vars) {
  return t(path).replace(/\{(\w+)\}/g, (_, k) => (vars && k in vars ? String(vars[k]) : `{${k}}`));
}

/** Server strings may be plain or {en, ru}. */
function localized(v) {
  if (v == null) return "";
  if (typeof v === "object") return String(v[lang] || v.en || "");
  return String(v);
}

const locale = () => (lang === "ru" ? "ru-RU" : "en-US");
const isObj = (v) => v != null && typeof v === "object" && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v));

function fmtInt(v) {
  if (v == null || v === "") return "—";
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString(locale()) : "—";
}

/** Unix seconds, unix ms or ISO string -> ms (null if unknown). */
function toMs(v) {
  if (v == null || v === "") return null;
  const n = Number(v);
  if (Number.isFinite(n)) return n <= 0 ? null : n < 1e12 ? n * 1000 : n;
  const d = Date.parse(v);
  return Number.isNaN(d) ? null : d;
}

function fmtDate(v) {
  const ms = toMs(v);
  return ms == null ? "—" : new Date(ms).toLocaleString(locale(), { dateStyle: "short", timeStyle: "short" });
}

function countdownText(ms) {
  if (ms == null) return "—";
  let s = Math.max(0, Math.floor((ms - (Date.now() + clockSkew)) / 1000));
  const d = Math.floor(s / 86400);
  s %= 86400;
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const u = lang === "ru" ? ["д", "ч", "м", "с"] : ["d", "h", "m", "s"];
  if (d > 0) return `${d}${u[0]} ${hh}${u[1]} ${mm}${u[2]}`;
  return `${hh}${u[1]} ${mm}${u[2]} ${s % 60}${u[3]}`;
}

function countdownHtml(v) {
  const ms = toMs(v);
  if (ms == null) return "—";
  return `<span class="num" data-countdown="${ms}" title="${h(fmtDate(ms))}">${h(countdownText(ms))}</span>`;
}

function rankName(rank) {
  const n = Number(rank) || 0;
  const fromApi = n > 0 ? localized(catalog.get(n)?.name) : "";
  return fromApi || (n >= 0 && n <= RANK_COUNT ? t(`rank.r${n}`) : String(n));
}

function rankBadge(rank) {
  const n = Number(rank) || 0;
  return `<span class="rank-badge ${n ? "" : "none"}"><span class="rank-num">${n ? ROMAN[n] || n : "—"}</span><span>${h(rankName(n))}</span></span>`;
}

/* ------------------------------------------------------------------ state */

const SECTIONS = [
  { id: "overview", group: "league", icon: "home" },
  { id: "player", group: "league", icon: "user" },
  { id: "ranks", group: "league", icon: "layers" },
  { id: "config", group: "system", icon: "sliders" },
  { id: "settings", group: "system", icon: "gear" },
];
const GROUP_ORDER = ["league", "system"];
const SIDE_LINKS = [
  { id: "github", label: "GitHub", href: "https://github.com/SVAR316/League-Progression-Overhaul", icon: "github" },
];

let root = null;
let sectionId = "overview";
let lang = stored(LANG_KEY) === "ru" ? "ru" : "en";
let theme = loadTheme();
let loadToken = 0;
let busy = false;
let brand = { version: "", online: null };
let catalog = new Map();
let playerId = null;
let autoRefresh = true;
let autoTimer = 0;
let tickTimer = 0;
let clockSkew = 0;
let cfg = null;

function stored(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function store(key, value) {
  try { localStorage.setItem(key, value); } catch { /* ignore */ }
}
function loadTheme() {
  const v = stored(THEME_KEY);
  if (v === "light" || v === "dark") return v;
  return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function setTheme(next) {
  theme = next === "light" ? "light" : "dark";
  store(THEME_KEY, theme);
  document.documentElement.setAttribute("data-theme", theme);
  // Swap only the icon: a re-render would drop unsaved config edits.
  const btn = root?.querySelector('.actions [data-act="theme"]');
  if (btn) btn.innerHTML = icon(theme === "dark" ? "sun" : "moon");
}

function setLang(next) {
  lang = next === "ru" ? "ru" : "en";
  store(LANG_KEY, lang);
  document.documentElement.lang = lang;
  render();
  void loadSection();
}

/* ------------------------------------------------------------------ icons */

const ICON_PATHS = {
  home: '<path d="M2.5 7.2 8 2.8l5.5 4.4V13a.5.5 0 0 1-.5.5H10v-4H6v4H3a.5.5 0 0 1-.5-.5V7.2Z"/>',
  user: '<circle cx="8" cy="5" r="2.6"/><path d="M3 13.8c.6-2.8 2.6-4.2 5-4.2s4.4 1.4 5 4.2"/>',
  layers: '<path d="M8 2.2 14 5.3 8 8.4 2 5.3l6-3.1Z"/><path d="M2 8.4 8 11.5l6-3.1"/><path d="M2 11.2 8 14.3l6-3.1"/>',
  sliders: '<path d="M2.5 4.5h7M11.5 4.5h2M2.5 11.5h2M6.5 11.5h7"/><circle cx="10.5" cy="4.5" r="1.6"/><circle cx="4.5" cy="11.5" r="1.6"/>',
  gear: '<circle cx="8" cy="8" r="2.2"/><path d="M8 1.6v1.8M8 12.6v1.8M1.6 8h1.8M12.6 8h1.8M3.5 3.5l1.3 1.3M11.2 11.2l1.3 1.3M12.5 3.5l-1.3 1.3M4.8 11.2l-1.3 1.3"/>',
  trophy: '<path d="M5 2.6h6v3.6a3 3 0 0 1-6 0V2.6Z"/><path d="M5 3.8H2.8c0 2 .9 3 2.4 3M11 3.8h2.2c0 2-.9 3-2.4 3M8 9.2v2.6M5.4 13.4h5.2"/>',
  github: '<circle cx="4.5" cy="3.8" r="1.5"/><circle cx="4.5" cy="12.2" r="1.5"/><circle cx="11.5" cy="6.2" r="1.5"/><path d="M4.5 5.3v5.4M11.5 7.7c0 2.6-3 2.4-7 3.6"/>',
  sun: '<circle cx="8" cy="8" r="3"/><path d="M8 1.4v1.6M8 13v1.6M1.4 8h1.6M13 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1"/>',
  moon: '<path d="M13 9.6A5.6 5.6 0 0 1 6.4 3a5.6 5.6 0 1 0 6.6 6.6Z"/>',
  trash: '<path d="M3 4.6h10M6.2 4.6V3.2h3.6v1.4M4.4 4.6l.6 8.2h6l.6-8.2"/>',
  plus: '<path d="M8 3.4v9.2M3.4 8h9.2"/>',
};

function icon(name, size = 16) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[name] || ICON_PATHS.sliders}</svg>`;
}

/* ----------------------------------------------------------------- toasts */

function toast(message, kind = "") {
  const host = root?.querySelector("[data-toasts]");
  if (!host || !message) return;
  const el = document.createElement("div");
  el.className = `toast ${kind}`.trim();
  el.setAttribute("role", kind === "err" ? "alert" : "status");
  el.innerHTML = `<span class="toast-msg"></span><button class="toast-x" type="button" aria-label="${h(t("act.dismiss"))}">✕</button>`;
  el.querySelector(".toast-msg").textContent = message;
  el.querySelector(".toast-x").addEventListener("click", () => el.remove());
  host.appendChild(el);
  window.setTimeout(() => {
    el.classList.add("out");
    window.setTimeout(() => el.remove(), 260);
  }, kind === "err" || kind === "warn" ? 7000 : 4500);
  while (host.children.length > 4) host.firstElementChild.remove();
}

/* -------------------------------------------------------------------- api */

async function request(path, body) {
  const init = body === undefined
    ? { headers: { Accept: "application/json" } }
    : { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify(body) };
  const res = await fetch(`${API}/${path}`, init);
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.error) {
    const err = new Error(`${path} -> HTTP ${res.status}`);
    err.serverMessage = localized(json?.error);
    throw err;
  }
  if (json == null && body === undefined) throw new Error(`${path} -> not JSON`);
  return json ?? {};
}

const getJson = (path) => request(path);
const postJson = (path, body = {}) => request(path, body);

function failText(e, generic) {
  console.error(generic, e);
  return e?.serverMessage ? `${generic}: ${e.serverMessage}` : generic;
}

function applyStatus(status) {
  const server = toMs(status?.serverTime);
  clockSkew = server == null ? 0 : server - Date.now();
  brand = { version: String(status?.version || "").split("+")[0], online: true };
  paintBrand();
}

function brandMetaHtml() {
  const cls = brand.online == null ? "" : brand.online ? "is-on" : "is-off";
  const label = brand.online == null ? "" : t(brand.online ? "online" : "offline");
  return `<span class="dot ${cls}" role="img" aria-label="${h(label)}" title="${h(label)}"></span>
    <span>${h(brand.version ? `v${brand.version}` : t("brandSub"))}</span>`;
}

function paintBrand() {
  const meta = root?.querySelector(".brand-meta");
  if (meta) meta.innerHTML = brandMetaHtml();
}

async function refreshStatus() {
  try {
    applyStatus(await getJson("status"));
  } catch {
    brand.online = false;
    paintBrand();
  }
}

async function loadCatalog() {
  const list = await getJson("ranks");
  catalog = new Map((Array.isArray(list) ? list : []).map((r) => [Number(r.rank), r]));
}

/* ----------------------------------------------------------------- dialog */

function confirmDialog({ title, body, danger = false }) {
  return new Promise((resolve) => {
    const opener = document.activeElement;
    const host = document.createElement("div");
    host.innerHTML = `<div class="overlay" data-backdrop>
      <div class="overlay-panel confirm" role="alertdialog" aria-modal="true" aria-label="${h(title)}">
        <div class="overlay-head"><h2 class="card-title">${h(title)}</h2></div>
        <div class="overlay-body stack">
          <p>${h(body)}</p>
          <div class="confirm-actions">
            <button type="button" class="btn" data-no>${h(t("act.cancel"))}</button>
            <button type="button" class="btn ${danger ? "danger" : "primary"}" data-yes>${h(t("act.confirm"))}</button>
          </div>
        </div>
      </div>
    </div>`;
    const no = () => done(false);
    const onKey = (e) => {
      if (e.key === "Escape") no();
      if (e.key === "Tab") {
        const items = [...host.querySelectorAll("button")];
        const i = items.indexOf(document.activeElement);
        e.preventDefault();
        items[(i + 1) % items.length].focus();
      }
    };
    function done(result) {
      document.removeEventListener("keydown", onKey);
      host.remove();
      opener?.focus?.();
      resolve(result);
    }
    host.addEventListener("click", (e) => {
      if (e.target.closest("[data-yes]")) done(true);
      else if (e.target.closest("[data-no]") || e.target.matches("[data-backdrop]")) no();
    });
    document.addEventListener("keydown", onKey);
    root.appendChild(host);
    host.querySelector("[data-no]").focus();
  });
}

/* ------------------------------------------------------------------ shell */

function actionsHtml() {
  const spin = `<span class="spinner" data-busy ${busy ? "" : "hidden"} aria-hidden="true"></span>`;
  const themeBtn = `<button type="button" class="btn icon ghost" data-act="theme" aria-label="${h(t("theme.toggle"))}" title="${h(t("theme.toggle"))}">${icon(theme === "dark" ? "sun" : "moon")}</button>`;
  let mid = "";
  if (sectionId === "overview") {
    mid = `<label class="opt" title="${h(t("act.autoRefreshHint"))}">
        <input type="checkbox" class="switch" role="switch" data-act="auto" ${autoRefresh ? "checked" : ""} />
        <span>${h(t("act.autoRefresh"))}</span>
      </label>
      <button type="button" class="btn primary" data-act="refresh">${h(t("act.refresh"))}</button>`;
  } else if (sectionId === "player" || sectionId === "ranks") {
    mid = `<button type="button" class="btn primary" data-act="refresh">${h(t("act.refresh"))}</button>`;
  } else if (sectionId === "config") {
    mid = `<button type="button" class="btn" data-act="refresh">${h(t("act.reload"))}</button>`;
  }
  return `${spin}${mid}${themeBtn}`;
}

function navHtml() {
  return GROUP_ORDER.map((group) => `<div class="nav-group" role="group" aria-label="${h(t(`navGroup.${group}`))}">
    <div class="nav-group-title">${h(t(`navGroup.${group}`))}</div>
    ${SECTIONS.filter((s) => s.group === group).map((s) => `<button type="button" class="nav-btn" data-nav="${s.id}"
      title="${h(t(`nav.${s.id}`))}" ${s.id === sectionId ? 'aria-current="page"' : ""}>${icon(s.icon)}<span>${h(t(`nav.${s.id}`))}</span></button>`).join("")}
  </div>`).join("");
}

function render() {
  if (!root) return;
  root.innerHTML = `
    <div class="shell">
      <aside class="side">
        <div class="brand">
          <span class="brand-mark" aria-hidden="true">${icon("trophy", 18)}</span>
          <span class="brand-text">
            <span class="brand-name">League Progression</span>
            <span class="brand-meta">${brandMetaHtml()}</span>
          </span>
        </div>
        <nav aria-label="${h(t("brandSub"))}">${navHtml()}</nav>
        <div class="side-links" role="group" aria-label="${h(t("links.label"))}">
          ${SIDE_LINKS.map((l) => `<a class="side-link" href="${h(l.href)}" target="_blank" rel="noopener noreferrer"
            title="${h(t(`links.${l.id}Tip`))}">${icon(l.icon)}<span>${h(l.label)}</span></a>`).join("")}
        </div>
      </aside>
      <main class="main">
        <header class="top">
          <div class="top-text"><h1>${h(t(`nav.${sectionId}`))}</h1><p>${h(t(`sub.${sectionId}`))}</p></div>
          <div class="actions">${actionsHtml()}</div>
        </header>
        <div class="body" data-body></div>
      </main>
      <div class="toasts" data-toasts aria-live="polite" aria-atomic="false"></div>
    </div>`;

  root.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => navigate(btn.dataset.nav));
  });

  const actions = root.querySelector(".actions");
  actions.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "theme") setTheme(theme === "dark" ? "light" : "dark");
    else if (act === "refresh") {
      if (cfg?.dirty && !confirm(t("discard"))) return;
      void loadSection();
      void refreshStatus();
    }
  });
  actions.addEventListener("change", (e) => {
    if (e.target.dataset.act === "auto") autoRefresh = e.target.checked;
  });
}

function navigate(next, id) {
  if (next === sectionId && id === undefined) return;
  if (cfg?.dirty && !confirm(t("discard"))) return;
  cfg = null;
  sectionId = next;
  if (id !== undefined) playerId = id;
  render();
  void loadSection();
}

function setBusy(on) {
  busy = on;
  const spinner = root?.querySelector("[data-busy]");
  if (spinner) spinner.hidden = !on;
  root?.querySelectorAll('.actions [data-act="refresh"]').forEach((b) => { b.disabled = on; });
  root?.querySelector("[data-body]")?.setAttribute("aria-busy", on ? "true" : "false");
}

function skeletonHtml() {
  return `<div class="kpis">${'<div class="card kpi"><div class="skeleton" style="width:50%"></div><div class="skeleton" style="height:28px"></div></div>'.repeat(3)}</div>
    <div class="card"><div class="skeleton" style="height:220px"></div></div>`;
}

const LOADERS = {
  overview: loadOverview,
  player: loadPlayer,
  ranks: loadRanks,
  config: loadConfig,
  settings: loadSettings,
};

async function loadSection({ silent = false } = {}) {
  const body = root?.querySelector("[data-body]");
  if (!body) return;
  const token = ++loadToken;
  if (sectionId === "config") cfg = null;
  setBusy(true);
  if (!silent) body.innerHTML = skeletonHtml();
  try {
    // Each loader fetches, then returns a painter so stale responses can be dropped.
    const paint = await LOADERS[sectionId]();
    if (token !== loadToken) return;
    body.onclick = body.oninput = body.onchange = null;
    paint(body);
  } catch (e) {
    if (token !== loadToken) return;
    const msg = failText(e, t("toast.loadFailed"));
    body.innerHTML = `<div class="err-box">${h(msg)}</div>`;
    toast(msg, "err");
    void refreshStatus();
  } finally {
    if (token === loadToken) setBusy(false);
  }
}

/* --------------------------------------------------------------- overview */

function kpi(label, valueHtml, hint = "", small = false) {
  return `<div class="card kpi"><div class="kpi-label">${h(label)}</div>
    <div class="kpi-value ${small ? "sm" : ""}">${valueHtml}</div>
    ${hint ? `<div class="kpi-hint">${h(hint)}</div>` : ""}</div>`;
}

async function loadOverview() {
  const [status, players] = await Promise.all([
    getJson("status"),
    getJson("players"),
    loadCatalog().catch(() => {}),
  ]);
  return (body) => {
    applyStatus(status);
    const list = Array.isArray(players) ? players : [];
    const ends = list.map((p) => toMs(p.roundEnd)).filter((v) => v != null);
    const nextEnd = status.mode === "league" && ends.length ? Math.min(...ends) : null;

    body.innerHTML = `
      ${status.leagueUnlockerDetected ? `<div class="warn-box" role="alert">${h(t("ov.unlocker"))}</div>` : ""}
      <div class="kpis">
        ${kpi(t("ov.players"), fmtInt(status.playersCount ?? list.length))}
        ${kpi(t("ov.mode"), h(t(`mode.${status.mode}`)), `${t("ov.leaguesScreen")}: ${t(status.leaguesScreen ? "ov.on" : "ov.off")}`, true)}
        ${kpi(t("ov.roundEnd"), nextEnd == null ? "—" : countdownHtml(nextEnd), nextEnd == null ? t("ov.noRound") : fmtDate(nextEnd), true)}
      </div>
      ${list.length ? `<div class="table-scroll"><table class="data">
        <thead><tr>
          <th>${h(t("col.nickname"))}</th><th class="r">${h(t("col.level"))}</th><th>${h(t("col.rank"))}</th>
          <th>${h(t("col.maxRank"))}</th><th class="r">${h(t("col.place"))}</th><th class="r">${h(t("col.score"))}</th><th class="r">${h(t("col.endsIn"))}</th>
        </tr></thead>
        <tbody>${list.map((p) => `<tr data-player="${h(p.profileId)}">
          <td><button type="button" class="link-btn">${h(p.nickname || p.profileId)}</button></td>
          <td class="r num">${fmtInt(p.level)}</td>
          <td>${rankBadge(p.rank)}</td>
          <td>${rankBadge(p.maxRank)}</td>
          <td class="r num">${fmtInt(p.place)}</td>
          <td class="r num">${fmtInt(p.score)}</td>
          <td class="r">${countdownHtml(p.roundEnd)}</td>
        </tr>`).join("")}</tbody>
      </table></div>` : `<div class="empty">${h(t("ov.empty"))}</div>`}`;

    body.onclick = (e) => {
      const row = e.target.closest("[data-player]");
      if (row) navigate("player", row.dataset.player);
    };
  };
}

/* ----------------------------------------------------------------- player */

async function loadPlayer() {
  const [list] = await Promise.all([getJson("players"), loadCatalog().catch(() => {})]);
  const players = Array.isArray(list) ? list : [];
  if (!players.length) {
    return (body) => { body.innerHTML = `<div class="empty">${h(t("pl.none"))}</div>`; };
  }
  if (!players.some((p) => p.profileId === playerId)) playerId = players[0].profileId;
  const data = await getJson(`players/${encodeURIComponent(playerId)}`);
  // Accept both a flat player object and {player, leaderboard, ...}.
  const player = isObj(data.player) ? { ...data.player, ...data } : data;
  return (body) => paintPlayer(body, players, player);
}

function boardHtml(p) {
  const board = p.leaderboard;
  const rows = Array.isArray(board?.rating) ? board.rating : [];
  if (!rows.length) return `<div class="empty">${h(t("pl.noBoard"))}</div>`;
  const up = Number(board.promoteCount) || 0;
  const down = Number(board.demoteCount) || 0;
  const mine = rows.find((r) => r.nickname === p.nickname && (p.place == null || r.place === p.place))
    || rows.find((r) => r.nickname === p.nickname);
  return `<div class="legend-row">
      ${up ? `<span class="pill ok">${h(tp("pl.promoteZone", { n: up }))}</span>` : ""}
      ${down ? `<span class="pill err">${h(tp("pl.demoteZone", { n: down }))}</span>` : ""}
      <span class="pill">${h(t("col.endsIn"))}: ${countdownHtml(board.roundEndTime)}</span>
    </div>
    <div class="table-scroll board-scroll"><table class="data">
      <thead><tr><th class="r">${h(t("col.place"))}</th><th>${h(t("col.nickname"))}</th><th class="r">${h(t("col.score"))}</th></tr></thead>
      <tbody>${rows.map((r) => {
        const zone = r.place <= up ? "zone-up" : r.place > rows.length - down ? "zone-down" : "";
        const me = r === mine;
        return `<tr class="${zone} ${me ? "is-me" : ""}" ${me ? `aria-label="${h(t("pl.you"))}" data-me` : ""}>
          <td class="r num">${fmtInt(r.place)}</td><td>${h(r.nickname)}</td><td class="r num">${fmtInt(r.score)}</td></tr>`;
      }).join("")}</tbody>
    </table></div>`;
}

/** Normalise nextRequirements: array [{key,current,target}] or object {key:{current,target}}, optionally wrapped. */
function parseRequirements(raw) {
  if (!raw) return { rank: null, combine: null, items: [] };
  const wrapper = raw.requirements ?? raw.items;
  const source = wrapper ?? raw;
  const entries = Array.isArray(source)
    ? source.map((r) => [r.key, r])
    : Object.entries(source).filter(([, v]) => isObj(v) && "target" in v);
  const items = entries.map(([key, v]) => {
    const size = (x) => (Array.isArray(x) ? x.length : Number(x) || 0);
    return { key, current: size(v.current), target: size(v.target) };
  });
  return { rank: raw.rank ?? null, combine: raw.combine ?? null, items };
}

function requirementsHtml(p) {
  const req = parseRequirements(p.nextRequirements);
  if (!req.items.length) return `<div class="empty">${h(t("pl.noNext"))}</div>`;
  const next = req.rank ?? Math.min((Number(p.rank) || 0) + 1, RANK_COUNT);
  return `<p class="note tight">${h(tp("pl.nextFor", { rank: rankName(next) }))}${req.combine ? ` · ${h(t(req.combine === "all" ? "pl.combineAll" : "pl.combineAny"))}` : ""}</p>
    <div class="stack tight">${req.items.map((r) => {
      const pct = r.target > 0 ? Math.min(100, (r.current / r.target) * 100) : 100;
      return `<div class="req">
        <div class="req-head"><span>${h(t(`ch.${r.key}`))}</span><span class="num">${fmtInt(r.current)} / ${fmtInt(r.target)}</span></div>
        <div class="progress ${pct >= 100 ? "done" : ""}" role="progressbar" aria-label="${h(t(`ch.${r.key}`))}"
          aria-valuemin="0" aria-valuemax="${r.target}" aria-valuenow="${Math.min(r.current, r.target)}"><i style="width:${pct}%"></i></div>
      </div>`;
    }).join("")}</div>`;
}

function historyHtml(p) {
  const list = Array.isArray(p.history) ? [...p.history].sort((a, b) => (toMs(b.time) || 0) - (toMs(a.time) || 0)) : [];
  if (!list.length) return `<div class="empty">${h(t("pl.noHistory"))}</div>`;
  return `<div class="table-scroll"><table class="data">
    <thead><tr><th>${h(t("col.time"))}</th><th>${h(t("col.from"))}</th><th>${h(t("col.to"))}</th><th class="r">${h(t("col.place"))}</th><th class="r">${h(t("col.xp"))}</th></tr></thead>
    <tbody>${list.map((r) => `<tr><td>${h(fmtDate(r.time))}</td><td>${rankBadge(r.from)}</td><td>${rankBadge(r.to)}</td>
      <td class="r num">${r.place ? fmtInt(r.place) : "—"}</td><td class="r num">${fmtInt(r.xp)}</td></tr>`).join("")}</tbody>
  </table></div>`;
}

function card(title, inner) {
  return `<section class="card"><div class="card-head"><h2 class="card-title">${h(title)}</h2></div>${inner}</section>`;
}

function paintPlayer(body, players, p) {
  const counters = p.counters || {};
  const rewarded = [...(p.rewardedRanks || [])].sort((a, b) => a - b);
  const isLeague = p.leaderboard?.rating?.length > 0;
  const hasNext = parseRequirements(p.nextRequirements).items.length > 0;

  body.innerHTML = `<div class="stack">
    <div class="row">
      <button type="button" class="btn" data-act="back">${h(t("pl.back"))}</button>
      <select data-act="pick" aria-label="${h(t("pl.select"))}">${players.map((x) => `<option value="${h(x.profileId)}" ${x.profileId === playerId ? "selected" : ""}>${h(x.nickname || x.profileId)}</option>`).join("")}</select>
      ${p.side ? `<span class="pill">${h(t("pl.side"))}: ${h(p.side)}</span>` : ""}
    </div>
    <div class="kpis">
      ${kpi(t("col.rank"), rankBadge(p.rank), "", true)}
      ${kpi(t("col.maxRank"), rankBadge(p.maxRank), "", true)}
      ${kpi(t("col.level"), fmtInt(p.level))}
      ${kpi(t("col.place"), fmtInt(p.place), p.score == null ? "" : `${t("col.score")}: ${fmtInt(p.score)}`)}
    </div>
    ${card(t("pl.actions"), `<div class="row">
        <label for="lpo-rank">${h(t("pl.setRank"))}</label>
        <select id="lpo-rank">${Array.from({ length: RANK_COUNT + 1 }, (_, n) => `<option value="${n}" ${n === Number(p.rank) ? "selected" : ""}>${n ? `${ROMAN[n]} · ` : ""}${h(rankName(n))}</option>`).join("")}</select>
        <button type="button" class="btn primary" data-act="set-rank">${h(t("pl.apply"))}</button>
        <span class="grow"></span>
        <button type="button" class="btn" data-act="end-round" ${p.roundEnd ? "" : "disabled"}>${h(t("pl.endRound"))}</button>
        <button type="button" class="btn danger" data-act="reset">${h(t("pl.reset"))}</button>
      </div><p class="note">${h(t("pl.resetHint"))}</p>`)}
    ${card(t("pl.counters"), `<div class="counters">${COUNTER_KEYS.map((k) => `<div class="counter"><span>${h(t(`counter.${k}`))}</span><strong>${fmtInt(counters[k] ?? 0)}</strong></div>`).join("")}</div>`)}
    ${card(t("pl.rewarded"), rewarded.length ? `<div class="row">${rewarded.map(rankBadge).join("")}</div>` : `<p class="note tight">${h(t("pl.nothing"))}</p>`)}
    ${hasNext ? card(t("pl.next"), requirementsHtml(p)) : ""}
    ${card(t("pl.board"), boardHtml(p))}
    ${card(t("pl.history"), historyHtml(p))}
  </div>`;

  // Centre the player's row inside the board without scrolling the page.
  const me = body.querySelector("[data-me]");
  const box = body.querySelector(".board-scroll");
  if (me && box) box.scrollTop = me.offsetTop - box.clientHeight / 2;

  body.onchange = (e) => {
    if (e.target.dataset.act === "pick") {
      playerId = e.target.value;
      void loadSection();
    }
  };
  body.onclick = async (e) => {
    const btn = e.target.closest("button[data-act]");
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === "back") { navigate("overview"); return; }
    const name = p.nickname || playerId;
    const base = `players/${encodeURIComponent(playerId)}`;
    if (act === "set-rank") {
      const rank = Number(body.querySelector("#lpo-rank").value);
      if (await confirmDialog({ title: t("dlg.setTitle"), body: tp("dlg.setBody", { name, rank: rankName(rank) }) })) {
        await runAction(btn, `${base}/rank`, { rank }, t("toast.rankSet"));
      }
    } else if (act === "end-round") {
      if (await confirmDialog({ title: t("dlg.endTitle"), body: tp("dlg.endBody", { name }) })) {
        await runAction(btn, `${base}/round/end`, {}, t("toast.roundEnded"));
      }
    } else if (act === "reset") {
      if (await confirmDialog({ title: t("dlg.resetTitle"), body: tp("dlg.resetBody", { name }), danger: true })) {
        await runAction(btn, `${base}/reset`, {}, t("toast.reset"));
      }
    }
  };
}

async function runAction(btn, path, payload, okText) {
  btn.disabled = true;
  try {
    const res = await postJson(path, payload);
    if (res.warning) toast(localized(res.warning), "warn");
    else toast(okText, "ok");
    if (sectionId === "player") await loadSection({ silent: true });
  } catch (e) {
    toast(failText(e, t("toast.actionFailed")), "err");
    btn.disabled = false;
  }
}

/* ------------------------------------------------------------------ ranks */

async function loadRanks() {
  await loadCatalog();
  return (body) => {
    if (!catalog.size) {
      body.innerHTML = `<div class="empty">${h(t("ranks.empty"))}</div>`;
      return;
    }
    body.innerHTML = `<div class="cards">${Array.from({ length: RANK_COUNT }, (_, i) => {
      const n = i + 1;
      const r = catalog.get(n) || {};
      const rewards = Array.isArray(r.rewards) ? r.rewards : [];
      // Only same-origin images: the panel makes no external requests.
      const image = typeof r.image === "string" && /^\/(?!\/)/.test(r.image) ? r.image : "";
      return `<section class="card rank-card">
        <div class="rank-card-head">
          ${image ? `<img src="${h(image)}" alt="" loading="lazy" />` : ""}
          <div><h2 class="card-title">${h(rankName(n))}</h2><span class="rank-badge"><span class="rank-num">${ROMAN[n]}</span></span></div>
        </div>
        ${rewards.length ? `<ul class="reward-list">${rewards.map((w) => `<li title="${h(w.target || w.tpl || w.id || "")}">
          <span>${h(localized(w.name) || w.target || w.tpl || w.id)}</span><span class="key">${h(w.type)}</span></li>`).join("")}</ul>`
          : `<p class="note tight">${h(t("ranks.noRewards"))}</p>`}
      </section>`;
    }).join("")}</div>`;
    body.querySelectorAll("img").forEach((img) => img.addEventListener("error", () => img.remove()));
  };
}

/* --------------------------------------------------------------- settings */

async function loadSettings() {
  return (body) => {
    const radio = (name, value, current, label, glyph = "") => `<label class="opt">
      <input type="radio" name="${name}" value="${value}" ${current === value ? "checked" : ""} />${glyph}<span>${h(label)}</span></label>`;
    body.innerHTML = `<div class="stack">
      <section class="card narrow">
        <div class="card-head"><h2 class="card-title">${h(t("settings.language"))}</h2></div>
        <div class="opt-row" role="radiogroup" aria-label="${h(t("settings.language"))}">
          ${radio("lpo-lang", "en", lang, t("settings.en"))}${radio("lpo-lang", "ru", lang, t("settings.ru"))}
        </div>
        <p class="note">${h(t("settings.languageHint"))}</p>
      </section>
      <section class="card narrow">
        <div class="card-head"><h2 class="card-title">${h(t("theme.label"))}</h2></div>
        <div class="opt-row" role="radiogroup" aria-label="${h(t("theme.label"))}">
          ${radio("lpo-theme", "dark", theme, t("theme.dark"), icon("moon", 15))}${radio("lpo-theme", "light", theme, t("theme.light"), icon("sun", 15))}
        </div>
        <p class="note">${h(t("theme.hint"))}</p>
      </section>
    </div>`;
    body.onchange = (e) => {
      if (e.target.name === "lpo-lang") setLang(e.target.value);
      else if (e.target.name === "lpo-theme") setTheme(e.target.value);
    };
  };
}

/* ----------------------------------------------------------------- config */

const getAt = (obj, path) => path.split(".").reduce((cur, p) => cur?.[p], obj);

function setAt(obj, path, value) {
  const parts = path.split(".");
  const last = parts.pop();
  let cur = obj;
  parts.forEach((p, i) => {
    if (cur[p] == null || typeof cur[p] !== "object") cur[p] = /^\d+$/.test(parts[i + 1] ?? last) ? [] : {};
    cur = cur[p];
  });
  cur[last] = value;
}

/** Fill missing branches so the form always has something to edit (the JSON keeps unknown keys). */
function normalizeConfig(data) {
  const c = isObj(data) ? clone(data) : {};
  for (const key of ["league", "milestones", "rewards", "notifications", "compat"]) {
    if (!isObj(c[key])) c[key] = {};
  }
  const seven = (arr, make) => Array.from({ length: RANK_COUNT }, (_, i) => arr?.[i] ?? make());
  c.league.promote = seven(c.league.promote, () => 0);
  c.league.demote = seven(c.league.demote, () => 0);
  c.league.botXp = seven(c.league.botXp, () => [0, 0]);
  c.milestones.levelThresholds = seven(c.milestones.levelThresholds, () => 0);
  c.milestones.challenges = seven(c.milestones.challenges, () => ({}));
  return c;
}

const validNumber = (v, min = 0) => typeof v === "number" && Number.isFinite(v) && v >= min;

/** Dotted paths of values the server would reject. */
function invalidPaths(c) {
  const bad = new Set();
  const check = (path, min = 0) => { if (!validNumber(getAt(c, path), min)) bad.add(path); };
  if (!["league", "milestones", "instant"].includes(c.mode)) bad.add("mode");
  check("league.roundDays", Number.MIN_VALUE);
  check("league.cohortSize", 1);
  for (let i = 0; i < RANK_COUNT; i++) {
    check(`league.promote.${i}`);
    check(`league.demote.${i}`);
    check(`league.botXp.${i}.0`);
    check(`league.botXp.${i}.1`, Number(getAt(c, `league.botXp.${i}.0`)) || 0);
    check(`milestones.levelThresholds.${i}`);
    for (const key of Object.keys(c.milestones?.challenges?.[i] || {})) {
      if (key !== "quests") check(`milestones.challenges.${i}.${key}`);
    }
  }
  return bad;
}

function parseJson(text) {
  try {
    const value = JSON.parse(text);
    if (!isObj(value)) return { ok: false, message: "object expected" };
    return { ok: true, value };
  } catch (e) {
    return { ok: false, message: e.message };
  }
}

async function loadConfig() {
  const data = await getJson("config");
  return (body) => {
    const draft = normalizeConfig(data);
    const text = JSON.stringify(draft, null, 2);
    cfg = { draft, baseline: text, jsonText: text, tab: "form", dirty: false };
    paintConfig(body);
  };
}

function numInput(path, label, step = 1) {
  const v = getAt(cfg.draft, path);
  return `<input type="number" min="0" step="${step}" data-path="${path}" data-kind="num" value="${h(v ?? "")}" aria-label="${h(label)}" />`;
}

function field(label, key, control) {
  return `<div class="field"><div class="field-head"><span class="field-name">${h(label)}</span><span class="key">${h(key)}</span></div><div class="field-ctl">${control}</div></div>`;
}

const numField = (label, path, step) => field(label, path, numInput(path, label, step));

const switchField = (label, path) => field(label, path,
  `<input type="checkbox" class="switch" role="switch" data-path="${path}" data-kind="bool" aria-label="${h(label)}" ${getAt(cfg.draft, path) ? "checked" : ""} />`);

function selectField(label, path, options) {
  const v = getAt(cfg.draft, path);
  return field(label, path, `<select data-path="${path}" data-kind="str" aria-label="${h(label)}">
    ${options.map(([value, text]) => `<option value="${value}" ${v === value ? "selected" : ""}>${h(text)}</option>`).join("")}</select>`);
}

function fieldset(title, inner, inactive = false) {
  return `<fieldset class="fset"><legend>${h(title)}${inactive ? `<span class="pill">${h(t("cfg.inactive"))}</span>` : ""}</legend><div class="fset-body">${inner}</div></fieldset>`;
}

function challengeHtml(i) {
  const entry = cfg.draft.milestones.challenges[i] || {};
  const keys = Object.keys(entry);
  const free = CHALLENGE_KEYS.filter((k) => !keys.includes(k));
  const rows = keys.map((key) => {
    const path = `milestones.challenges.${i}.${key}`;
    const label = `${rankName(i + 1)}: ${t(`ch.${key}`)}`;
    const control = key === "quests"
      ? `<input type="text" class="mono" data-path="${path}" data-kind="list" value="${h((entry[key] || []).join(", "))}" placeholder="${h(t("cfg.questsPh"))}" aria-label="${h(label)}" />`
      : numInput(path, label);
    return `<div class="ch-row"><span>${h(t(`ch.${key}`))}</span>${control}
      <button type="button" class="btn icon ghost" data-ch-remove="${h(key)}" data-rank="${i}" title="${h(t("act.remove"))}" aria-label="${h(`${t("act.remove")}: ${label}`)}">${icon("trash", 14)}</button></div>`;
  }).join("");
  return `<div class="card stack tight">
    <div>${rankBadge(i + 1)}</div>
    ${rows || `<span class="row-empty">${h(t("cfg.noChallenges"))}</span>`}
    ${free.length ? `<div class="row-add">
      <select data-ch-key="${i}" aria-label="${h(t("cfg.challenges"))}">${free.map((k) => `<option value="${k}">${h(t(`ch.${k}`))}</option>`).join("")}</select>
      <button type="button" class="btn" data-ch-add="${i}">${icon("plus", 14)}${h(t("act.add"))}</button></div>` : ""}
  </div>`;
}

function formHtml() {
  const mode = cfg.draft.mode;
  const ranks = Array.from({ length: RANK_COUNT }, (_, i) => i);
  return `<div class="form">
    ${fieldset(t("cfg.general"),
      selectField(t("cfg.mode"), "mode", ["league", "milestones", "instant"].map((m) => [m, t(`mode.${m}`)]))
      + switchField(t("cfg.leaguesScreen"), "enableLeaguesScreen"))}
    ${fieldset(t("cfg.league"),
      numField(t("cfg.roundDays"), "league.roundDays", "any")
      + numField(t("cfg.cohortSize"), "league.cohortSize")
      + switchField(t("cfg.countScavRaids"), "league.countScavRaids")
      + switchField(t("cfg.freezeInactive"), "league.freezeInactive")
      + `<div class="table-scroll cfg-table"><table class="data">
        <thead><tr><th>${h(t("cfg.perRank"))}</th><th>${h(t("cfg.promote"))}</th><th>${h(t("cfg.demote"))}</th><th>${h(t("cfg.botMin"))}</th><th>${h(t("cfg.botMax"))}</th></tr></thead>
        <tbody>${ranks.map((i) => `<tr><td>${rankBadge(i + 1)}</td>
          <td>${numInput(`league.promote.${i}`, `${t("cfg.promote")} ${ROMAN[i + 1]}`)}</td>
          <td>${numInput(`league.demote.${i}`, `${t("cfg.demote")} ${ROMAN[i + 1]}`)}</td>
          <td>${numInput(`league.botXp.${i}.0`, `${t("cfg.botMin")} ${ROMAN[i + 1]}`)}</td>
          <td>${numInput(`league.botXp.${i}.1`, `${t("cfg.botMax")} ${ROMAN[i + 1]}`)}</td></tr>`).join("")}</tbody>
      </table></div>`, mode !== "league")}
    ${fieldset(t("cfg.milestones"),
      selectField(t("cfg.combine"), "milestones.combine", [["any", t("cfg.any")], ["all", t("cfg.all")]])
      + switchField(t("cfg.useLevel"), "milestones.useLevel")
      + switchField(t("cfg.useChallenges"), "milestones.useChallenges")
      + `<div class="field-name">${h(t("cfg.thresholds"))}</div>
        <div class="thresholds">${ranks.map((i) => `<label><span>${ROMAN[i + 1]} · ${h(rankName(i + 1))}</span>${numInput(`milestones.levelThresholds.${i}`, `${t("cfg.thresholds")} ${ROMAN[i + 1]}`)}</label>`).join("")}</div>
        <div class="field-name">${h(t("cfg.challenges"))}</div>
        <div class="cards">${ranks.map(challengeHtml).join("")}</div>`, mode !== "milestones")}
    ${fieldset(t("cfg.rewards"),
      switchField(t("cfg.includeArenaOnly"), "rewards.includeArenaOnly")
      + switchField(t("cfg.unlockCustomizations"), "rewards.unlockCustomizations")
      + switchField(t("cfg.sendItemsByMail"), "rewards.sendItemsByMail"))}
    ${fieldset(t("cfg.notifications"), switchField(t("cfg.mail"), "notifications.mail"))}
    ${fieldset(t("cfg.compat"), selectField(t("cfg.leagueUnlocker"), "compat.leagueUnlocker",
      [["skipDelivered", t("cfg.skipDelivered")], ["ignore", t("cfg.ignore")]]))}
  </div>`;
}

function paintConfig(body) {
  body.innerHTML = `<div class="stack tight">
    <div class="row"><div class="tabs" role="tablist" aria-label="${h(t("nav.config"))}">
      <button type="button" class="tab" role="tab" data-tab="form">${h(t("cfg.tabForm"))}</button>
      <button type="button" class="tab" role="tab" data-tab="json">${h(t("cfg.tabJson"))}</button>
    </div></div>
    <div data-cfg-body></div>
    <p class="note">${h(t("cfg.saveNote"))}</p>
    <div class="savebar-slot" data-savebar></div>
  </div>`;
  paintConfigBody(body);

  body.oninput = (e) => {
    const el = e.target;
    if (el.dataset.json !== undefined) {
      cfg.jsonText = el.value;
    } else if (el.dataset.path) {
      const kind = el.dataset.kind;
      let value = el.value;
      if (kind === "bool") value = el.checked;
      else if (kind === "num") value = el.value.trim() === "" ? null : Number(el.value);
      else if (kind === "list") value = el.value.split(",").map((s) => s.trim()).filter(Boolean);
      setAt(cfg.draft, el.dataset.path, value);
    } else return;
    syncDirty(body);
  };
  body.onchange = (e) => {
    body.oninput(e);
    // Mode changes which groups are marked as unused.
    if (e.target.dataset.path === "mode") {
      paintConfigBody(body);
      body.querySelector('[data-path="mode"]')?.focus();
    }
  };
  body.onclick = (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.tab) switchTab(body, btn.dataset.tab);
    else if (btn.dataset.chAdd !== undefined) {
      const i = Number(btn.dataset.chAdd);
      const key = body.querySelector(`[data-ch-key="${i}"]`).value;
      cfg.draft.milestones.challenges[i][key] = key === "quests" ? [] : 1;
      paintConfigBody(body);
    } else if (btn.dataset.chRemove !== undefined) {
      delete cfg.draft.milestones.challenges[Number(btn.dataset.rank)][btn.dataset.chRemove];
      paintConfigBody(body);
    } else if (btn.dataset.act === "discard") {
      cfg.draft = JSON.parse(cfg.baseline);
      cfg.jsonText = cfg.baseline;
      paintConfigBody(body);
    } else if (btn.dataset.act === "save") {
      void saveConfig(btn);
    }
  };
}

function switchTab(body, next) {
  if (next === cfg.tab) return;
  if (next === "json") {
    cfg.jsonText = JSON.stringify(cfg.draft, null, 2);
  } else {
    const check = parseJson(cfg.jsonText);
    if (!check.ok) {
      toast(`${t("toast.invalidJson")}: ${check.message}`, "err");
      return;
    }
    cfg.draft = normalizeConfig(check.value);
  }
  cfg.tab = next;
  paintConfigBody(body);
}

function paintConfigBody(body) {
  body.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === cfg.tab)));
  body.querySelector("[data-cfg-body]").innerHTML = cfg.tab === "form"
    ? formHtml()
    : `<div class="code-wrap"><textarea class="code" data-json spellcheck="false" aria-label="JSON">${h(cfg.jsonText)}</textarea></div><div data-json-status></div>`;
  syncDirty(body);
}

function syncDirty(body) {
  let problem = "";
  let bad = new Set();
  if (cfg.tab === "json") {
    const check = parseJson(cfg.jsonText);
    cfg.dirty = !check.ok || JSON.stringify(normalizeConfig(check.value), null, 2) !== cfg.baseline;
    if (!check.ok) problem = `${t("toast.invalidJson")}: ${check.message}`;
    const status = body.querySelector("[data-json-status]");
    if (status) status.innerHTML = problem ? `<div class="json-err">${h(problem)}</div>` : "";
  } else {
    cfg.dirty = JSON.stringify(cfg.draft, null, 2) !== cfg.baseline;
    bad = invalidPaths(cfg.draft);
    if (bad.size) problem = `${t("cfg.invalid")}: ${[...bad].slice(0, 3).join(", ")}`;
    body.querySelectorAll("[data-path]").forEach((el) => {
      if (bad.has(el.dataset.path)) el.setAttribute("aria-invalid", "true");
      else el.removeAttribute("aria-invalid");
    });
  }
  body.querySelector("[data-savebar]").innerHTML = cfg.dirty
    ? `<div class="savebar" role="region" aria-label="${h(t("cfg.unsaved"))}">
        <div class="savebar-text"><span class="dot ${problem ? "is-off" : "is-on"}" aria-hidden="true"></span><span>${h(problem || t("cfg.unsaved"))}</span></div>
        <div class="savebar-actions">
          <button type="button" class="btn" data-act="discard">${h(t("act.discard"))}</button>
          <button type="button" class="btn primary" data-act="save" ${problem ? "disabled" : ""}>${h(t("act.save"))}</button>
        </div>
      </div>`
    : "";
}

async function saveConfig(btn) {
  const check = cfg.tab === "json" ? parseJson(cfg.jsonText) : { ok: true, value: cfg.draft };
  if (!check.ok) return;
  btn.disabled = true;
  try {
    const res = await postJson("config", check.value);
    if (res.ok === false) throw Object.assign(new Error("save rejected"), { serverMessage: localized(res.warning) });
    if (res.warning) toast(localized(res.warning), "warn");
    else toast(t("toast.saved"), "ok");
    cfg = null;
    await loadSection({ silent: true });
    void refreshStatus();
  } catch (e) {
    toast(failText(e, t("toast.saveFailed")), "err");
    btn.disabled = false;
  }
}

/* ------------------------------------------------------------------- boot */

function tick() {
  root?.querySelectorAll("[data-countdown]").forEach((el) => {
    el.textContent = countdownText(Number(el.dataset.countdown));
  });
}

function mount(rootId) {
  root = document.getElementById(rootId);
  if (!root) return;
  document.documentElement.lang = lang;
  document.documentElement.setAttribute("data-theme", theme);
  window.addEventListener("beforeunload", (e) => {
    if (!cfg?.dirty) return;
    e.preventDefault();
    e.returnValue = "";
  });
  render();
  void refreshStatus();
  void loadSection();
  tickTimer = window.setInterval(tick, 1000);
  autoTimer = window.setInterval(() => {
    if (autoRefresh && sectionId === "overview" && !busy && !document.hidden) void loadSection({ silent: true });
  }, AUTO_REFRESH_MS);
}

mount("lpo-root");
