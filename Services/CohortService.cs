using LeagueProgressionOverhaul.Config;
using LeagueProgressionOverhaul.Progress;
using SPTarkov.DI.Annotations;
using SPTarkov.Server.Core.Models.Spt.Tables;

namespace LeagueProgressionOverhaul.Services;

public sealed record Standing(int Place, long Aid, string Nickname, long Score, bool IsPlayer);

/// <summary>Simulated cohort opponents.</summary>
[Injectable(InjectionType.Singleton)]
public class CohortService(BotTable botTable)
{
    private List<string>? _names;

    public List<Bot> CreateBots(int seed, int rank, LeagueSettings settings)
    {
        var random = new Random(seed);
        var range = settings.BotXp[Math.Clamp(rank, 1, 7) - 1];
        var names = Names().ToArray();
        random.Shuffle(names);

        var bots = new List<Bot>(Math.Max(0, settings.CohortSize - 1));
        for (var i = 0; i < settings.CohortSize - 1; i++)
        {
            bots.Add(new Bot
            {
                Name = names[i % names.Length],
                TargetXp = (int)random.NextInt64(range[0], (long)range[1] + 1),
                Exp = 0.7 + random.NextDouble() * 0.7,
            });
        }

        return bots;
    }

    /// <summary>Board at the given time, best first; the player wins ties.</summary>
    public static List<Standing> Standings(Round round, long now, long playerAid, string nickname)
    {
        var fraction = round.End > round.Start
            ? Math.Clamp((now - round.Start) / (double)(round.End - round.Start), 0, 1)
            : 1;

        var rows = round.Bots
            .Select((bot, i) => new Standing(0, BotAid(round.Seed, i), bot.Name,
                (long)Math.Round(bot.TargetXp * Math.Pow(fraction, bot.Exp)), false))
            .Append(new Standing(0, playerAid, nickname, round.Xp, true));

        return rows
            .OrderByDescending(r => r.Score)
            .ThenByDescending(r => r.IsPlayer)
            .ThenBy(r => r.Aid)
            .Select((r, i) => r with { Place = i + 1 })
            .ToList();
    }

    private static long BotAid(int seed, int index) =>
        1_000_000 + (long)(((uint)seed * 2654435761u + (uint)index * 7919u) % 9_000_000u);

    private List<string> Names()
    {
        if (_names is not null)
        {
            return _names;
        }

        var names = new[] { "usec", "bear" }
            .SelectMany(side => botTable.Types.TryGetValue(side, out var type) ? type?.FirstNames ?? [] : [])
            .Where(n => !string.IsNullOrWhiteSpace(n))
            .Distinct()
            .ToList();

        return _names = names.Count > 0 ? names : ["PMC"];
    }
}
