using LeagueProgressionOverhaul.Config;
using LeagueProgressionOverhaul.Progress;
using SPTarkov.DI.Annotations;
using SPTarkov.Server.Core.Models.Spt.Tables;

namespace LeagueProgressionOverhaul.Services;

public sealed record Standing(int Place, long Aid, string Nickname, long Score, bool IsPlayer, string? ProfileId = null);

/// <summary>A real player of a cohort.</summary>
public sealed record Member(string ProfileId, long Aid, string Nickname, long Xp);

/// <summary>Simulated cohort opponents.</summary>
[Injectable(InjectionType.Singleton)]
public class CohortService(BotTable botTable)
{
    /// <summary>Mod author; present in every simulated cohort.</summary>
    public const string AuthorNickname = "ZloyMolodoy";
    private const string Placeholder = "PMC";

    private List<string>? _names;

    /// <summary>
    /// The first n bots are the same for any count, so a list can grow or shrink without changing the rest.
    /// </summary>
    public List<Bot> CreateBots(int seed, int rank, LeagueSettings settings, int? count = null)
    {
        var total = Math.Max(0, count ?? settings.CohortSize - 1);
        var random = new Random(seed);
        var range = settings.BotXp[Math.Clamp(rank, 1, 7) - 1];
        var names = Names().ToArray();
        random.Shuffle(names);

        var bots = new List<Bot>(total);
        for (var i = 0; i < total; i++)
        {
            bots.Add(new Bot
            {
                Name = i == 0 ? AuthorNickname : names[(i - 1) % names.Length],
                TargetXp = (int)random.NextInt64(range[0], (long)range[1] + 1),
                Exp = 0.7 + random.NextDouble() * 0.7,
            });
        }

        return bots;
    }

    /// <summary>Board of a private round at the given time.</summary>
    public List<Standing> Standings(Round round, long now, long playerAid, string nickname, string profileId = "") =>
        Standings(round.Bots, round.Seed, round.Start, round.End, now, [new Member(profileId, playerAid, nickname, round.Xp)]);

    /// <summary>Board at the given time, best first; real players win ties.</summary>
    public List<Standing> Standings(
        List<Bot> bots, int seed, long start, long end, long now, IReadOnlyList<Member> members)
    {
        EnsureNames(bots, seed);

        var fraction = end > start ? Math.Clamp((now - start) / (double)(end - start), 0, 1) : 1;
        var authorPlays = members.Any(m => string.Equals(m.Nickname, AuthorNickname, StringComparison.OrdinalIgnoreCase));

        var rows = bots
            .Select((bot, i) => new Standing(0, BotAid(seed, i), DisplayName(bot.Name, i, authorPlays),
                (long)Math.Round(bot.TargetXp * Math.Pow(fraction, bot.Exp)), false))
            .Concat(members.Select(m => new Standing(0, m.Aid, m.Nickname, m.Xp, true, m.ProfileId)));

        return rows
            .OrderByDescending(r => r.Score)
            .ThenByDescending(r => r.IsPlayer)
            .ThenBy(r => r.Aid)
            .Select((r, i) => r with { Place = i + 1 })
            .ToList();
    }

    /// <summary>Gives real names to bots of rounds created before the name lists were found.</summary>
    private void EnsureNames(List<Bot> bots, int seed)
    {
        if (bots.Count == 0 || bots.All(b => b.Name != Placeholder && !string.IsNullOrWhiteSpace(b.Name)))
        {
            return;
        }

        var names = Names().ToArray();
        if (names.Length == 1 && names[0] == Placeholder)
        {
            return;
        }

        new Random(seed).Shuffle(names);
        for (var i = 0; i < bots.Count; i++)
        {
            bots[i].Name = i == 0 ? AuthorNickname : names[(i - 1) % names.Length];
        }
    }

    /// <summary>The author plays as themself: their bot double gets another name.</summary>
    private string DisplayName(string name, int index, bool authorPlays)
    {
        if (!authorPlays || !string.Equals(name, AuthorNickname, StringComparison.OrdinalIgnoreCase))
        {
            return name;
        }

        var names = Names();
        return names[(index + 7) % names.Count];
    }

    private static long BotAid(int seed, int index) =>
        1_000_000 + (long)(((uint)seed * 2654435761u + (uint)index * 7919u) % 9_000_000u);

    private List<string> Names()
    {
        if (_names is not null)
        {
            return _names;
        }

        var names = new[] { "pmcusec", "pmcbear", "usec", "bear" }
            .SelectMany(side => botTable.Types.TryGetValue(side, out var type) ? type?.FirstNames ?? [] : [])
            .Where(n => !string.IsNullOrWhiteSpace(n))
            .Distinct()
            .ToList();

        names.RemoveAll(n => string.Equals(n, AuthorNickname, StringComparison.OrdinalIgnoreCase));
        return _names = names.Count > 0 ? names : [Placeholder];
    }
}
