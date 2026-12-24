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
    nav: { overview: "Overview", player: "Players", ranks: "Ranks", config: "League settings", settings: "Settings" },
    navGroup: { league: "League", system: "System" },
    sub: {
      overview: "Players, their ranks and the current league round.",
      player: "All players. Open one for counters, cohort leaderboard, history and actions.",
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
    settings: { language: "Language", en: "English", ru: "Русский", zh: "中文", languageHint: "Only the panel. In-game texts follow the game language." },
    loading: "Loading...",
    rank: { r0: "No rank", r1: "Rookie", r2: "Survivor", r3: "Hardened", r4: "Relentless", r5: "Reborn", r6: "Initiate", r7: "Conductor" },
    mode: { league: "Classic league", milestones: "Level and challenges", instant: "Instant unlock" },
    modeDesc: { league: "Weekly rounds in a cohort of 50: top places move up, the last ones move down, as in live Tarkov.",
      milestones: "Ranks for PMC level, raid streaks, PMC and boss kills, quests.",
      instant: "All ranks and rewards unlocked at once." },
    soon: { pill: "Coming soon", milestones: "Ranks for level and challenges will be available in a future update. The settings are kept in the config." },
    ov: {
      players: "Players", mode: "Mode", roundEnd: "Current round ends", roundEndHint: "Nearest round end among players",
      noRound: "No active round", leaguesScreen: "Leagues screen", on: "on", off: "off",
      unlocker: "LeagueUnlocker detected. Its mod conflicts with progression: remove it, or check the compatibility setting in Config.",
      empty: "No profiles yet. Create a profile and play a raid.",
      totalRaids: "Total raids", survivalRate: "Survival rate", pmcKills: "PMC kills", bossKills: "Boss kills", kills: "All kills",
      totalXp: "Total XP", bestStreak: "Best survival streak", survivedOf: "{n} survived",
      distribution: "Rank distribution", current: "current rank", highest: "max rank", leaders: "Leaders",
      topScore: "XP this round", topPmc: "PMC kills", topBoss: "Boss kills", topSurvival: "Survival rate", minRaids: "min. {n} raids",
      noData: "No data yet.", players_list: "Players",
    },
    col: {
      nickname: "Nickname", level: "Level", rank: "Rank", maxRank: "Max rank", place: "Place", score: "Score",
      endsIn: "Round ends in", side: "Side", raids: "Raids", survival: "Survival", pmc: "PMC", boss: "Boss", streak: "Streak", pmcBoss: "PMC / boss", placeScore: "Place / score", time: "Time", from: "From", to: "To", xp: "XP",
    },
    pl: {
      none: "No players yet.", back: "Back to list", search: "Search by nickname", clear: "Clear search", nothingFound: "Nothing found.",
      sort: "Sort", sortName: "Name", sortRank: "Rank", sortLevel: "Level", sortXp: "XP", sortKills: "Kills", found: "{n} of {total}", side: "Side", counters: "Counters",
      rewarded: "Rewarded ranks", nothing: "Nothing delivered yet.", board: "Cohort leaderboard",
      noBoard: "No active cohort for this player.", promoteZone: "Promotion: top {n}", demoteZone: "Demotion: bottom {n}",
      you: "selected player", history: "History", noHistory: "No finished rounds yet.",
      next: "Next rank requirements", nextFor: "Requirements for {rank}", noNext: "No further requirements.",
      combineAny: "Level OR all challenges", combineAll: "Level AND all challenges",
      actions: "Actions", setRank: "Set rank", apply: "Apply", endRound: "End round now", endRoundAll: "End round for everyone", reset: "Reset progress",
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
      endAllBody: "Finish the shared round now? This affects all players: each of them gets promoted or demoted.",
      resetTitle: "Reset progress", resetBody: "Delete all league progress of {name}? This cannot be undone.",
    },
    ranks: { noRewards: "No rewards.", empty: "The rank catalog is empty." },
    cfg: {
      tabForm: "Form", tabJson: "JSON", general: "General", mode: "Progression mode", leaguesScreen: "Enable in-game Leagues screen",
      league: "League", inactive: "not used in the current mode", roundDays: "Round length, days", cohortSize: "Cohort size",
      sharedCohort: "One cohort for all players", sharedCohortHelp: "All real players of the server compete in the same league; bots only fill the free slots.",
      countScavRaids: "Count XP from scav raids", freezeInactive: "Keep rank after a round without raids",
      perRank: "Per rank", promote: "Promote (top N)", demote: "Demote (bottom N)", botMin: "Bot XP min", botMax: "Bot XP max",
      milestones: "Milestones", combine: "Combine level and challenges", any: "any: level OR challenges", all: "all: level AND challenges",
      useLevel: "Use level thresholds", useChallenges: "Use challenges", thresholds: "Level thresholds",
      challenges: "Challenges", noChallenges: "No conditions, the rank will not be granted by challenges.",
      addCondition: "Add condition", questsPh: "Quest id, then Enter", questsAria: "Quest ids", removeQuest: "Remove quest",
      badQuest: "A quest id is 24 hex characters", levelPill: "Level {n}+",
      conditions: { one: "{n} condition", other: "{n} conditions" },
      unit: { raids: "raids", survivedRaids: "raids", survivalStreak: "in a row", pmcKills: "kills", bossKills: "kills", kills: "kills" },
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
    nav: { overview: "Обзор", player: "Игроки", ranks: "Ранги", config: "Настройки лиги", settings: "Настройки" },
    navGroup: { league: "Лига", system: "Система" },
    sub: {
      overview: "Игроки, их ранги и текущий раунд лиги.",
      player: "Все игроки. Откройте игрока: счётчики, таблица когорты, история и действия.",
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
    settings: { language: "Язык", en: "English", ru: "Русский", zh: "中文", languageHint: "Только панель. Тексты в игре следуют языку игры." },
    loading: "Загрузка...",
    rank: { r0: "Без ранга", r1: "Новобранец", r2: "Выживший", r3: "Матёрый", r4: "Беспощадный", r5: "Переродившийся", r6: "Посвящённый", r7: "Дирижёр" },
    mode: { league: "Классическая лига", milestones: "Уровень и испытания", instant: "Всё сразу" },
    modeDesc: { league: "Недельные раунды в когорте на 50 мест: лучшие повышаются, последние понижаются, как в живом Tarkov.",
      milestones: "Ранги за уровень ЧВК, серии выживаний, убийства ЧВК и боссов, квесты.",
      instant: "Все ранги и награды открываются сразу." },
    soon: { pill: "Скоро", milestones: "Ранги за уровень и испытания появятся в одном из следующих обновлений. Настройки сохраняются в конфиге." },
    ov: {
      players: "Игроки", mode: "Режим", roundEnd: "Конец текущего раунда", roundEndHint: "Ближайший конец раунда среди игроков",
      noRound: "Нет активного раунда", leaguesScreen: "Экран лиг", on: "вкл", off: "выкл",
      unlocker: "Обнаружен LeagueUnlocker. Он конфликтует с прогрессией: удалите мод или проверьте настройку совместимости в конфиге.",
      empty: "Профилей пока нет. Создайте профиль и сыграйте рейд.",
      totalRaids: "Всего рейдов", survivalRate: "Выживаемость", pmcKills: "Убито ЧВК", bossKills: "Убито боссов", kills: "Всего убийств",
      totalXp: "Всего опыта", bestStreak: "Лучшая серия выживаний", survivedOf: "выжил в {n}",
      distribution: "Распределение по рангам", current: "текущий ранг", highest: "макс. ранг", leaders: "Лидеры",
      topScore: "Опыт за раунд", topPmc: "Убито ЧВК", topBoss: "Убито боссов", topSurvival: "Выживаемость", minRaids: "мин. рейдов: {n}",
      noData: "Пока нет данных.", players_list: "Игроки",
    },
    col: {
      nickname: "Ник", level: "Уровень", rank: "Ранг", maxRank: "Макс. ранг", place: "Место", score: "Очки",
      endsIn: "До конца раунда", side: "Сторона", raids: "Рейды", survival: "Выжил %", pmc: "ЧВК", boss: "Боссы", streak: "Серия", pmcBoss: "ЧВК / боссы", placeScore: "Место / очки", time: "Время", from: "Было", to: "Стало", xp: "Опыт",
    },
    pl: {
      none: "Игроков пока нет.", back: "Назад к списку", search: "Поиск по нику", clear: "Очистить поиск", nothingFound: "Ничего не найдено.",
      sort: "Сортировка", sortName: "Ник", sortRank: "Ранг", sortLevel: "Уровень", sortXp: "Опыт", sortKills: "Убийства", found: "{n} из {total}", side: "Сторона", counters: "Счётчики",
      rewarded: "Награждённые ранги", nothing: "Пока ничего не выдано.", board: "Таблица когорты",
      noBoard: "У этого игрока нет активной когорты.", promoteZone: "Повышение: первые {n}", demoteZone: "Понижение: последние {n}",
      you: "выбранный игрок", history: "История", noHistory: "Завершённых раундов пока нет.",
      next: "Требования следующего ранга", nextFor: "Требования для ранга {rank}", noNext: "Дальнейших требований нет.",
      combineAny: "Уровень ИЛИ все испытания", combineAll: "Уровень И все испытания",
      actions: "Действия", setRank: "Назначить ранг", apply: "Применить", endRound: "Завершить раунд", endRoundAll: "Завершить раунд для всех", reset: "Сбросить прогресс",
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
      setTitle: "Назначить ранг", setBody: "Назначить игроку {name} ранг {rank}? Награды за впервые достигнутые ранги будут выданы.",
      endTitle: "Завершить раунд", endBody: "Завершить текущий раунд игрока {name} и применить повышение или понижение?",
      endAllBody: "Завершить общий раунд? Это затронет всех игроков: каждый получит повышение или понижение.",
      resetTitle: "Сбросить прогресс", resetBody: "Удалить весь прогресс лиги игрока {name}? Отменить это нельзя.",
    },
    ranks: { noRewards: "Наград нет.", empty: "Каталог рангов пуст." },
    cfg: {
      tabForm: "Форма", tabJson: "JSON", general: "Общее", mode: "Режим прогрессии", leaguesScreen: "Включить экран лиг в игре",
      league: "Лига", inactive: "не используется в текущем режиме", roundDays: "Длина раунда, дней", cohortSize: "Размер когорты",
      sharedCohort: "Общая когорта игроков", sharedCohortHelp: "Все реальные игроки сервера соревнуются в одной лиге, боты занимают только свободные места.",
      countScavRaids: "Считать опыт за рейды Диким", freezeInactive: "Сохранять ранг после раунда без рейдов",
      perRank: "По рангам", promote: "Повышение (первые N)", demote: "Понижение (последние N)", botMin: "Опыт ботов, мин", botMax: "Опыт ботов, макс",
      milestones: "Вехи", combine: "Сочетание уровня и испытаний", any: "any: уровень ИЛИ испытания", all: "all: уровень И испытания",
      useLevel: "Учитывать пороги уровня", useChallenges: "Учитывать испытания", thresholds: "Пороги уровня",
      challenges: "Испытания", noChallenges: "Нет условий, ранг не будет выдан по испытаниям.",
      addCondition: "Добавить условие", questsPh: "ID квеста и Enter", questsAria: "ID квестов", removeQuest: "Убрать квест",
      badQuest: "ID квеста: 24 шестнадцатеричных символа", levelPill: "Уровень {n}+",
      conditions: { one: "{n} условие", few: "{n} условия", many: "{n} условий", other: "{n} условия" },
      unit: { raids: "рейд.", survivedRaids: "рейд.", survivalStreak: "подряд", pmcKills: "уб.", bossKills: "уб.", kills: "уб." },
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
  zh: {
    nav: { overview: "概览", player: "玩家", ranks: "段位", config: "段位设置", settings: "设置" },
    navGroup: { league: "段位联赛", system: "系统" },
    sub: {
      overview: "玩家、玩家段位以及当前的联赛轮次。",
      player: "全部玩家。打开某个玩家可查看统计、分组排行榜、历史记录和操作。",
      ranks: "七个段位及其奖励。",
      config: "进度模式、联赛规则、里程碑和奖励。",
      settings: "面板语言和主题。保存在此浏览器中。",
    },
    brandSub: "服务器面板",
    online: "服务器在线",
    offline: "服务器离线",
    links: { label: "链接", githubTip: "GitHub 上的项目页面" },
    act: {
      refresh: "刷新", reload: "重新加载", autoRefresh: "自动刷新", autoRefreshHint: "每 30 秒刷新一次",
      save: "保存", discard: "放弃", cancel: "取消", confirm: "确认", dismiss: "关闭", add: "添加", remove: "删除",
    },
    theme: { label: "主题", toggle: "切换主题", dark: "深色", light: "浅色", hint: "立即生效。" },
    settings: { language: "语言", en: "English", ru: "Русский", zh: "中文", languageHint: "仅影响面板。游戏内文本跟随游戏语言。" },
    loading: "加载中...",
    rank: { r0: "无段位", r1: "新兵", r2: "幸存者", r3: "硬汉", r4: "无情者", r5: "重生者", r6: "启蒙者", r7: "引领者" },
    mode: { league: "经典联赛", milestones: "等级与挑战", instant: "立即解锁" },
    modeDesc: { league: "每周一轮，50 人分组：名列前茅者升段，垫底者降段，与正式版 Tarkov 一致。",
      milestones: "根据 PMC 等级、连续撤离、击杀 PMC 和首领、任务来授予段位。",
      instant: "一次性解锁全部段位和奖励。" },
    soon: { pill: "即将推出", milestones: "基于等级与挑战的段位将在后续更新中提供。相关设置会保留在配置中。" },
    ov: {
      players: "玩家", mode: "模式", roundEnd: "当前轮次结束时间", roundEndHint: "玩家中最早结束的轮次",
      noRound: "没有进行中的轮次", leaguesScreen: "段位界面", on: "开", off: "关",
      unlocker: "检测到 LeagueUnlocker。该模组与段位进度冲突：请将其删除，或在配置中检查兼容性设置。",
      empty: "还没有档案。请创建档案并进行一场战斗。",
      totalRaids: "战斗总数", survivalRate: "撤离率", pmcKills: "击杀 PMC", bossKills: "击杀首领", kills: "总击杀",
      totalXp: "总经验", bestStreak: "最长连续撤离", survivedOf: "撤离 {n} 次",
      distribution: "段位分布", current: "当前段位", highest: "最高段位", leaders: "领先者",
      topScore: "本轮经验", topPmc: "击杀 PMC", topBoss: "击杀首领", topSurvival: "撤离率", minRaids: "至少 {n} 场战斗",
      noData: "暂无数据。", players_list: "玩家",
    },
    col: {
      nickname: "昵称", level: "等级", rank: "段位", maxRank: "最高段位", place: "名次", score: "积分",
      endsIn: "轮次剩余时间", side: "阵营", raids: "战斗", survival: "撤离率", pmc: "PMC", boss: "首领", streak: "连续", pmcBoss: "PMC / 首领", placeScore: "名次 / 积分", time: "时间", from: "原段位", to: "新段位", xp: "经验",
    },
    pl: {
      none: "还没有玩家。", back: "返回列表", search: "按昵称搜索", clear: "清除搜索", nothingFound: "未找到任何结果。",
      sort: "排序", sortName: "昵称", sortRank: "段位", sortLevel: "等级", sortXp: "经验", sortKills: "击杀", found: "{n} / {total}", side: "阵营", counters: "统计",
      rewarded: "已发放奖励的段位", nothing: "尚未发放任何奖励。", board: "分组排行榜",
      noBoard: "该玩家没有进行中的分组。", promoteZone: "升段：前 {n} 名", demoteZone: "降段：后 {n} 名",
      you: "所选玩家", history: "历史记录", noHistory: "还没有已结束的轮次。",
      next: "下一段位要求", nextFor: "{rank}段位的要求", noNext: "没有更多要求。",
      combineAny: "等级 或 全部挑战", combineAll: "等级 且 全部挑战",
      actions: "操作", setRank: "设置段位", apply: "应用", endRound: "立即结束轮次", endRoundAll: "为所有人结束轮次", reset: "重置进度",
      resetHint: "重置会删除进度记录。已发放的奖励仍保留在档案中。",
    },
    counter: {
      raids: "战斗", survivedRaids: "成功撤离", currentStreak: "当前连续撤离", bestStreak: "最长连续撤离",
      pmcKills: "击杀 PMC", bossKills: "击杀首领", kills: "总击杀", scavRaids: "Scav 战斗", totalXp: "总经验",
    },
    ch: {
      level: "等级", raids: "战斗", survivedRaids: "成功撤离", survivalStreak: "连续撤离",
      pmcKills: "击杀 PMC", bossKills: "击杀首领", kills: "总击杀", quests: "任务",
    },
    dlg: {
      setTitle: "设置段位", setBody: "将 {name} 的段位设置为{rank}？首次达到的段位将发放奖励。",
      endTitle: "结束轮次", endBody: "立即结束 {name} 的当前轮次并执行升段或降段？",
      endAllBody: "立即结束共享轮次？这会影响所有玩家：每个人都将升段或降段。",
      resetTitle: "重置进度", resetBody: "删除 {name} 的全部段位进度？此操作无法撤销。",
    },
    ranks: { noRewards: "没有奖励。", empty: "段位目录为空。" },
    cfg: {
      tabForm: "表单", tabJson: "JSON", general: "常规", mode: "进度模式", leaguesScreen: "启用游戏内段位界面",
      league: "联赛", inactive: "当前模式下不使用", roundDays: "轮次时长（天）", cohortSize: "分组人数",
      sharedCohort: "所有玩家共用一个分组", sharedCohortHelp: "服务器上的所有真实玩家在同一联赛中竞争，机器人仅填补空位。",
      countScavRaids: "计入 Scav 战斗的经验", freezeInactive: "整轮未参战时保留段位",
      perRank: "按段位", promote: "升段（前 N 名）", demote: "降段（后 N 名）", botMin: "机器人经验下限", botMax: "机器人经验上限",
      milestones: "里程碑", combine: "等级与挑战的组合方式", any: "any：等级 或 挑战", all: "all：等级 且 挑战",
      useLevel: "使用等级门槛", useChallenges: "使用挑战", thresholds: "等级门槛",
      challenges: "挑战", noChallenges: "没有条件，该段位不会通过挑战授予。",
      addCondition: "添加条件", questsPh: "输入任务 ID 后按 Enter", questsAria: "任务 ID", removeQuest: "移除任务",
      badQuest: "任务 ID 为 24 位十六进制字符", levelPill: "等级 {n}+",
      conditions: { one: "{n} 个条件", other: "{n} 个条件" },
      unit: { raids: "场", survivedRaids: "场", survivalStreak: "次连续", pmcKills: "次击杀", bossKills: "次击杀", kills: "次击杀" },
      rewards: "奖励", includeArenaOnly: "包含仅限 Arena 的奖励", unlockCustomizations: "解锁外观",
      sendItemsByMail: "通过邮件发送物品", notifications: "通知", mail: "段位变动邮件",
      compat: "兼容性", leagueUnlocker: "LeagueUnlocker", skipDelivered: "skipDelivered：不重复发送已发放的物品", ignore: "ignore：忽略",
      unsaved: "有未保存的更改", invalid: "请修正高亮显示的值", saveNote: "保存后更改会立即在运行中的服务器上生效。",
    },
    discard: "放弃未保存的更改？",
    toast: {
      saved: "配置已保存。", saveFailed: "保存失败", loadFailed: "无法加载数据", actionFailed: "操作失败",
      invalidJson: "JSON 无效", rankSet: "段位已更新。", roundEnded: "轮次已结束。", reset: "进度已重置。",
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

/** Server strings may be plain or {en, ru, zh}; zh may be missing (item names). */
function localized(v) {
  if (v == null) return "";
  if (typeof v === "object") return String(v[lang] || v.en || "");
  return String(v);
}

const LANGS = ["en", "ru", "zh"];
const normLang = (v) => (LANGS.includes(v) ? v : "en");
const locale = () => ({ en: "en-US", ru: "ru-RU", zh: "zh-CN" })[lang];
const isObj = (v) => v != null && typeof v === "object" && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v));

function fmtInt(v) {
  if (v == null || v === "") return "-";
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString(locale()) : "-";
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
  return ms == null ? "-" : new Date(ms).toLocaleString(locale(), { dateStyle: "short", timeStyle: "short" });
}

function countdownText(ms) {
  if (ms == null) return "-";
  let s = Math.max(0, Math.floor((ms - (Date.now() + clockSkew)) / 1000));
  const d = Math.floor(s / 86400);
  s %= 86400;
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const u = { en: ["d", "h", "m", "s"], ru: ["д", "ч", "м", "с"], zh: ["天", "时", "分", "秒"] }[lang];
  if (d > 0) return `${d}${u[0]} ${hh}${u[1]} ${mm}${u[2]}`;
  return `${hh}${u[1]} ${mm}${u[2]} ${s % 60}${u[3]}`;
}

function countdownHtml(v) {
  const ms = toMs(v);
  if (ms == null) return "-";
  return `<span class="num" data-countdown="${ms}" title="${h(fmtDate(ms))}">${h(countdownText(ms))}</span>`;
}

function rankName(rank) {
  const n = Number(rank) || 0;
  const name = catalog.get(n)?.name;
  const fromApi = n > 0 && !(lang === "zh" && isObj(name) && !name.zh) ? localized(name) : "";
  return fromApi || (n >= 0 && n <= RANK_COUNT ? t(`rank.r${n}`) : String(n));
}

function rankBadge(rank) {
  const n = Number(rank) || 0;
  return `<span class="rank-badge ${n ? "" : "none"}"><span class="rank-num">${n ? ROMAN[n] || n : "-"}</span><span>${h(rankName(n))}</span></span>`;
}

/* ------------------------------------------------------------------ state */

const SECTIONS = [
  { id: "overview", group: "league", icon: "home" },
  { id: "player", group: "league", icon: "user" },
  { id: "ranks", group: "league", icon: "layers" },
  { id: "config", group: "league", icon: "sliders" },
  { id: "settings", group: "system", icon: "gear" },
];
const GROUP_ORDER = ["league", "system"];
const SIDE_LINKS = [
  { id: "github", label: "GitHub", href: "https://github.com/SVAR316/League-Progression-Overhaul", icon: "github" },
];

let root = null;
let sectionId = "overview";
let lang = normLang(stored(LANG_KEY));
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
let plQuery = "";
let plSort = "name";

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
  lang = normLang(next);
  store(LANG_KEY, lang);
  document.documentElement.lang = locale();
  render();
  void loadSection();
}

/* ------------------------------------------------------------------ icons */

const ICON_PATHS = {
  clock: '<circle cx="8" cy="8" r="6"/><path d="M8 4.8V8l2.2 1.4"/>',
  check: '<path d="M3.5 8.4l3 3 6-6.4"/>',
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
  x: '<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>',
  raids: '<path d="M3.5 14V2.4M3.5 3h8.8L10.4 6l1.9 3H3.5"/>',
  survivedRaids: '<path d="M8 1.8 13.2 3.8v3.8c0 3.4-2.2 5.6-5.2 6.6-3-1-5.2-3.2-5.2-6.6V3.8L8 1.8Z"/><path d="m5.6 7.8 1.7 1.7 3.1-3.2"/>',
  survivalStreak: '<path d="M8.6 1.8c.4 2.6 3.9 4 3.9 7.8a4.5 4.5 0 0 1-9 0c0-1.6.7-2.8 1.6-3.6.1 1 .6 1.7 1.3 2-.2-2.6.7-4.8 2.2-6.2Z"/>',
  pmcKills: '<circle cx="8" cy="8" r="4.6"/><path d="M8 1.4v3.4M8 11.2v3.4M1.4 8h3.4M11.2 8h3.4"/>',
  bossKills: '<path d="M8 1.8a5.4 5.4 0 0 0-3.4 9.6v2.4h6.8v-2.4A5.4 5.4 0 0 0 8 1.8ZM6.8 13.8v-1.6M9.2 13.8v-1.6"/><circle cx="5.9" cy="7.2" r="1.1"/><circle cx="10.1" cy="7.2" r="1.1"/>',
  kills: '<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="3"/><circle cx="8" cy="8" r=".4"/>',
  quests: '<path d="M5.6 2.8H3.4v11.4h9.2V2.8h-2.2M5.6 1.8h4.8v2.2H5.6V1.8ZM5.6 7.4h4.8M5.6 10.4h3.2"/>',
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
  el.innerHTML = `<span class="toast-msg"></span><button class="toast-x" type="button" aria-label="${h(t("act.dismiss"))}">${icon("x", 14)}</button>`;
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
  closeMenu();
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
  // "Players" in the sidebar leads back from a player's details to the list.
  if (next === sectionId && id === undefined && !(next === "player" && playerId)) return;
  if (cfg?.dirty && !confirm(t("discard"))) return;
  cfg = null;
  sectionId = next;
  if (next === "player") playerId = id ?? null;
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
    body.onclick = body.oninput = body.onchange = body.onkeydown = body.onfocusout = null;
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

const counter = (p, key) => Number(p.counters?.[key]) || 0;
const survivalRate = (p) => (counter(p, "raids") ? counter(p, "survivedRaids") / counter(p, "raids") : null);
const fmtPct = (v) => (v == null ? "-" : `${Math.round(v * 100)}%`);
const fmtCompact = (v) => new Intl.NumberFormat(locale(), { notation: "compact", maximumFractionDigits: 1 }).format(v);

function miniRank(rank) {
  const n = Number(rank) || 0;
  return `<span class="rank-badge ${n ? "" : "none"}" title="${h(rankName(n))}" aria-label="${h(rankName(n))}"><span class="rank-num">${n ? ROMAN[n] || n : "-"}</span></span>`;
}

/* [header key, right aligned, hidden on narrow screens, cell] */
const COLUMNS = {
  nickname: ["col.nickname", false, false, (p) => `<button type="button" class="link-btn">${h(p.nickname || p.profileId)}</button>`],
  side: ["col.side", false, true, (p) => h(p.side || "-")],
  level: ["col.level", true, false, (p) => fmtInt(p.level)],
  rank: ["col.rank", false, false, (p) => miniRank(p.rank)],
  maxRank: ["col.maxRank", false, true, (p) => miniRank(p.maxRank)],
  place: ["col.place", true, true, (p) => fmtInt(p.place)],
  score: ["col.score", true, false, (p) => fmtInt(p.score)],
  placeScore: ["col.placeScore", true, false, (p) => (p.place == null ? "-" : `#${fmtInt(p.place)} / ${fmtInt(p.score)}`)],
  raids: ["col.raids", true, false, (p) => fmtInt(counter(p, "raids"))],
  survival: ["col.survival", true, false, (p) => fmtPct(survivalRate(p))],
  pmc: ["col.pmc", true, false, (p) => fmtInt(counter(p, "pmcKills"))],
  boss: ["col.boss", true, true, (p) => fmtInt(counter(p, "bossKills"))],
  pmcBoss: ["col.pmcBoss", true, false, (p) => `${fmtInt(counter(p, "pmcKills"))} / ${fmtInt(counter(p, "bossKills"))}`],
  streak: ["col.streak", true, true, (p) => fmtInt(counter(p, "bestStreak"))],
  endsIn: ["col.endsIn", true, true, (p) => countdownHtml(p.roundEnd)],
};

function playersTable(list, keys) {
  const cls = (c) => [c[1] ? "r" : "", c[2] ? "hide-md" : ""].join(" ").trim();
  return `<div class="table-scroll"><table class="data players">
    <thead><tr>${keys.map((k) => `<th class="${cls(COLUMNS[k])}">${h(t(COLUMNS[k][0]))}</th>`).join("")}</tr></thead>
    <tbody>${list.map((p) => `<tr data-player="${h(p.profileId)}">${keys.map((k) =>
      `<td class="${cls(COLUMNS[k])} num">${COLUMNS[k][3](p)}</td>`).join("")}</tr>`).join("")}</tbody>
  </table></div>`;
}

function statsHtml(list) {
  const sum = (key) => list.reduce((total, p) => total + counter(p, key), 0);
  const raids = sum("raids");
  const survived = sum("survivedRaids");
  const best = list.reduce((a, p) => (counter(p, "bestStreak") > (a ? counter(a, "bestStreak") : 0) ? p : a), null);
  const xp = sum("totalXp");
  return `<div class="kpis stats">
    ${kpi(t("ov.totalRaids"), fmtInt(raids))}
    ${kpi(t("ov.survivalRate"), fmtPct(raids ? survived / raids : null), tp("ov.survivedOf", { n: fmtInt(survived) }))}
    ${kpi(t("ov.pmcKills"), fmtInt(sum("pmcKills")))}
    ${kpi(t("ov.bossKills"), fmtInt(sum("bossKills")))}
    ${kpi(t("ov.kills"), fmtInt(sum("kills")))}
    ${kpi(t("ov.totalXp"), `<span title="${h(fmtInt(xp))}">${h(fmtCompact(xp))}</span>`)}
    ${kpi(t("ov.bestStreak"), fmtInt(best ? counter(best, "bestStreak") : 0), best?.nickname || "")}
  </div>`;
}

function distributionHtml(list) {
  const count = (field, n) => list.filter((p) => (Number(p[field]) || 0) === n).length;
  const rows = Array.from({ length: RANK_COUNT + 1 }, (_, n) => ({ n, now: count("rank", n), max: count("maxRank", n) }));
  const top = Math.max(1, ...rows.map((r) => Math.max(r.now, r.max)));
  return `<div class="dist">${rows.map((r) => {
    const text = `${rankName(r.n)}: ${t("ov.current")} ${r.now}, ${t("ov.highest")} ${r.max}`;
    return `<div class="dist-row" title="${h(text)}">
      ${miniRank(r.n)}
      <span class="dist-track" role="img" aria-label="${h(text)}">
        <i class="ghost" style="width:${(r.max / top) * 100}%"></i><i style="width:${(r.now / top) * 100}%"></i>
      </span>
      <span class="dist-val num">${r.now}</span>
    </div>`;
  }).join("")}</div>
  <div class="dist-legend"><span><i></i>${h(t("ov.current"))}</span><span><i class="ghost"></i>${h(t("ov.highest"))}</span></div>`;
}

const SURVIVAL_MIN_RAIDS = 3;

function leadersHtml(list) {
  const board = (title, value, format, hint = "") => {
    const top = list.map((p) => [p, value(p)]).filter(([, v]) => v != null && v > 0)
      .sort((a, b) => b[1] - a[1]).slice(0, 5);
    return `<div class="leader">
      <h3>${h(title)}${hint ? ` <span>${h(hint)}</span>` : ""}</h3>
      ${top.length ? `<ol>${top.map(([p, v], i) => `<li data-player="${h(p.profileId)}"><span class="leader-pos num">${i + 1}</span>
        <button type="button" class="link-btn">${h(p.nickname || p.profileId)}</button><span class="num">${h(format(v))}</span></li>`).join("")}</ol>`
        : `<p class="note tight">${h(t("ov.noData"))}</p>`}
    </div>`;
  };
  return `<div class="leaders">
    ${board(t("ov.topScore"), (p) => p.score, fmtInt)}
    ${board(t("ov.topPmc"), (p) => counter(p, "pmcKills"), fmtInt)}
    ${board(t("ov.topBoss"), (p) => counter(p, "bossKills"), fmtInt)}
    ${board(t("ov.topSurvival"), (p) => (counter(p, "raids") >= SURVIVAL_MIN_RAIDS ? survivalRate(p) : null), fmtPct,
      tp("ov.minRaids", { n: SURVIVAL_MIN_RAIDS }))}
  </div>`;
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
        ${kpi(t("ov.roundEnd"), nextEnd == null ? "-" : countdownHtml(nextEnd), nextEnd == null ? t("ov.noRound") : fmtDate(nextEnd), true)}
      </div>
      ${list.length ? `${statsHtml(list)}
      <div class="ov-grid">
        ${card(t("ov.distribution"), distributionHtml(list))}
        ${card(t("ov.leaders"), leadersHtml(list))}
      </div>
      ${playersTable(list, ["nickname", "level", "rank", "maxRank", "raids", "survival", "pmc", "boss", "streak", "place", "score", "endsIn"])}`
      : `<div class="empty">${h(t("ov.empty"))}</div>`}`;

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
  if (playerId && !players.some((p) => p.profileId === playerId)) playerId = null;
  if (!playerId) return (body) => paintPlayerList(body, players);
  const data = await getJson(`players/${encodeURIComponent(playerId)}`);
  // Accept both a flat player object and {player, leaderboard, ...}.
  const player = isObj(data.player) ? { ...data.player, ...data } : data;
  return (body) => paintPlayer(body, player);
}

const PLAYER_SORTS = {
  name: ["pl.sortName", null],
  rank: ["pl.sortRank", (p) => Number(p.rank) || 0],
  level: ["pl.sortLevel", (p) => Number(p.level) || 0],
  xp: ["pl.sortXp", (p) => counter(p, "totalXp")],
  kills: ["pl.sortKills", (p) => counter(p, "kills")],
};

function paintPlayerList(body, players) {
  if (!players.length) {
    body.innerHTML = `<div class="empty">${h(t("pl.none"))}</div>`;
    return;
  }
  body.innerHTML = `<div class="stack tight">
    <div class="list-tools">
      <div class="search-box">
        <input type="search" data-search value="${h(plQuery)}" placeholder="${h(t("pl.search"))}" aria-label="${h(t("pl.search"))}" autocomplete="off" />
        <button type="button" class="search-clear" data-act="clear" aria-label="${h(t("pl.clear"))}" title="${h(t("pl.clear"))}">${icon("x", 13)}</button>
      </div>
      <span class="table-count" data-count></span>
      <span class="grow"></span>
      <span class="table-count">${h(t("pl.sort"))}</span>
      <div class="tabs" role="group" aria-label="${h(t("pl.sort"))}">${Object.entries(PLAYER_SORTS).map(([id, [label]]) =>
        `<button type="button" class="tab" data-sort="${id}" aria-selected="${id === plSort}" aria-pressed="${id === plSort}">${h(t(label))}</button>`).join("")}</div>
    </div>
    <div data-list></div>
  </div>`;

  const input = body.querySelector("[data-search]");
  const draw = () => {
    const needle = plQuery.trim().toLowerCase();
    const value = PLAYER_SORTS[plSort][1];
    const name = (p) => String(p.nickname || p.profileId);
    const rows = players.filter((p) => name(p).toLowerCase().includes(needle))
      .sort((a, b) => (value ? value(b) - value(a) : 0) || name(a).localeCompare(name(b)));
    body.querySelector("[data-list]").innerHTML = rows.length
      ? playersTable(rows, ["nickname", "side", "level", "rank", "maxRank", "placeScore", "raids", "survival", "pmcBoss", "endsIn"])
      : `<div class="empty">${h(t("pl.nothingFound"))}</div>`;
    body.querySelector("[data-count]").textContent = tp("pl.found", { n: rows.length, total: players.length });
    body.querySelector('[data-act="clear"]').hidden = !plQuery;
  };
  const clear = () => {
    plQuery = input.value = "";
    draw();
    input.focus();
  };
  draw();

  body.oninput = (e) => {
    if (e.target !== input) return;
    plQuery = input.value;
    draw();
  };
  body.onkeydown = (e) => {
    if (e.target === input && e.key === "Escape" && plQuery) {
      e.preventDefault();
      clear();
    }
  };
  body.onclick = (e) => {
    const sort = e.target.closest("[data-sort]");
    if (sort) {
      plSort = sort.dataset.sort;
      body.querySelectorAll("[data-sort]").forEach((b) => {
        const on = String(b === sort);
        b.setAttribute("aria-selected", on);
        b.setAttribute("aria-pressed", on);
      });
      draw();
    } else if (e.target.closest('[data-act="clear"]')) {
      clear();
    } else {
      const row = e.target.closest("[data-player]");
      if (row) navigate("player", row.dataset.player);
    }
  };
}

function boardHtml(p) {
  const board = p.leaderboard;
  const rows = Array.isArray(board?.rating) ? board.rating : [];
  if (!rows.length) return `<div class="empty">${h(t("pl.noBoard"))}</div>`;
  const up = Number(board.promoteCount) || 0;
  const down = Number(board.demoteCount) || 0;
  const mine = rows.find((r) => r.isYou)
    || rows.find((r) => r.nickname === p.nickname && (p.place == null || r.place === p.place))
    || rows.find((r) => r.nickname === p.nickname);
  return `<div class="legend-row">
      ${up ? `<span class="pill ok">${h(tp("pl.promoteZone", { n: up }))}</span>` : ""}
      ${down ? `<span class="pill err">${h(tp("pl.demoteZone", { n: down }))}</span>` : ""}
      <span class="pill">${h(t("col.endsIn"))}: ${countdownHtml(board.roundEndTime)}</span>
    </div>
    <div class="table-scroll board-scroll"><table class="data board">
      <colgroup><col class="c-place"><col><col class="c-score"></colgroup>
      <thead><tr><th class="c">${h(t("col.place"))}</th><th>${h(t("col.nickname"))}</th><th class="r">${h(t("col.score"))}</th></tr></thead>
      <tbody>${rows.map((r) => {
        const zone = r.place <= up ? "zone-up" : r.place > rows.length - down ? "zone-down" : "zone-stay";
        const edge = (r.place === up && up < rows.length) || (down && r.place === rows.length - down) ? "zone-edge" : "";
        const me = r === mine;
        return `<tr class="${zone} ${edge} ${me ? "is-me" : ""} ${r.isPlayer ? "is-player" : ""}" ${me ? `aria-label="${h(t("pl.you"))}" data-me` : ""}>
          <td class="c num"><span class="place">${fmtInt(r.place)}</span></td><td class="nick">${h(r.nickname)}</td><td class="r num">${fmtInt(r.score)}</td></tr>`;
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
  return `<p class="note tight">${h(tp("pl.nextFor", { rank: rankName(next) }))}${req.combine ? `, ${h(t(req.combine === "all" ? "pl.combineAll" : "pl.combineAny"))}` : ""}</p>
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
      <td class="r num">${r.place ? fmtInt(r.place) : "-"}</td><td class="r num">${fmtInt(r.xp)}</td></tr>`).join("")}</tbody>
  </table></div>`;
}

function card(title, inner) {
  return `<section class="card"><div class="card-head"><h2 class="card-title">${h(title)}</h2></div>${inner}</section>`;
}

function paintPlayer(body, p) {
  const counters = p.counters || {};
  const rewarded = [...(p.rewardedRanks || [])].sort((a, b) => a - b);
  const isLeague = p.leaderboard?.rating?.length > 0;
  const hasNext = parseRequirements(p.nextRequirements).items.length > 0;

  body.innerHTML = `<div class="stack">
    <div class="row">
      <button type="button" class="btn" data-act="back">${h(t("pl.back"))}</button>
      <nav class="crumbs" aria-label="breadcrumb">
        <button type="button" class="link-btn" data-act="back">${h(t("nav.player"))}</button><span aria-hidden="true">/</span>
        <span aria-current="page">${h(p.nickname || playerId)}</span>
      </nav>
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
        <select id="lpo-rank">${Array.from({ length: RANK_COUNT + 1 }, (_, n) => `<option value="${n}" ${n === Number(p.rank) ? "selected" : ""}>${n ? `${ROMAN[n]} - ` : ""}${h(rankName(n))}</option>`).join("")}</select>
        <button type="button" class="btn primary" data-act="set-rank">${h(t("pl.apply"))}</button>
        <span class="grow"></span>
        <button type="button" class="btn" data-act="end-round" ${p.roundEnd ? "" : "disabled"}>${h(t(p.sharedCohort ? "pl.endRoundAll" : "pl.endRound"))}</button>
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

  body.onclick = async (e) => {
    const btn = e.target.closest("button[data-act]");
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === "back") { navigate("player"); return; }
    const name = p.nickname || playerId;
    const base = `players/${encodeURIComponent(playerId)}`;
    if (act === "set-rank") {
      const rank = Number(body.querySelector("#lpo-rank").value);
      if (await confirmDialog({ title: t("dlg.setTitle"), body: tp("dlg.setBody", { name, rank: rankName(rank) }) })) {
        await runAction(btn, `${base}/rank`, { rank }, t("toast.rankSet"));
      }
    } else if (act === "end-round") {
      if (await confirmDialog({ title: t("dlg.endTitle"), body: p.sharedCohort ? t("dlg.endAllBody") : tp("dlg.endBody", { name }) })) {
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
          ${radio("lpo-lang", "en", lang, t("settings.en"))}${radio("lpo-lang", "ru", lang, t("settings.ru"))}${radio("lpo-lang", "zh", lang, t("settings.zh"))}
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
  c.league.sharedCohort ??= true;
  c.league.promote = seven(c.league.promote, () => 0);
  c.league.demote = seven(c.league.demote, () => 0);
  c.league.botXp = seven(c.league.botXp, () => [0, 0]);
  c.milestones.levelThresholds = seven(c.milestones.levelThresholds, () => 0);
  c.milestones.challenges = seven(c.milestones.challenges, () => ({}));
  return c;
}

const validNumber = (v, min = 0) => typeof v === "number" && Number.isFinite(v) && v >= min;

const isQuestId = (v) => typeof v === "string" && /^[0-9a-f]{24}$/i.test(v);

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
      else {
        const ids = c.milestones.challenges[i].quests;
        if (!Array.isArray(ids) || !ids.every(isQuestId)) bad.add(`milestones.challenges.${i}.quests`);
      }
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

function field(label, key, control, help = "") {
  return `<div class="field"><div class="field-head"><span class="field-name">${h(label)}</span><span class="key">${h(key)}</span></div><div class="field-ctl">${control}</div>${help ? `<p class="field-help">${h(help)}</p>` : ""}</div>`;
}

const numField = (label, path, step) => field(label, path, numInput(path, label, step));

const switchField = (label, path, help) => field(label, path,
  `<input type="checkbox" class="switch" role="switch" data-path="${path}" data-kind="bool" aria-label="${h(label)}" ${getAt(cfg.draft, path) ? "checked" : ""} />`, help);

function selectField(label, path, options) {
  const v = getAt(cfg.draft, path);
  return field(label, path, `<select data-path="${path}" data-kind="str" aria-label="${h(label)}">
    ${options.map(([value, text]) => `<option value="${value}" ${v === value ? "selected" : ""}>${h(text)}</option>`).join("")}</select>`);
}

function fieldset(title, inner, inactive = false, soon = false) {
  const pill = soon ? `<span class="pill warn">${h(t("soon.pill"))}</span>`
    : inactive ? `<span class="pill">${h(t("cfg.inactive"))}</span>` : "";
  return `<fieldset class="fset${soon ? " is-soon" : ""}"><legend>${h(title)}${pill}</legend><div class="fset-body">${inner}</div></fieldset>`;
}

/** Progression modes: only the classic league is available for now; the others are announced. */
function modeCards() {
  const card = (m, available) => `<div class="mode-card${available ? " is-on" : " is-soon"}" ${available ? "" : 'aria-disabled="true"'}>
      <div class="mode-card-head"><span class="mode-card-title">${h(t(`mode.${m}`))}</span>
        ${available ? `<span class="pill ok">${icon("check", 12)}</span>` : `<span class="pill warn">${h(t("soon.pill"))}</span>`}</div>
      <div class="mode-card-desc">${h(t(`modeDesc.${m}`))}</div></div>`;
  return `<div class="field-name">${h(t("cfg.mode"))}</div>
    <div class="mode-cards">${card("league", true)}${card("milestones", false)}${card("instant", false)}</div>`;
}

function questChipsHtml(ids) {
  return ids.map((id, n) => {
    const ok = isQuestId(id);
    return `<span class="chip ${ok ? "" : "bad"}" ${ok ? "" : `title="${h(t("cfg.badQuest"))}"`}><span class="mono">${h(id)}</span>
      <button type="button" class="chip-x" data-quest-remove="${n}" aria-label="${h(`${t("cfg.removeQuest")}: ${id}`)}">${icon("x", 12)}</button></span>`;
  }).join("");
}

function conditionHtml(i, key, value) {
  const path = `milestones.challenges.${i}.${key}`;
  const name = t(`ch.${key}`);
  const label = `${rankName(i + 1)}: ${name}`;
  const head = `<span class="cond-icon">${icon(key, 15)}</span><span class="cond-name">${h(name)}</span>`;
  const remove = `<button type="button" class="btn icon ghost cond-del" data-ch-remove="${h(key)}" data-rank="${i}" title="${h(t("act.remove"))}" aria-label="${h(`${t("act.remove")}: ${label}`)}">${icon("trash", 14)}</button>`;
  if (key === "quests") {
    const ids = Array.isArray(value) ? value : [];
    return `<li class="cond cond-quests">${head}${remove}
      <div class="tag-box" data-path="${path}" data-rank="${i}">
        <span class="chips" data-chips>${questChipsHtml(ids)}</span>
        <input type="text" class="tag-input mono" data-quest="${i}" autocomplete="off" spellcheck="false"
          placeholder="${h(t("cfg.questsPh"))}" aria-label="${h(`${rankName(i + 1)}: ${t("cfg.questsAria")}`)}" />
      </div></li>`;
  }
  const unit = I18N[lang].cfg.unit[key] || "";
  return `<li class="cond">${head}${numInput(path, label)}<span class="cond-unit">${h(unit)}</span>${remove}</li>`;
}

function plural(forms, n) {
  return (forms[new Intl.PluralRules(locale()).select(n)] || forms.other).replace("{n}", n);
}

function levelPillText(i) {
  return tp("cfg.levelPill", { n: cfg.draft.milestones.levelThresholds[i] ?? "-" });
}

function challengeHtml(i) {
  const entry = cfg.draft.milestones.challenges[i] || {};
  const keys = Object.keys(entry);
  const full = CHALLENGE_KEYS.every((k) => keys.includes(k));
  return `<section class="card rank-ch" data-ch-card="${i}" aria-label="${h(rankName(i + 1))}">
    <header class="rank-ch-head">
      <span class="rank-ch-num" aria-hidden="true">${ROMAN[i + 1]}</span>
      <div class="rank-ch-title">
        <h3>${h(rankName(i + 1))}</h3>
        <span class="rank-ch-level num" data-level="${i}" ${cfg.draft.milestones.useLevel ? "" : "hidden"}>${h(levelPillText(i))}</span>
      </div>
      <span class="pill">${h(plural(I18N[lang].cfg.conditions, keys.length))}</span>
    </header>
    ${keys.length
      ? `<ul class="conds">${keys.map((key) => conditionHtml(i, key, entry[key])).join("")}</ul>`
      : `<p class="conds-empty">${h(t("cfg.noChallenges"))}</p>`}
    <button type="button" class="btn ghost cond-add" data-ch-add="${i}" aria-haspopup="menu" aria-expanded="false" ${full ? "disabled" : ""}>${icon("plus", 14)}${h(t("cfg.addCondition"))}</button>
  </section>`;
}

function repaintCard(body, i) {
  const card = body.querySelector(`[data-ch-card="${i}"]`);
  if (card) card.outerHTML = challengeHtml(i);
  syncDirty(body);
}

/* ---- "add condition" popover (same look as the UltimateFlea dropdown) ---- */

let menu = null; // { btn, popup, off }

function closeMenu(refocus = false) {
  if (!menu) return;
  const { btn, popup, off } = menu;
  menu = null;
  off.abort();
  popup.remove();
  btn.setAttribute("aria-expanded", "false");
  if (refocus && btn.isConnected) btn.focus();
}

function openMenu(body, btn) {
  const wasOpen = menu?.btn === btn;
  closeMenu();
  if (wasOpen) return;
  const i = Number(btn.dataset.chAdd);
  const entry = cfg.draft.milestones.challenges[i];
  const popup = document.createElement("div");
  popup.className = "dd-popup";
  popup.setAttribute("role", "menu");
  popup.setAttribute("aria-label", t("cfg.addCondition"));
  popup.innerHTML = CHALLENGE_KEYS.filter((k) => !(k in entry)).map((k) =>
    `<button type="button" class="dd-opt" role="menuitem" tabindex="-1" data-key="${k}">${icon(k, 15)}<span>${h(t(`ch.${k}`))}</span></button>`).join("");
  root.appendChild(popup);

  // Below the button, or above it when there is no room.
  const r = btn.getBoundingClientRect();
  popup.style.minWidth = `${Math.round(Math.min(r.width, 260))}px`;
  const height = popup.offsetHeight;
  const flip = r.bottom + 4 + height > window.innerHeight - 8 && r.top - 4 - height > 8;
  popup.style.top = `${Math.round(flip ? r.top - 4 - height : r.bottom + 4)}px`;
  popup.style.left = `${Math.round(Math.max(8, Math.min(r.left, window.innerWidth - popup.offsetWidth - 8)))}px`;
  if (!flip) popup.style.maxHeight = `${Math.round(window.innerHeight - r.bottom - 12)}px`;

  const off = new AbortController();
  const opts = { signal: off.signal, capture: true };
  menu = { btn, popup, off };
  btn.setAttribute("aria-expanded", "true");
  const items = [...popup.querySelectorAll("[data-key]")];
  items[0]?.focus({ preventScroll: true });

  popup.addEventListener("click", (e) => {
    const key = e.target.closest("[data-key]")?.dataset.key;
    if (!key) return;
    closeMenu();
    cfg.draft.milestones.challenges[i][key] = key === "quests" ? [] : 1;
    repaintCard(body, i);
    const input = body.querySelector(key === "quests" ? `[data-quest="${i}"]` : `[data-path="milestones.challenges.${i}.${key}"]`);
    input?.focus();
    input?.select();
  });
  document.addEventListener("pointerdown", (e) => {
    if (!popup.contains(e.target) && !btn.contains(e.target)) closeMenu();
  }, opts);
  document.addEventListener("keydown", (e) => {
    const at = items.indexOf(document.activeElement);
    const go = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[e.key];
    if (go !== undefined) {
      e.preventDefault();
      items[(go + items.length) % items.length]?.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeMenu(true);
    } else if (e.key === "Tab") closeMenu(true);
  }, opts);
  window.addEventListener("resize", () => closeMenu(), opts);
  window.addEventListener("scroll", (e) => { if (!popup.contains(e.target)) closeMenu(); }, opts);
}

/* ---- quest id chips ---- */

/** Update one card's chips in place: a full repaint would swallow the click that caused a blur. */
function setQuests(body, i, ids) {
  cfg.draft.milestones.challenges[i].quests = ids;
  const chips = body.querySelector(`[data-ch-card="${i}"] [data-chips]`);
  if (chips) chips.innerHTML = questChipsHtml(ids);
  syncDirty(body);
}

function commitQuests(body, input) {
  const i = Number(input.dataset.quest);
  const typed = input.value.split(/[\s,;]+/).filter(Boolean);
  const current = cfg?.draft.milestones.challenges[i]?.quests;
  if (!typed.length || !input.isConnected || !current) return;
  input.value = "";
  setQuests(body, i, [...new Set([...(Array.isArray(current) ? current : []), ...typed])]);
}

function formHtml() {
  const ranks = Array.from({ length: RANK_COUNT }, (_, i) => i);
  return `<div class="form">
    ${fieldset(t("cfg.general"),
      modeCards()
      + switchField(t("cfg.leaguesScreen"), "enableLeaguesScreen"))}
    ${fieldset(t("cfg.league"),
      numField(t("cfg.roundDays"), "league.roundDays", "any")
      + numField(t("cfg.cohortSize"), "league.cohortSize")
      + switchField(t("cfg.sharedCohort"), "league.sharedCohort", t("cfg.sharedCohortHelp"))
      + switchField(t("cfg.countScavRaids"), "league.countScavRaids")
      + switchField(t("cfg.freezeInactive"), "league.freezeInactive")
      + `<div class="table-scroll cfg-table"><table class="data">
        <thead><tr><th>${h(t("cfg.perRank"))}</th><th>${h(t("cfg.promote"))}</th><th>${h(t("cfg.demote"))}</th><th>${h(t("cfg.botMin"))}</th><th>${h(t("cfg.botMax"))}</th></tr></thead>
        <tbody>${ranks.map((i) => `<tr><td>${rankBadge(i + 1)}</td>
          <td>${numInput(`league.promote.${i}`, `${t("cfg.promote")} ${ROMAN[i + 1]}`)}</td>
          <td>${numInput(`league.demote.${i}`, `${t("cfg.demote")} ${ROMAN[i + 1]}`)}</td>
          <td>${numInput(`league.botXp.${i}.0`, `${t("cfg.botMin")} ${ROMAN[i + 1]}`)}</td>
          <td>${numInput(`league.botXp.${i}.1`, `${t("cfg.botMax")} ${ROMAN[i + 1]}`)}</td></tr>`).join("")}</tbody>
      </table></div>`)}
    ${fieldset(t("cfg.milestones"), `<div class="soon-note">${icon("clock")}<span>${h(t("soon.milestones"))}</span></div>`, false, true)}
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
      setAt(cfg.draft, el.dataset.path, value);
    } else return;
    syncDirty(body);
  };
  // The body element survives section changes, so these are properties, reset by loadSection.
  body.onkeydown = (e) => {
    const input = e.target;
    if (input.dataset.quest === undefined) return;
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      commitQuests(body, input);
    }
  };
  body.onfocusout = (e) => {
    if (e.target.dataset.quest !== undefined) commitQuests(body, e.target);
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
    else if (btn.dataset.chAdd !== undefined) openMenu(body, btn);
    else if (btn.dataset.chRemove !== undefined) {
      const i = Number(btn.dataset.rank);
      delete cfg.draft.milestones.challenges[i][btn.dataset.chRemove];
      repaintCard(body, i);
      body.querySelector(`[data-ch-add="${i}"]`)?.focus({ preventScroll: true });
    } else if (btn.dataset.questRemove !== undefined) {
      const i = Number(btn.closest("[data-rank]").dataset.rank);
      const n = Number(btn.dataset.questRemove);
      setQuests(body, i, cfg.draft.milestones.challenges[i].quests.filter((_, k) => k !== n));
      body.querySelector(`[data-quest="${i}"]`)?.focus({ preventScroll: true });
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
  closeMenu();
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
  body.querySelectorAll("[data-level]").forEach((el) => {
    el.textContent = levelPillText(Number(el.dataset.level));
    el.hidden = !cfg.draft.milestones.useLevel;
  });
  // Rebuild the savebar only when it changes: a rebuild on blur would eat the Save click.
  const slot = body.querySelector("[data-savebar]");
  const bar = cfg.dirty
    ? `<div class="savebar" role="region" aria-label="${h(t("cfg.unsaved"))}">
        <div class="savebar-text"><span class="dot ${problem ? "is-off" : "is-on"}" aria-hidden="true"></span><span>${h(problem || t("cfg.unsaved"))}</span></div>
        <div class="savebar-actions">
          <button type="button" class="btn" data-act="discard">${h(t("act.discard"))}</button>
          <button type="button" class="btn primary" data-act="save" ${problem ? "disabled" : ""}>${h(t("act.save"))}</button>
        </div>
      </div>`
    : "";
  if (slot.barHtml !== bar) slot.innerHTML = slot.barHtml = bar;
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
  document.documentElement.lang = locale();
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
