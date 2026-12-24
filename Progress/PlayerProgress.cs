namespace LeagueProgressionOverhaul.Progress;

public sealed class PlayerProgress
{
    /// <summary>"profileId:RegistrationDate"; a mismatch means the character was wiped or re-created.</summary>
    public string RegistrationKey { get; set; } = string.Empty;

    public int Rank { get; set; }
    public int MaxRank { get; set; }
    public int RankChange { get; set; }
    public bool PlayerNotified { get; set; } = true;
    public List<int> RewardedRanks { get; set; } = [];
    public Counters Counters { get; set; } = new();
    public Round? Round { get; set; }
    public List<HistoryEntry> History { get; set; } = [];

    /// <summary>Locale keys of rank mails not sent yet.</summary>
    public List<string> PendingMails { get; set; } = [];
}

public sealed class Counters
{
    public int Raids { get; set; }
    public int SurvivedRaids { get; set; }
    public int CurrentStreak { get; set; }
    public int BestStreak { get; set; }
    public int PmcKills { get; set; }
    public int BossKills { get; set; }
    public int Kills { get; set; }
    public int ScavRaids { get; set; }
    public long TotalXp { get; set; }
}

public sealed class Round
{
    public long Start { get; set; }
    public long End { get; set; }
    public int Seed { get; set; }
    public long Xp { get; set; }
    public int Raids { get; set; }
    public List<Bot> Bots { get; set; } = [];
}

/// <summary>
/// The cohort of all real players. A player belongs to it while their Round has the same Seed and Start;
/// that Round keeps their XP and raids, and no bots.
/// </summary>
public sealed class SharedRound
{
    public long Start { get; set; }
    public long End { get; set; }
    public int Seed { get; set; }

    /// <summary>Rank whose botXp range new bots use.</summary>
    public int BotRank { get; set; } = 1;

    public List<Bot> Bots { get; set; } = [];
}

/// <summary>progress.json when there is a shared round; otherwise the file is the Players dictionary alone.</summary>
public sealed class ProgressFile
{
    public SharedRound? SharedRound { get; set; }
    public Dictionary<string, PlayerProgress> Players { get; set; } = [];
}

public sealed class Bot
{
    public string Name { get; set; } = string.Empty;
    public int TargetXp { get; set; }
    public double Exp { get; set; } = 1;
}

public sealed class HistoryEntry
{
    public long Time { get; set; }
    public int From { get; set; }
    public int To { get; set; }
    public int? Place { get; set; }
    public long? Xp { get; set; }
}
