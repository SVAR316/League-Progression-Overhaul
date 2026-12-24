using System.Text.Json.Serialization;
using SPTarkov.Server.Core.Models.Common;

namespace LeagueProgressionOverhaul.Config;

public sealed class ModConfig
{
    public const string ModeLeague = "league";
    public const string ModeMilestones = "milestones";
    public const string ModeInstant = "instant";

    public string Mode { get; set; } = ModeLeague;
    public bool EnableLeaguesScreen { get; set; } = true;
    public LeagueSettings League { get; set; } = new();
    public MilestoneSettings Milestones { get; set; } = new();
    public RewardSettings Rewards { get; set; } = new();
    public NotificationSettings Notifications { get; set; } = new();
    public CompatSettings Compat { get; set; } = new();

    [JsonIgnore]
    public bool IsLeague => Mode == ModeLeague;

    [JsonIgnore]
    public bool IsSharedCohort => IsLeague && League.SharedCohort;

    /// <summary>Returns the first problem found, or null when the config is usable.</summary>
    public string? Validate()
    {
        if (Mode is not (ModeLeague or ModeMilestones or ModeInstant))
        {
            return $"mode must be {ModeLeague}, {ModeMilestones} or {ModeInstant}";
        }

        if (League is null || Milestones is null || Rewards is null || Notifications is null || Compat is null)
        {
            return "a section is null";
        }

        if (!double.IsFinite(League.RoundDays) || League.RoundDays <= 0 || League.RoundDays > 3650)
        {
            return "league.roundDays must be in (0, 3650]";
        }

        if (League.CohortSize is < 1 or > 500)
        {
            return "league.cohortSize must be 1..500";
        }

        if (!Seven(League.Promote) || !Seven(League.Demote))
        {
            return "league.promote and league.demote need 7 numbers >= 0";
        }

        if (League.BotXp is not { Length: 7 }
            || League.BotXp.Any(r => r is not { Length: 2 } || r[0] < 0 || r[1] < r[0]))
        {
            return "league.botXp needs 7 [min, max] pairs with 0 <= min <= max";
        }

        if (Milestones.Combine is not ("any" or "all"))
        {
            return "milestones.combine must be any or all";
        }

        if (!Seven(Milestones.LevelThresholds))
        {
            return "milestones.levelThresholds needs 7 numbers >= 0";
        }

        if (Milestones.Challenges is not { Length: 7 } || Milestones.Challenges.Any(c => c is null || !c.IsValid()))
        {
            return "milestones.challenges needs 7 objects with numbers >= 0 and valid quest ids";
        }

        return Compat.LeagueUnlocker is "skipDelivered" or "ignore"
            ? null
            : "compat.leagueUnlocker must be skipDelivered or ignore";
    }

    private static bool Seven(int[]? values) => values is { Length: 7 } && values.All(v => v >= 0);
}

public sealed class LeagueSettings
{
    public double RoundDays { get; set; } = 7;
    public int CohortSize { get; set; } = 50;
    public bool SharedCohort { get; set; } = true;
    public bool CountScavRaids { get; set; }
    public bool FreezeInactive { get; set; } = true;
    public int[] Promote { get; set; } = [25, 25, 25, 25, 20, 20, 0];
    public int[] Demote { get; set; } = [0, 10, 10, 10, 10, 10, 10];

    public int[][] BotXp { get; set; } =
    [
        [2000, 25000], [5000, 40000], [10000, 60000], [15000, 80000],
        [20000, 110000], [30000, 150000], [40000, 200000],
    ];
}

public sealed class MilestoneSettings
{
    public string Combine { get; set; } = "any";
    public bool UseLevel { get; set; } = true;
    public bool UseChallenges { get; set; } = true;
    public int[] LevelThresholds { get; set; } = [5, 15, 25, 35, 45, 55, 65];

    public Challenge[] Challenges { get; set; } =
    [
        new() { Raids = 5 },
        new() { SurvivedRaids = 10, PmcKills = 10 },
        new() { SurvivalStreak = 3, PmcKills = 30 },
        new() { SurvivalStreak = 5, BossKills = 1 },
        new() { SurvivalStreak = 7, BossKills = 5, PmcKills = 100 },
        new() { SurvivalStreak = 10, BossKills = 15 },
        new() { SurvivalStreak = 15, BossKills = 30, PmcKills = 300 },
    ];
}

/// <summary>Every listed key must be met. A typo in a key is rejected rather than silently ignored.</summary>
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed class Challenge
{
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? Raids { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? SurvivedRaids { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? SurvivalStreak { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? PmcKills { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? BossKills { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? Kills { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string[]? Quests { get; set; }

    public bool IsValid() =>
        new[] { Raids, SurvivedRaids, SurvivalStreak, PmcKills, BossKills, Kills }.All(v => v is null or >= 0)
        && (Quests is null || Quests.All(q => q is not null && MongoId.IsValidMongoId(q)));
}

public sealed class RewardSettings
{
    public bool IncludeArenaOnly { get; set; } = true;
    public bool UnlockCustomizations { get; set; } = true;
    public bool SendItemsByMail { get; set; } = true;
}

public sealed class NotificationSettings
{
    public bool Mail { get; set; } = true;
}

public sealed class CompatSettings
{
    public string LeagueUnlocker { get; set; } = "skipDelivered";
}
