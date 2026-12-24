using System.Text.Json;
using LeagueProgressionOverhaul.Util;
using SPTarkov.Common.Models.Logging;
using SPTarkov.DI.Annotations;

namespace LeagueProgressionOverhaul.Progress;

/// <summary>data/progress.json. Not thread safe: every caller holds the league service lock.</summary>
[Injectable(InjectionType.Singleton)]
public class ProgressStore(ISptLogger<ProgressStore> logger, Localization loc)
{
    private string _path = string.Empty;

    public Dictionary<string, PlayerProgress> Players { get; private set; } = [];

    /// <summary>Null unless a shared cohort round is running.</summary>
    public SharedRound? Shared { get; set; }

    /// <summary>Set when the file exists but cannot be read; it must not be overwritten then.</summary>
    public bool ReadOnly { get; private set; }

    public void Load(string modFolder)
    {
        _path = Path.Combine(modFolder, "data", "progress.json");
        try
        {
            if (!File.Exists(_path))
            {
                return;
            }

            var text = File.ReadAllText(_path);
            var root = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(text, JsonFileStore.Options)
                ?? throw new InvalidDataException("empty");

            // Profile ids are hex, so a "players" key can only be the wrapper.
            var file = root.ContainsKey("players")
                ? JsonSerializer.Deserialize<ProgressFile>(text, JsonFileStore.Options)!
                : new ProgressFile
                {
                    Players = JsonSerializer.Deserialize<Dictionary<string, PlayerProgress>>(text, JsonFileStore.Options)!,
                };
            var players = file.Players ?? throw new InvalidDataException("no players");
            if (file.SharedRound is { } shared && (shared.Bots is null || shared.Bots.Any(b => b is null)))
            {
                throw new InvalidDataException("bad shared round");
            }

            if (players.Values.Any(p => p?.Counters is null || p.RewardedRanks is null || p.History is null
                    || p.PendingMails is null))
            {
                throw new InvalidDataException("null entry");
            }

            Players = players;
            Shared = file.SharedRound;
        }
        catch (Exception ex)
        {
            ReadOnly = true;
            logger.Error(loc.Log("log.progressDamaged", _path, ex.Message));
        }
    }

    /// <summary>Serialized content, to detect changes.</summary>
    public string Snapshot() => JsonSerializer.Serialize(Content(), JsonFileStore.Options);

    private object Content() => Shared is null ? Players : new ProgressFile { SharedRound = Shared, Players = Players };

    public void Save()
    {
        if (ReadOnly || _path.Length == 0)
        {
            return;
        }

        try
        {
            JsonFileStore.WriteAtomic(_path, Content());
        }
        catch (Exception ex)
        {
            logger.Error(loc.Log("log.progressSaveFailed", _path, ex.Message));
        }
    }
}
