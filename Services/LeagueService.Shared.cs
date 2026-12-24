using LeagueProgressionOverhaul.Config;
using LeagueProgressionOverhaul.Progress;
using SPTarkov.Server.Core.Models.Common;
using SPTarkov.Server.Core.Models.Eft.Common;

namespace LeagueProgressionOverhaul.Services;

/// <summary>One cohort for all real players. Every method here expects the caller to hold the lock.</summary>
public partial class LeagueService
{
    private sealed record Participant(MongoId ProfileId, PmcData Pmc, PlayerProgress Entry);

    /// <summary>All usable profiles, whatever their rank.</summary>
    /// <param name="create">False for queries: the store is not modified.</param>
    private List<Participant> Roster(bool create = true)
    {
        var roster = new List<Participant>();
        foreach (var profileId in saveServer.GetProfiles().Keys.ToList())
        {
            if (GetUsableProfile(profileId) is not { } profile)
            {
                continue;
            }

            var pmc = profile.CharacterData!.PmcData!;
            roster.Add(new Participant(profileId, pmc, create ? GetEntry(profileId, pmc) : Peek(profileId, pmc)));
        }

        return roster;
    }

    private static bool IsMember(Round? round, SharedRound shared) =>
        round is not null && round.Seed == shared.Seed && round.Start == shared.Start;

    private static List<Participant> Members(List<Participant> roster, SharedRound shared) =>
        roster.Where(p => p.Entry.Rank > 0 && IsMember(p.Entry.Round, shared)).ToList();

    private List<Standing> SharedStandings(SharedRound shared, List<Participant> members, long now) =>
        cohorts.Standings(shared.Bots, shared.Seed, shared.Start, shared.End, now, members
            .Select(p => new Member(p.ProfileId.ToString(), p.Pmc.Aid ?? 0, p.Pmc.Info!.Nickname!, p.Entry.Round!.Xp))
            .ToList());

    private static Round Membership(SharedRound shared, long xp = 0, int raids = 0) =>
        new() { Start = shared.Start, End = shared.End, Seed = shared.Seed, Xp = xp, Raids = raids };

    private static int MedianRank(IEnumerable<Participant> participants)
    {
        var ranks = participants.Select(p => p.Entry.Rank).Where(r => r > 0).Order().ToList();
        return ranks.Count == 0 ? 1 : (ranks[(ranks.Count - 1) / 2] + ranks[ranks.Count / 2]) / 2;
    }

    /// <summary>Ranks of newcomers, the shared round itself, its members, its bots and its end.</summary>
    private void SyncShared(ModConfig config)
    {
        if (store.ReadOnly)
        {
            return;
        }

        var before = store.Snapshot();
        var roster = Roster();
        foreach (var player in roster)
        {
            TryRankUp(player.ProfileId, player.Entry, config);
        }

        if (store.Shared is null && roster.Any(p => p.Entry.Rank > 0 || p.Entry.Round is not null))
        {
            CreateShared(roster, config);
        }

        if (store.Shared is { } running)
        {
            // Over already: whoever was not in it does not take part in its result.
            if (Now >= running.End)
            {
                ResizeBots(running, Members(roster, running).Count, config);
                FinishShared(roster, Now, config);
            }

            if (store.Shared is { } shared)
            {
                foreach (var player in roster.Where(p => p.Entry.Rank > 0 && !IsMember(p.Entry.Round, shared)))
                {
                    player.Entry.Round = Membership(shared);
                }

                ResizeBots(shared, Members(roster, shared).Count, config);
            }
        }

        if (store.Snapshot() != before)
        {
            store.Save();
        }
    }

    /// <summary>
    /// First shared round. Private rounds are carried over: the one ending last gives the times and the seed
    /// (hence the bot names), each player keeps the XP and raids of their own.
    /// </summary>
    private void CreateShared(List<Participant> roster, ModConfig config)
    {
        var latest = roster.Select(p => p.Entry.Round).OfType<Round>().MaxBy(r => r.End);
        var now = Now;
        var shared = new SharedRound
        {
            Start = latest?.Start ?? now,
            End = latest?.End ?? now + RoundLength(config),
            Seed = latest?.Seed ?? Random.Shared.Next(),
            BotRank = MedianRank(roster),
        };

        foreach (var player in roster)
        {
            if (player.Entry.Round is { } old)
            {
                player.Entry.Round = Membership(shared, old.Xp, old.Raids);
            }
        }

        store.Shared = shared;
    }

    /// <summary>Puts a player's raid XP into the shared round, creating the round if needed.</summary>
    private void JoinShared(PlayerProgress entry, ModConfig config)
    {
        // Gives the newcomer rank 1 and creates or joins the round.
        SyncShared(config);

        // Still without a rank (a map transit in the first raid): the XP waits in the round.
        if (store.Shared is null)
        {
            var now = Now;
            store.Shared = new SharedRound { Start = now, End = now + RoundLength(config), Seed = Random.Shared.Next() };
        }

        if (!IsMember(entry.Round, store.Shared))
        {
            entry.Round = Membership(store.Shared);
        }
    }

    /// <summary>Fills the slots real players leave free. Remaining bots are not changed.</summary>
    private void ResizeBots(SharedRound shared, int players, ModConfig config)
    {
        var count = Math.Max(0, config.League.CohortSize - players);
        if (shared.Bots.Count > count)
        {
            shared.Bots.RemoveRange(count, shared.Bots.Count - count);
        }
        else if (shared.Bots.Count < count)
        {
            shared.Bots.AddRange(cohorts.CreateBots(shared.Seed, shared.BotRank, config.League, count)
                .Skip(shared.Bots.Count));
        }
    }

    /// <summary>After a rank was set by hand: new opponents if the median rank moved.</summary>
    private void RefreshSharedBots(ModConfig config)
    {
        if (store.Shared is not { } shared)
        {
            return;
        }

        var median = MedianRank(Roster());
        if (median != shared.BotRank)
        {
            shared.BotRank = median;
            shared.Bots = cohorts.CreateBots(shared.Seed, median, config.League, shared.Bots.Count);
        }
    }

    /// <summary>One final board, every member moved by the rules of their own rank, then the next round.</summary>
    private void FinishShared(List<Participant> roster, long now, ModConfig config)
    {
        var old = store.Shared!;
        var members = Members(roster, old);
        var board = SharedStandings(old, members, Math.Min(now, old.End));
        foreach (var player in members)
        {
            var id = player.ProfileId.ToString();
            ApplyResult(player.ProfileId, player.Entry, player.Entry.Round!,
                board.First(r => r.ProfileId == id).Place, board.Count, config);
        }

        foreach (var entry in store.Players.Values)
        {
            entry.Round = null;
        }

        var players = roster.Where(p => p.Entry.Rank > 0).ToList();
        if (players.Count == 0)
        {
            store.Shared = null;
            return;
        }

        var start = NextStart(old.End, now, config);
        var next = new SharedRound
        {
            Start = start,
            End = start + RoundLength(config),
            Seed = Random.Shared.Next(),
            BotRank = MedianRank(players),
        };
        foreach (var player in players)
        {
            player.Entry.Round = Membership(next);
        }

        ResizeBots(next, players.Count, config);
        store.Shared = next;
    }

    /// <summary>The option or the mode was switched off: members get a private cohort, the shared round is dropped.</summary>
    private void LeaveShared(ModConfig config)
    {
        if (store.ReadOnly || store.Shared is not { } shared)
        {
            return;
        }

        foreach (var entry in store.Players.Values)
        {
            if (!config.IsLeague || !IsMember(entry.Round, shared))
            {
                entry.Round = null;
            }
            else
            {
                entry.Round!.Bots = cohorts.CreateBots(shared.Seed, entry.Rank, config.League);
            }
        }

        store.Shared = null;
        store.Save();
    }
}
