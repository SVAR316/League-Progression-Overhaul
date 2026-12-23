# League Progression Overhaul — design / implementation spec (1.0)

SPT 5.0 server mod (C#, net10.0). Folder name / AssemblyName: `LeagueProgressionOverhaul`.
GUID `com.zloymolodoy.leagueprogression`, Author `zloymolodoy`, Version `1.0.0` (plain literal), SptVersion `~5.0.0`, License MIT.
Repo: https://github.com/SVAR316/League-Progression-Overhaul
Web slug: `leagueprogression` → panel `https://127.0.0.1:6969/leagueprogression/app.html`.

Reference projects: `B:\project\League-Unlocker` (rewards, mail, localization), `B:\project\UltimateFlea` (web panel, csproj Sdk.Web, Harmony patches, controller, atomic config save).
Research notes: `C:\Users\zloym\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\side-session-notes\local_804a2a15-e5c4-45b2-ae32-40133a552449\` (`lpo-research.md`, `league-client-research.md`).

## Goal
Bring back the in-game Leagues screen (Seasons hub → Leagues → Ranks/Leaderboard) and give a configurable way to earn ranks I–VII (1..7; 0 = no rank yet) and their rewards.

## Modes (`config.mode`)
- `league` (default) — like live EFT: weekly round, cohort of `cohortSize` (50) = player + simulated bots of the same rank. Player score = PMC XP earned during the round (sum of `Results.Profile.Stats.Eft.TotalSessionExperience` per raid end; scav raids count only if `league.countScavRaids`). Round end: sort by score; place ≤ promoteCount → rank+1 (max 7), last demoteCount → rank-1 (min 1), else stays. Per-rank promote/demote table from config (I–IV 25/10, V–VI 20/10, VII: promote 0, demote 10). Rank 0 until the first finished raid; first raid → rank 1 and round starts. If `league.freezeInactive` and player had 0 raids in the round → no change. If server was off for several rounds, process just one and start a new round from now.
  - Round length: `league.roundDays` (real time, default 7).
  - Bots: names from `database/bots/types/usec.json` + `bear.json` (`firstName` lists), deterministic from a per-round seed stored in progress. Each bot: targetXp sampled in `league.botXp[rank-1] = [min,max]`, curve exponent in [0.7,1.4]; score(now) = round(targetXp * f^exp), f = clamp(elapsed/roundLength,0,1). Store seed + bot params (name, targetXp, exp) so the board is stable across restarts.
- `milestones` — rank = highest rank whose requirements are met; rank never decreases. Requirements per rank combine level and challenges by `milestones.combine`: `any` (level OR challenges satisfied) / `all` (both). Either part may be disabled (`milestones.useLevel`, `milestones.useChallenges`).
  - `levelThresholds[7]` (default 5,15,25,35,45,55,65) vs `characters.pmc.Info.Level`.
  - `challenges[7]` objects, all listed keys must be met: `raids`, `survivedRaids`, `survivalStreak` (best streak), `pmcKills`, `bossKills`, `kills`, `quests` (array of quest ids, status Success=4 in `characters.pmc.Quests`).
- `instant` — everyone rank 7 immediately (LeagueUnlocker behaviour).

## Rewards
- Rewards of a rank are delivered once, when `maxRank` first reaches it (also all skipped ranks). Never taken back on demotion.
- `CustomizationDirect` → `profile.CustomisationUnlocks` `{id, source: unlockedInGame, type}` (type from customization `_parent`, copy mapping from LeagueUnlocker).
- Item rewards → one mail per rank with all its items (new ids, roots detached), localized key `lpo_rewards_<n>`.
- `rewards.includeArenaOnly` (default true), `rewards.unlockCustomizations`, `rewards.sendItemsByMail`.
- Track delivered ranks per profile in progress (`rewardedRanks`).
- Also write `PmcData.LeagueRank = rank`, `PmcData.LeagueMaxRank = maxRank` (achievements need them) and save profile.

## Notifications
- Client popup: state.playerNotified=false + rankChange (+1/-1/0) after a change; `/acknowledge` sets playerNotified=true, rankChange=0.
- Mail (`notifications.mail`, default true), localized static keys registered into every game locale: `lpo_rankup_<n>`, `lpo_rankdown_<n>`, `lpo_stay_<n>` (round result), `lpo_rewards_<n>`. Texts in `locales/<lang>.json` (en, ru; fallback en), rank names localized there.
- Server log in server locale.

## Data collection
- Harmony patch (SPTarkov.Reflection `AbstractPatch`, enable in OnLoad) — **prefix** on `SPTarkov.Server.Core.Services.InRaid.LocationLifecycleService.EndLocalRaidAsync(MongoId sessionId, EndLocalRaidRequestData request, CancellationToken)`. Never throw from the patch (try/catch, log). Read `request.Results`: `Result` (ExitStatus), `Profile.Info.Side` ("Savage" = scav raid), `Profile.Stats.Eft.TotalSessionExperience`, `Profile.Stats.Eft.Victims[].Role`. Ignore map-to-map transit (`IsMapToMapTransfer`) for raid count / streak but add XP and kills.
  - raids++, survived (SURVIVED or RUNNER) → survivedRaids++, currentStreak++, bestStreak=max; KILLED/MIA/LEFT → currentStreak=0.
  - Victims: Role pmcUSEC/pmcBEAR (or Side Usec/Bear) → pmcKills; Role in `bot.json` bosses (case-insensitive) → bossKills; every victim → kills.
  - Then queue evaluation for that profile (after the original finishes — run evaluation via the service on a background Task with small delay, or evaluate in the next OnUpdate tick: set a dirty flag).
- `IOnUpdate` every 30 s: process dirty profiles, round ends, milestones level/quest checks, new profiles (instant).
- `IOnLoad` (`OnLoadOrder.PostLoad + 1`): load locales, config, progress, rank catalog, enable patch, enable leagues flag in globals, LeagueUnlocker check, process all profiles.

## Storage
`user/mods/LeagueProgressionOverhaul/data/progress.json` — dictionary profileId → PlayerProgress:
```
{ registrationKey: "<profileId>:<RegistrationDate>",   // mismatch (wiped/recreated) → reset entry
  rank, maxRank, rankChange, playerNotified,
  rewardedRanks: [1,2],
  counters: { raids, survivedRaids, currentStreak, bestStreak, pmcKills, bossKills, kills, scavRaids, totalXp },
  round: { start, end (unix s), seed, xp, raids, bots: [{ name, targetXp, exp }] } | null,
  history: [{ time, from, to, place, xp }] (last 20) }
```
Atomic write (.tmp → move, keep .bak), under the service lock. Damaged file → log error, keep in-memory empty, DO NOT overwrite the file (set read-only flag) to avoid wiping progress.

## Game routes (new only; never touch vanilla routes)
Register a `StaticRouter` subclass (check SPT 5.0 API: `StaticRouter(JsonUtil, IEnumerable<RouteAction>)`, see how `DataStaticRouter` registers `/client/leagues/ranks`). Responses via `HttpResponseUtil.GetBody(...)` (standard `{err,errmsg,data}`).
- `/client/leagues/state` → `{ rank, rankChange, maxRank, playerNotified, hasRewards:false, roundEndTime: <unix s or null> }` (camelCase exactly these names).
- `/client/leagues/leaderboard` → `{ roundEndTime, promoteCount, demoteCount, notChangedCount, cohortSize, rating: [{ place, aid, nickname, selectedGameVersion:"standard", prestigeLevel:0, prestigeGameMode:"pve", score }] }` sorted by score desc; player row uses profile `aid` and Nickname; bots get fake aid (stable number from seed). Non-league modes → empty rating, cohortSize 0.
- `/client/leagues/acknowledge` → playerNotified=true, rankChange=0, return `GetBody(true)` / null-data body.
Log every call at debug level (first call per route at info) so we can see what the client requests.

## Globals
At load: `databaseService.GetGlobals().Configuration` → set `SeasonsLeagues = { "LeaguesEnable": true }` via JsonExtensionData (verify property; if a typed property exists use it). Config `enableLeaguesScreen` (default true).

## LeagueUnlocker compatibility
Detect: loaded assembly named `LeagueUnlocker` (AppDomain) or folder `user/mods/LeagueUnlocker`. If found: log a clear warning (locale key) every startup; read its `user/mods/LeagueUnlocker/data/delivered.json` (set of `profileId:RegistrationDate`) — for those profiles treat item mail of all ranks as already sent (mark rewardedRanks items only; customization dedup is natural). Web panel shows a warning banner. Config `compat.leagueUnlocker`: `skipDelivered` (default) | `ignore`.

## Config (`config/config.json`, camelCase, comments allowed)
```
{
  "mode": "league",
  "enableLeaguesScreen": true,
  "league": { "roundDays": 7, "cohortSize": 50, "countScavRaids": false, "freezeInactive": true,
     "promote": [25,25,25,25,20,20,0], "demote": [0,10,10,10,10,10,10],
     "botXp": [[2000,25000],[5000,40000],[10000,60000],[15000,80000],[20000,110000],[30000,150000],[40000,200000]] },
  "milestones": { "combine": "any", "useLevel": true, "useChallenges": true,
     "levelThresholds": [5,15,25,35,45,55,65],
     "challenges": [ {"raids":5}, {"survivedRaids":10,"pmcKills":10}, {"survivalStreak":3,"pmcKills":30},
        {"survivalStreak":5,"bossKills":1}, {"survivalStreak":7,"bossKills":5,"pmcKills":100},
        {"survivalStreak":10,"bossKills":15}, {"survivalStreak":15,"bossKills":30,"pmcKills":300} ] },
  "rewards": { "includeArenaOnly": true, "unlockCustomizations": true, "sendItemsByMail": true },
  "notifications": { "mail": true },
  "compat": { "leagueUnlocker": "skipDelivered" }
}
```
Validate on load and on save (lengths 7, numbers ≥0, mode valid); invalid → keep previous/defaults, log.

## Web panel (same look as UltimateFlea)
Metadata implements `IModBlazorMetadata` (`WWWRootUrl="leagueprogression"`, `HomePage="/leagueprogression/app.html"`, description). Razor iframe page + EmptyLayout like UltimateFlea. No auth (same as UltimateFlea).
API `[Route("leagueprogression/api")]`, camelCase JSON, errors `{error}`:
- `GET status` → `{ version, mode, leaguesScreen, leagueUnlockerDetected, playersCount, serverTime }`
- `GET players` → `[{ profileId, nickname, level, side, rank, maxRank, place|null, score|null, roundEnd|null, counters, rewardedRanks }]`
- `GET players/{id}` → player + `leaderboard` (same shape as game route) + `history` + `nextRequirements` (milestones: per-key current/target for next rank).
- `POST players/{id}/rank` `{rank}` → set rank (and maxRank if higher → rewards delivered), notification.
- `POST players/{id}/reset` → delete progress entry (rewards/customizations already given stay).
- `POST players/{id}/round/end` → finish this player's round now.
- `GET ranks` → `[{ rank, name (en/ru), image: "/files/league/rank/..." or picture path, rewards: [{ id, type, target|tpl, name }] }]`
- `GET config` / `POST config` (full object) → `{ ok, warning? }`, applied live.
Front: `wwwroot/app.html`, `app.css` (copy UltimateFlea tokens/shell/primitives), `app.js` vanilla module, en/ru I18N, theme dark/light, localStorage keys `leagueprogression.ui.lang|theme`. Sections: Overview (KPIs + players table), Player (details, counters, cohort board, actions), Ranks (catalog + rewards), Config (Form/JSON tabs, savebar), Settings (language, theme), side links GitHub.

## Packaging
Zip `LeagueProgressionOverhaul-1.0.0.zip` on `C:\Users\zloym\Desktop`, entries with forward slashes: `SPT_Runtime/user/mods/LeagueProgressionOverhaul/{LeagueProgressionOverhaul.dll, config/config.json, locales/*.json, wwwroot/*, README.md, README.ru.md, LICENSE}`. Use `System.IO.Compression.ZipFile` + `CreateEntryFromFile`.
