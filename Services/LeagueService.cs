using System.Reflection;
using System.Text.Json;
using LeagueProgressionOverhaul.Config;
using LeagueProgressionOverhaul.Progress;
using LeagueProgressionOverhaul.Util;
using SPTarkov.Common.Models.Logging;
using SPTarkov.DI.Annotations;
using SPTarkov.Server.Core.Extensions;
using SPTarkov.Server.Core.Helpers.Server;
using SPTarkov.Server.Core.Models.Common;
using SPTarkov.Server.Core.Models.Eft.Common;
using SPTarkov.Server.Core.Models.Eft.Common.Tables;
using SPTarkov.Server.Core.Models.Eft.Match;
using SPTarkov.Server.Core.Models.Eft.Profile;
using SPTarkov.Server.Core.Models.Enums;
using SPTarkov.Server.Core.Models.Spt.Config;
using SPTarkov.Server.Core.Models.Spt.Tables;
using SPTarkov.Server.Core.Servers;
using SPTarkov.Server.Core.Services.Commerce;
using SPTarkov.Server.Core.Utils.Cloners;

namespace LeagueProgressionOverhaul.Services;

/// <summary>Owns player progress. Every read and write of it happens under one lock.</summary>
[Injectable(InjectionType.Singleton)]
public partial class LeagueService(
    ISptLogger<LeagueService> logger,
    Localization loc,
    ConfigManager configManager,
    ProgressStore store,
    RewardCatalog catalog,
    CohortService cohorts,
    LeagueUnlockerCompat unlocker,
    SaveServer saveServer,
    MailSendService mailSendService,
    GlobalTable globalTable,
    BotConfig botConfig,
    ModHelper modHelper,
    ICloner cloner)
{
    private const string LeaguesKey = "SeasonsLeagues";
    private const long MailStorageSeconds = 365L * 24 * 60 * 60;
    private const int HistoryLimit = 20;

    private readonly SemaphoreSlim _lock = new(1, 1);
    private volatile bool _ready;
    private bool _addedGlobalsFlag;

    private static long Now => DateTimeOffset.UtcNow.ToUnixTimeSeconds();

    private ModConfig Config => configManager.Current;

    public async Task InitializeAsync(CancellationToken cancellationToken)
    {
        var modFolder = modHelper.GetAbsolutePathToModFolder(Assembly.GetExecutingAssembly());
        loc.Load(modFolder);
        configManager.Load(modFolder);
        store.Load(modFolder);
        catalog.Load();
        ApplyLeaguesFlag();
        unlocker.Detect(modFolder, Config.Compat.LeagueUnlocker);
        _ready = true;

        var rewards = catalog.Ranks.SelectMany(r => r.Rewards).ToList();
        logger.Info(loc.Log("log.loaded", Config.Mode,
            rewards.Count(r => r.Customization is not null), rewards.Count(r => r.Items is not null)));

        await ProcessAllAsync(cancellationToken);
    }

    /// <summary>Applies a freshly saved config. Returns true when the client must be restarted to see it.</summary>
    public async Task<bool> OnConfigChangedAsync(CancellationToken cancellationToken)
    {
        var changed = ApplyLeaguesFlag();
        await ProcessAllAsync(cancellationToken);
        return changed;
    }

    private bool ApplyLeaguesFlag()
    {
        try
        {
            var data = globalTable.Configuration.ExtensionData;
            if (Config.EnableLeaguesScreen)
            {
                if (_addedGlobalsFlag)
                {
                    return false;
                }

                data ??= globalTable.Configuration.ExtensionData = new Dictionary<string, object>();
                data[LeaguesKey] = new Dictionary<string, bool> { ["LeaguesEnable"] = true };
                _addedGlobalsFlag = true;
                logger.Info(loc.Log("log.leaguesEnabled"));
                return true;
            }

            if (_addedGlobalsFlag && data is not null)
            {
                data.Remove(LeaguesKey);
                _addedGlobalsFlag = false;
                return true;
            }
        }
        catch (Exception ex)
        {
            logger.Error($"{Localization.Prefix}{ex.Message}");
        }

        return false;
    }

    public bool LeaguesScreenEnabled => _addedGlobalsFlag;

    public bool UnlockerDetected => unlocker.Detected;

    // ---------- processing ----------

    public async Task ProcessAllAsync(CancellationToken cancellationToken)
    {
        if (!_ready)
        {
            return;
        }

        try
        {
            foreach (var profileId in saveServer.GetProfiles().Keys.ToList())
            {
                await ProcessAsync(profileId, cancellationToken);
            }
        }
        catch (OperationCanceledException)
        {
            // server shutting down
        }
        catch (Exception ex)
        {
            logger.Error(loc.Log("log.profileFailed", "*", ex));
        }
    }

    public async Task ProcessAsync(MongoId profileId, CancellationToken cancellationToken)
    {
        if (!_ready)
        {
            return;
        }

        try
        {
            await _lock.WaitAsync(cancellationToken);
            try
            {
                await EvaluateAsync(profileId);
            }
            finally
            {
                _lock.Release();
            }
        }
        catch (OperationCanceledException)
        {
            // request aborted or server shutting down
        }
        catch (Exception ex)
        {
            logger.Error(loc.Log("log.profileFailed", profileId, ex));
        }
    }

    /// <summary>Round end, rank rules, rewards, mails and profile fields. Caller holds the lock.</summary>
    private async Task EvaluateAsync(MongoId profileId)
    {
        if (store.ReadOnly || GetUsableProfile(profileId) is not { } profile)
        {
            return;
        }

        var pmc = profile.CharacterData!.PmcData!;
        var config = Config;
        if (config.IsSharedCohort)
        {
            SyncShared(config);
        }
        else
        {
            LeaveShared(config);
        }

        var isNew = !store.Players.ContainsKey(profileId.ToString());
        var entry = GetEntry(profileId, pmc);
        var before = Snapshot(entry);

        // In a shared cohort ranks and rounds were handled above, for everybody at once.
        if (!config.IsSharedCohort)
        {
            ApplyRules(profileId, entry, pmc, config);
        }

        try
        {
            var profileChanged = false;
            if (config.Rewards.UnlockCustomizations)
            {
                var added = AddUnlocks(profile, entry.MaxRank, config);
                if (added > 0)
                {
                    profileChanged = true;
                    logger.Success(loc.Log("log.unlocked", profileId, added));
                }
            }

            if (entry.PendingMails.Count > 0)
            {
                if (config.Notifications.Mail)
                {
                    foreach (var key in entry.PendingMails)
                    {
                        mailSendService.SendLocalisedSystemMessageToPlayer(profileId, key, null!, null, null);
                        profileChanged = true;
                    }
                }

                entry.PendingMails.Clear();
            }

            profileChanged |= SendItemRewards(profileId, entry, config);

            // Achievements read these fields; a raid end may have replaced them with client values.
            if (entry.MaxRank > 0 && (pmc.LeagueRank != entry.Rank || pmc.LeagueMaxRank != entry.MaxRank))
            {
                pmc.LeagueRank = entry.Rank;
                pmc.LeagueMaxRank = entry.MaxRank;
                profileChanged = true;
            }
            else if (entry.MaxRank == 0 && (pmc.LeagueRank is > 0 || pmc.LeagueMaxRank is > 0))
            {
                pmc.LeagueRank = 0;
                pmc.LeagueMaxRank = 0;
                profileChanged = true;
            }

            if (profileChanged)
            {
                // Not cancellable: mails may already be in the profile.
                await saveServer.SaveProfileAsync(profileId, CancellationToken.None);
            }
        }
        finally
        {
            // Saved even after a failure so that mails already sent are not sent again.
            if (isNew || Snapshot(entry) != before)
            {
                store.Save();
            }
        }
    }

    private static string Snapshot(PlayerProgress entry) => JsonSerializer.Serialize(entry, JsonFileStore.Options);

    private SptProfile? GetUsableProfile(MongoId profileId)
    {
        if (profileId.IsEmpty || !saveServer.ProfileExists(profileId) || saveServer.IsProfileInvalidOrUnloadable(profileId))
        {
            return null;
        }

        var profile = saveServer.GetProfile(profileId);
        return profile.ProfileInfo?.IsWiped != true
            && !string.IsNullOrEmpty(profile.CharacterData?.PmcData?.Info?.Nickname)
                ? profile
                : null;
    }

    private PlayerProgress GetEntry(MongoId profileId, PmcData pmc)
    {
        var id = profileId.ToString();
        var key = $"{id}:{pmc.Info!.RegistrationDate}";
        if (!store.Players.TryGetValue(id, out var entry) || entry.RegistrationKey != key)
        {
            entry = new PlayerProgress { RegistrationKey = key };
            store.Players[id] = entry;
        }

        return entry;
    }

    private void ApplyRules(MongoId profileId, PlayerProgress entry, PmcData pmc, ModConfig config)
    {
        if (!config.IsLeague)
        {
            entry.Round = null;
            var target = config.Mode == ModConfig.ModeInstant ? 7 : MilestoneRank(entry, pmc, config.Milestones);
            if (target > entry.Rank)
            {
                SetRank(profileId, entry, target, config);
            }

            return;
        }

        if (!TryRankUp(profileId, entry, config))
        {
            return;
        }

        if (entry.Round is null)
        {
            entry.Round = NewRound(Now, entry.Rank, config);
        }
        else if (Now >= entry.Round.End)
        {
            FinishRound(profileId, entry, pmc, Now, config);
        }
    }

    /// <summary>The first finished raid gives rank 1. Returns false while the player has no rank.</summary>
    private bool TryRankUp(MongoId profileId, PlayerProgress entry, ModConfig config)
    {
        if (entry.Rank == 0)
        {
            var finished = entry.Counters.Raids + (config.League.CountScavRaids ? entry.Counters.ScavRaids : 0);
            if (finished == 0)
            {
                return false;
            }

            SetRank(profileId, entry, 1, config);
        }

        return true;
    }

    private static long RoundLength(ModConfig config) => Math.Max(60, (long)(config.League.RoundDays * 86400));

    /// <summary>The next round follows the old one, unless that one would be over already (server was off).</summary>
    private static long NextStart(long oldEnd, long now, ModConfig config) =>
        now >= oldEnd && oldEnd + RoundLength(config) > now ? oldEnd : now;

    private Round NewRound(long start, int rank, ModConfig config)
    {
        var seed = Random.Shared.Next();
        return new Round
        {
            Start = start,
            End = start + RoundLength(config),
            Seed = seed,
            Bots = cohorts.CreateBots(seed, rank, config.League),
        };
    }

    private void FinishRound(MongoId profileId, PlayerProgress entry, PmcData pmc, long now, ModConfig config)
    {
        var round = entry.Round!;
        var board = cohorts.Standings(round, Math.Min(now, round.End), pmc.Aid ?? 0, pmc.Info!.Nickname!);
        ApplyResult(profileId, entry, round, board.First(r => r.IsPlayer).Place, board.Count, config);
        entry.Round = NewRound(NextStart(round.End, now, config), entry.Rank, config);
    }

    /// <summary>Promotion or demotion by the player's own rank rules.</summary>
    private void ApplyResult(MongoId profileId, PlayerProgress entry, Round round, int place, int size, ModConfig config)
    {
        var from = entry.Rank;
        var rankIndex = Math.Clamp(from, 1, 7) - 1;

        var frozen = config.League.FreezeInactive && round.Raids == 0 && round.Xp == 0;
        if (!frozen)
        {
            var to = from;
            if (from < 7 && place <= config.League.Promote[rankIndex])
            {
                to++;
            }
            else if (from > 1 && place > size - config.League.Demote[rankIndex])
            {
                to--;
            }

            entry.Rank = to;
            entry.MaxRank = Math.Max(entry.MaxRank, to);
            entry.RankChange = Math.Sign(to - from);
            entry.PlayerNotified = false;
            entry.PendingMails.Add(to > from ? Localization.RankUpKey(to)
                : to < from ? Localization.RankDownKey(to)
                : Localization.StayKey(to));
            AddHistory(entry, from, to, place, round.Xp);
            logger.Info(loc.Log("log.roundEnded", profileId, place, round.Xp, from, to));
        }
    }

    private void SetRank(MongoId profileId, PlayerProgress entry, int rank, ModConfig config)
    {
        var from = entry.Rank;
        if (rank == from)
        {
            return;
        }

        entry.Rank = rank;
        entry.MaxRank = Math.Max(entry.MaxRank, rank);
        // Rank 0 ("no rank", set by hand) has neither a popup nor a mail.
        entry.RankChange = rank == 0 ? 0 : Math.Sign(rank - from);
        entry.PlayerNotified = rank == 0;
        if (rank == 0)
        {
            entry.Round = null;
        }
        else
        {
            entry.PendingMails.Add(rank > from ? Localization.RankUpKey(rank) : Localization.RankDownKey(rank));
        }

        AddHistory(entry, from, rank, null, null);
        logger.Info(loc.Log("log.rankChanged", profileId, from, rank));

        // New opponents of the new rank; the player's own round progress is kept.
        if (entry.Round is { } round && config.IsLeague && !config.IsSharedCohort)
        {
            round.Bots = cohorts.CreateBots(round.Seed, rank, config.League);
        }
    }

    private static void AddHistory(PlayerProgress entry, int from, int to, int? place, long? xp)
    {
        entry.History.Add(new HistoryEntry { Time = Now, From = from, To = to, Place = place, Xp = xp });
        if (entry.History.Count > HistoryLimit)
        {
            entry.History.RemoveRange(0, entry.History.Count - HistoryLimit);
        }
    }

    // ---------- milestones ----------

    private static int MilestoneRank(PlayerProgress entry, PmcData pmc, MilestoneSettings settings)
    {
        var level = pmc.Info?.Level ?? 0;
        for (var rank = 7; rank >= 1; rank--)
        {
            var byLevel = settings.UseLevel && level >= settings.LevelThresholds[rank - 1];
            var requirements = Requirements(entry, pmc, settings.Challenges[rank - 1]);
            // An empty challenge is never met, otherwise it would grant the rank for free.
            var byChallenge = settings.UseChallenges
                && requirements.Count > 0
                && requirements.Values.All(r => r.Current >= r.Target);

            var met = settings.Combine == "all" && settings.UseLevel && settings.UseChallenges
                ? byLevel && byChallenge
                : byLevel || byChallenge;
            if (met)
            {
                return rank;
            }
        }

        return 0;
    }

    private static Dictionary<string, RequirementDto> Requirements(PlayerProgress entry, PmcData pmc, Challenge challenge)
    {
        var counters = entry.Counters;
        var result = new Dictionary<string, RequirementDto>();

        void Add(string key, int? target, int current)
        {
            if (target is { } value)
            {
                result[key] = new RequirementDto(current, value);
            }
        }

        Add("raids", challenge.Raids, counters.Raids);
        Add("survivedRaids", challenge.SurvivedRaids, counters.SurvivedRaids);
        Add("survivalStreak", challenge.SurvivalStreak, counters.BestStreak);
        Add("pmcKills", challenge.PmcKills, counters.PmcKills);
        Add("bossKills", challenge.BossKills, counters.BossKills);
        Add("kills", challenge.Kills, counters.Kills);

        if (challenge.Quests is { Length: > 0 } quests)
        {
            var done = (pmc.Quests ?? [])
                .Where(q => q.Status == QuestStatusEnum.Success)
                .Select(q => q.QId.ToString())
                .ToHashSet();
            result["quests"] = new RequirementDto(quests.Count(done.Contains), quests.Length);
        }

        return result;
    }

    // ---------- rewards ----------

    private int AddUnlocks(SptProfile profile, int maxRank, ModConfig config)
    {
        profile.CustomisationUnlocks ??= [];
        var owned = profile.CustomisationUnlocks.Select(u => u.Id).ToHashSet();
        var added = 0;

        for (var rank = 1; rank <= maxRank; rank++)
        {
            foreach (var reward in catalog.RewardsOf(rank, config.Rewards.IncludeArenaOnly))
            {
                if (reward.Customization is not { } id || !owned.Add(id))
                {
                    continue;
                }

                profile.CustomisationUnlocks.Add(new CustomisationStorage
                {
                    Id = id,
                    Source = CustomisationSource.UNLOCKED_IN_GAME,
                    Type = reward.UnlockType!,
                });
                added++;
            }
        }

        return added;
    }

    private bool SendItemRewards(MongoId profileId, PlayerProgress entry, ModConfig config)
    {
        if (!config.Rewards.SendItemsByMail || entry.MaxRank == 0)
        {
            return false;
        }

        if (config.Compat.LeagueUnlocker == "skipDelivered")
        {
            var delivered = unlocker.WasDelivered(entry.RegistrationKey);
            if (delivered is null)
            {
                return false;
            }

            if (delivered.Value)
            {
                foreach (var rank in Enumerable.Range(1, 7).Except(entry.RewardedRanks).ToList())
                {
                    entry.RewardedRanks.Add(rank);
                }

                entry.RewardedRanks.Sort();
                return false;
            }
        }

        var sent = false;
        for (var rank = 1; rank <= entry.MaxRank; rank++)
        {
            if (entry.RewardedRanks.Contains(rank) || catalog.Ranks.Count == 0)
            {
                continue;
            }

            var items = new List<Item>();
            foreach (var reward in catalog.RewardsOf(rank, config.Rewards.IncludeArenaOnly))
            {
                if (reward.Items is null)
                {
                    continue;
                }

                var copy = cloner.Clone(reward.Items)!.ReplaceIDs().ToList();
                var ids = copy.Select(i => i.Id.ToString()).ToHashSet();

                // Detach roots; the mail service re-parents them to the message stash
                foreach (var root in copy.Where(i => i.ParentId is null || !ids.Contains(i.ParentId)))
                {
                    root.ParentId = null;
                    root.SlotId = null;
                }

                items.AddRange(copy);
            }

            var count = items.Count;
            if (count > 0)
            {
                mailSendService.SendLocalisedSystemMessageToPlayer(
                    profileId, Localization.RewardsKey(rank), items, null, MailStorageSeconds);
                sent = true;
            }

            entry.RewardedRanks.Add(rank);
            logger.Success(loc.Log("log.rewardsDelivered", profileId, rank, count));
        }

        return sent;
    }

    // ---------- raid end ----------

    /// <summary>Called from the patch before the server processes the raid. Never throws.</summary>
    public void RecordRaid(MongoId profileId, EndLocalRaidRequestData? request)
    {
        try
        {
            var results = request?.Results;
            if (!_ready || results?.Profile is null || !_lock.Wait(TimeSpan.FromSeconds(10)))
            {
                return;
            }

            try
            {
                if (store.ReadOnly || GetUsableProfile(profileId) is not { } profile)
                {
                    return;
                }

                var pmc = profile.CharacterData!.PmcData!;
                var config = Config;
                if (config.IsSharedCohort)
                {
                    // A shared round that ran out before this raid must not receive its XP.
                    SyncShared(config);
                }
                else
                {
                    LeaveShared(config);
                }

                Count(profileId, GetEntry(profileId, pmc), pmc, results, config);
                store.Save();
            }
            finally
            {
                _lock.Release();
            }

            // Ranks and rewards are evaluated once the server has finished with the raid.
            _ = Task.Run(async () =>
            {
                await Task.Delay(TimeSpan.FromSeconds(3));
                await ProcessAsync(profileId, CancellationToken.None);
            });
        }
        catch (Exception ex)
        {
            logger.Error(loc.Log("log.raidFailed", profileId, ex));
        }
    }

    private void Count(MongoId profileId, PlayerProgress entry, PmcData pmc, EndRaidResult results, ModConfig config)
    {
        var isScav = string.Equals(results.Profile!.Info?.Side, "Savage", StringComparison.OrdinalIgnoreCase);
        var isTransit = results.IsMapToMapTransfer();
        var stats = results.Profile.Stats?.Eft;
        long xp = Math.Max(0, stats?.TotalSessionExperience ?? 0);
        var victims = stats?.Victims?.Where(v => v is not null).ToList() ?? [];
        var counters = entry.Counters;
        var countsForLeague = !isScav || config.League.CountScavRaids;

        // A round that ran out before this raid must not receive its XP.
        if (config.IsLeague && !config.IsSharedCohort && entry.Round is { } old && Now >= old.End)
        {
            FinishRound(profileId, entry, pmc, Now, config);
        }

        if (isScav)
        {
            if (!isTransit)
            {
                counters.ScavRaids++;
            }
        }
        else
        {
            if (!isTransit)
            {
                counters.Raids++;
                if (results.Result is ExitStatus.SURVIVED or ExitStatus.RUNNER)
                {
                    counters.SurvivedRaids++;
                    counters.CurrentStreak++;
                    counters.BestStreak = Math.Max(counters.BestStreak, counters.CurrentStreak);
                }
                else
                {
                    counters.CurrentStreak = 0;
                }
            }

            foreach (var victim in victims)
            {
                counters.Kills++;
                if (IsPmcVictim(victim))
                {
                    counters.PmcKills++;
                }
                else if (botConfig.Bosses.Contains(victim.Role ?? string.Empty, StringComparer.OrdinalIgnoreCase))
                {
                    counters.BossKills++;
                }
            }
        }

        if (countsForLeague)
        {
            counters.TotalXp += xp;
            if (config.IsLeague)
            {
                if (config.IsSharedCohort)
                {
                    JoinShared(entry, config);
                }

                entry.Round ??= NewRound(Now, Math.Max(1, entry.Rank), config);
                entry.Round.Xp += xp;
                if (!isTransit)
                {
                    entry.Round.Raids++;
                }
            }
        }

        logger.Info(loc.Log("log.raidRecorded", profileId,
            $"{(isScav ? "scav" : "pmc")}, {results.Result}", xp, victims.Count));
    }

    private static bool IsPmcVictim(Victim victim) =>
        string.Equals(victim.Role, "pmcUSEC", StringComparison.OrdinalIgnoreCase)
        || string.Equals(victim.Role, "pmcBEAR", StringComparison.OrdinalIgnoreCase)
        || string.Equals(victim.Side, "Usec", StringComparison.OrdinalIgnoreCase)
        || string.Equals(victim.Side, "Bear", StringComparison.OrdinalIgnoreCase);

    // ---------- queries ----------

    public async Task<StateDto> GetStateAsync(MongoId profileId, CancellationToken cancellationToken)
    {
        await ProcessAsync(profileId, cancellationToken);
        return await LockedAsync(() =>
        {
            if (!store.Players.TryGetValue(profileId.ToString(), out var entry))
            {
                return new StateDto();
            }

            return new StateDto
            {
                Rank = entry.Rank,
                RankChange = entry.RankChange,
                MaxRank = entry.MaxRank,
                PlayerNotified = entry.PlayerNotified,
                RoundEndTime = Config.IsLeague ? entry.Round?.End : null,
            };
        }, cancellationToken);
    }

    public async Task<LeaderboardDto> GetLeaderboardAsync(MongoId profileId, CancellationToken cancellationToken)
    {
        await ProcessAsync(profileId, cancellationToken);
        return await LockedAsync(() =>
            store.Players.TryGetValue(profileId.ToString(), out var entry) && GetUsableProfile(profileId) is { } profile
                ? Leaderboard(profileId, entry, profile.CharacterData!.PmcData!, false)
                : new LeaderboardDto(), cancellationToken);
    }

    public Task AcknowledgeAsync(MongoId profileId, CancellationToken cancellationToken) =>
        LockedAsync(() =>
        {
            if (store.Players.TryGetValue(profileId.ToString(), out var entry))
            {
                entry.PlayerNotified = true;
                entry.RankChange = 0;
                store.Save();
            }

            return true;
        }, cancellationToken);

    public Task<List<PlayerDto>> GetPlayersAsync(CancellationToken cancellationToken) =>
        LockedAsync(() => saveServer.GetProfiles().Keys.ToList()
            .Select(id => GetUsableProfile(id) is { } profile ? Player(id, profile) : null)
            .OfType<PlayerDto>()
            .OrderBy(p => p.Nickname, StringComparer.OrdinalIgnoreCase)
            .ToList(), cancellationToken);

    public Task<PlayerDetailsDto?> GetPlayerAsync(MongoId profileId, CancellationToken cancellationToken) =>
        LockedAsync(() =>
        {
            if (GetUsableProfile(profileId) is not { } profile)
            {
                return null;
            }

            var pmc = profile.CharacterData!.PmcData!;
            var entry = Peek(profileId, pmc);
            var player = Player(profileId, profile);
            var config = Config;

            return new PlayerDetailsDto
            {
                ProfileId = player.ProfileId,
                Nickname = player.Nickname,
                Level = player.Level,
                Side = player.Side,
                Rank = player.Rank,
                MaxRank = player.MaxRank,
                Place = player.Place,
                Score = player.Score,
                RoundEnd = player.RoundEnd,
                Counters = player.Counters,
                RewardedRanks = player.RewardedRanks,
                Leaderboard = Leaderboard(profileId, entry, pmc, true),
                SharedCohort = config.IsSharedCohort,
                History = entry.History.ToList(),
                NextRequirements = config.Mode == ModConfig.ModeMilestones && entry.Rank < 7
                    ? NextRequirements(entry, pmc, config.Milestones)
                    : null,
            };
        }, cancellationToken);

    // ---------- admin actions ----------

    /// <summary>Returns an error message, or null on success.</summary>
    public Task<string?> SetRankAsync(MongoId profileId, int rank, CancellationToken cancellationToken) =>
        AdminAsync(profileId, (entry, _) =>
        {
            var config = Config;
            SetRank(profileId, entry, rank, config);
            if (config.IsSharedCohort)
            {
                RefreshSharedBots(config);
            }

            return null;
        }, cancellationToken);

    /// <summary>In a shared cohort this ends the round of every player.</summary>
    public async Task<string?> EndRoundAsync(MongoId profileId, CancellationToken cancellationToken)
    {
        var error = await AdminAsync(profileId, (entry, pmc) =>
        {
            var config = Config;
            if (config.IsSharedCohort)
            {
                if (store.Shared is null)
                {
                    return "no active round";
                }

                FinishShared(Roster(), Now, config);
                return null;
            }

            if (!config.IsLeague || entry.Round is null)
            {
                return "no active round";
            }

            FinishRound(profileId, entry, pmc, Now, config);
            return null;
        }, cancellationToken);

        if (error is null && Config.IsSharedCohort)
        {
            // Mails and rewards of the other players.
            await ProcessAllAsync(cancellationToken);
        }

        return error;
    }

    public Task<string?> ResetAsync(MongoId profileId, CancellationToken cancellationToken) =>
        LockedAsync<string?>(() =>
        {
            if (store.ReadOnly)
            {
                return "progress.json is damaged, changes are disabled";
            }

            if (!store.Players.Remove(profileId.ToString()))
            {
                return GetUsableProfile(profileId) is null ? "player not found" : null;
            }

            store.Save();
            if (_ready && Config.IsSharedCohort)
            {
                // A bot takes the freed slot.
                SyncShared(Config);
            }

            return null;
        }, cancellationToken);

    private async Task<string?> AdminAsync(
        MongoId profileId,
        Func<PlayerProgress, PmcData, string?> action,
        CancellationToken cancellationToken)
    {
        if (!_ready)
        {
            return "server is still loading";
        }

        await _lock.WaitAsync(cancellationToken);
        try
        {
            if (store.ReadOnly)
            {
                return "progress.json is damaged, changes are disabled";
            }

            if (GetUsableProfile(profileId) is not { } profile)
            {
                return "player not found";
            }

            var pmc = profile.CharacterData!.PmcData!;
            var error = action(GetEntry(profileId, pmc), pmc);
            if (error is null)
            {
                store.Save();
                await EvaluateAsync(profileId);
            }

            return error;
        }
        finally
        {
            _lock.Release();
        }
    }

    private async Task<T> LockedAsync<T>(Func<T> read, CancellationToken cancellationToken)
    {
        await _lock.WaitAsync(cancellationToken);
        try
        {
            return read();
        }
        finally
        {
            _lock.Release();
        }
    }

    /// <summary>Stored entry of the current character, or an empty one; does not modify the store.</summary>
    private PlayerProgress Peek(MongoId profileId, PmcData pmc) =>
        store.Players.TryGetValue(profileId.ToString(), out var entry)
        && entry.RegistrationKey == $"{profileId}:{pmc.Info!.RegistrationDate}"
            ? entry
            : new PlayerProgress();

    private PlayerDto Player(MongoId profileId, SptProfile profile)
    {
        var pmc = profile.CharacterData!.PmcData!;
        var entry = Peek(profileId, pmc);
        var round = Config.IsLeague ? entry.Round : null;
        var me = Board(profileId, entry, pmc)?.FirstOrDefault(r => r.ProfileId == profileId.ToString());
        if (me is null)
        {
            round = null;
        }

        return new PlayerDto
        {
            ProfileId = profileId.ToString(),
            Nickname = pmc.Info!.Nickname!,
            Level = pmc.Info.Level ?? 0,
            Side = pmc.Info.Side ?? string.Empty,
            Rank = entry.Rank,
            MaxRank = entry.MaxRank,
            Place = me?.Place,
            Score = me?.Score,
            RoundEnd = round?.End,
            Counters = entry.Counters,
            RewardedRanks = entry.RewardedRanks.ToList(),
        };
    }

    /// <summary>Current cohort board of the player, or null when they are in no round.</summary>
    private List<Standing>? Board(MongoId profileId, PlayerProgress entry, PmcData pmc)
    {
        var config = Config;
        if (!config.IsLeague || entry.Round is not { } round)
        {
            return null;
        }

        if (config.IsSharedCohort)
        {
            return entry.Rank > 0 && store.Shared is { } shared && IsMember(round, shared)
                ? SharedStandings(shared, Members(Roster(false), shared), Now)
                : null;
        }

        return cohorts.Standings(round, Now, pmc.Aid ?? 0, pmc.Info!.Nickname!, profileId.ToString());
    }

    /// <param name="panel">Mark real players; the game response stays as the client knows it.</param>
    private LeaderboardDto Leaderboard(MongoId profileId, PlayerProgress entry, PmcData pmc, bool panel)
    {
        var config = Config;
        if (Board(profileId, entry, pmc) is not { } board)
        {
            return new LeaderboardDto();
        }

        var id = profileId.ToString();
        var index = Math.Clamp(entry.Rank, 1, 7) - 1;
        var promote = entry.Rank < 7 ? Math.Min(config.League.Promote[index], board.Count) : 0;
        var demote = entry.Rank > 1 ? Math.Min(config.League.Demote[index], board.Count - promote) : 0;

        return new LeaderboardDto
        {
            RoundEndTime = entry.Round!.End,
            PromoteCount = promote,
            DemoteCount = demote,
            NotChangedCount = board.Count - promote - demote,
            CohortSize = board.Count,
            Rating = board
                .Select(r => new RatingDto
                {
                    Place = r.Place,
                    Aid = r.Aid,
                    Nickname = r.Nickname,
                    Score = r.Score,
                    IsPlayer = panel && r.IsPlayer ? true : null,
                    IsYou = panel && r.ProfileId == id ? true : null,
                })
                .ToList(),
        };
    }

    private static Dictionary<string, RequirementDto> NextRequirements(
        PlayerProgress entry, PmcData pmc, MilestoneSettings settings)
    {
        var next = Math.Clamp(entry.Rank + 1, 1, 7) - 1;
        var result = settings.UseChallenges
            ? Requirements(entry, pmc, settings.Challenges[next])
            : new Dictionary<string, RequirementDto>();
        if (settings.UseLevel)
        {
            result["level"] = new RequirementDto(pmc.Info?.Level ?? 0, settings.LevelThresholds[next]);
        }

        return result;
    }
}
