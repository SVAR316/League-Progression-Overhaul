# League Progression Overhaul

Brings the in-game **Leagues** screen back to SPT 5.0 and gives a fair way to earn league ranks I to VII (Rookie, Survivor, Hardened, Relentless, Reborn, Initiate, Conductor) and their rewards.

[Русская версия](README.ru.md) | GitHub: https://github.com/SVAR316/League-Progression-Overhaul

## How it works
- **Classic league** (like live Tarkov): weekly rounds in a cohort of 50. Your score is the PMC experience earned during the round. When the round ends, the top places move up a rank and the last places move down (ranks I to IV: top 25 up, last 10 down; V and VI: top 20 up). Rank I cannot drop.
- Rank I is given after your first raid with the mod.
- All real players of the server (including every FIKA player) share one league table. Simulated opponents with names from SPT fill the free slots.
- Rank rewards are delivered once, the first time a rank is reached: customizations are unlocked in the profile, items arrive by mail. They stay after a demotion.
- You get a mail about every rank change and round result.
- Modes "Level and challenges" and "Instant unlock" are planned for a future update.

## Installation
Two archives:
- **LeagueProgressionOverhaul-Server** — extract into the SPT folder (contains `SPT_Runtime/user/mods/LeagueProgressionOverhaul`). With FIKA: install on the host only.
- **LeagueProgressionOverhaul-Client** — extract into the SPT folder (contains `BepInEx/plugins/LeagueProgressionOverhaul`). Required for the leaderboard tab in PvE. With FIKA: every player installs it.

Remove **LeagueUnlocker** if installed: it unlocks every reward at once. If it is found, the mod warns in the log and does not resend items it already mailed.

## Web panel
Open `https://127.0.0.1:6969/leagueprogression/app.html` while the server runs (the browser will warn about the self-signed certificate). Overview with statistics, all players with search, their league table and history, ranks and rewards, league settings (applied without restart). Languages: English, Russian, Chinese.

## Configuration
`SPT_Runtime/user/mods/LeagueProgressionOverhaul/config/config.json` (or the web panel):
- `league.roundDays` round length in days, `league.cohortSize` table size
- `league.sharedCohort` one table for all players (default true)
- `league.promote` / `league.demote` places per rank I..VII, `league.botXp` opponents' weekly XP range per rank
- `league.countScavRaids`, `league.freezeInactive` (no rank change if you played no raids in the round)
- `rewards.*`, `notifications.mail`, `compat.leagueUnlocker`

Progress is stored in `user/mods/LeagueProgressionOverhaul/data/progress.json`. Keep this file when updating.

## Requirements
SPT 5.0.x. Author: zloymolodoy. License: MIT.
