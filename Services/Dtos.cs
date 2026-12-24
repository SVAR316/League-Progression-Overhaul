using System.Text.Json.Serialization;
using LeagueProgressionOverhaul.Progress;

namespace LeagueProgressionOverhaul.Services;

// Names are spelled out: game responses go through SPT's serializer, not ours.

public sealed record StateDto
{
    [JsonPropertyName("rank")] public int Rank { get; init; }
    [JsonPropertyName("rankChange")] public int RankChange { get; init; }
    [JsonPropertyName("maxRank")] public int MaxRank { get; init; }
    [JsonPropertyName("playerNotified")] public bool PlayerNotified { get; init; } = true;
    [JsonPropertyName("hasRewards")] public bool HasRewards { get; init; }
    [JsonPropertyName("roundEndTime")] public long? RoundEndTime { get; init; }
}

public sealed record LeaderboardDto
{
    [JsonPropertyName("roundEndTime")] public long? RoundEndTime { get; init; }
    [JsonPropertyName("promoteCount")] public int PromoteCount { get; init; }
    [JsonPropertyName("demoteCount")] public int DemoteCount { get; init; }
    [JsonPropertyName("notChangedCount")] public int NotChangedCount { get; init; }
    [JsonPropertyName("cohortSize")] public int CohortSize { get; init; }
    [JsonPropertyName("rating")] public List<RatingDto> Rating { get; init; } = [];
}

public sealed record RatingDto
{
    [JsonPropertyName("place")] public int Place { get; init; }
    [JsonPropertyName("aid")] public long Aid { get; init; }
    [JsonPropertyName("nickname")] public string Nickname { get; init; } = string.Empty;
    [JsonPropertyName("selectedGameVersion")] public int SelectedGameVersion { get; init; } // EMemberCategory.Default
    [JsonPropertyName("prestigeLevel")] public int PrestigeLevel { get; init; }
    [JsonPropertyName("prestigeGameMode")] public int PrestigeGameMode { get; init; } = 1; // EGameMode.Pve
    [JsonPropertyName("score")] public long Score { get; init; }

    // Panel only.
    [JsonPropertyName("isPlayer"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public bool? IsPlayer { get; init; }

    [JsonPropertyName("isYou"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public bool? IsYou { get; init; }
}

public record PlayerDto
{
    public string ProfileId { get; init; } = string.Empty;
    public string Nickname { get; init; } = string.Empty;
    public int Level { get; init; }
    public string Side { get; init; } = string.Empty;
    public int Rank { get; init; }
    public int MaxRank { get; init; }
    public int? Place { get; init; }
    public long? Score { get; init; }
    public long? RoundEnd { get; init; }
    public Counters Counters { get; init; } = new();
    public List<int> RewardedRanks { get; init; } = [];
}

public sealed record RequirementDto(long Current, long Target);

public sealed record PlayerDetailsDto : PlayerDto
{
    public LeaderboardDto Leaderboard { get; init; } = new();
    public bool SharedCohort { get; init; }
    public List<HistoryEntry> History { get; init; } = [];

    /// <summary>Milestones mode only: requirement key to progress towards the next rank.</summary>
    public Dictionary<string, RequirementDto>? NextRequirements { get; init; }
}
