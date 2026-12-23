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

            var players = JsonSerializer.Deserialize<Dictionary<string, PlayerProgress>>(
                File.ReadAllText(_path), JsonFileStore.Options) ?? throw new InvalidDataException("empty");
            if (players.Values.Any(p => p?.Counters is null || p.RewardedRanks is null || p.History is null
                    || p.PendingMails is null))
            {
                throw new InvalidDataException("null entry");
            }

            Players = players;
        }
        catch (Exception ex)
        {
            ReadOnly = true;
            logger.Error(loc.Log("log.progressDamaged", _path, ex.Message));
        }
    }

    public void Save()
    {
        if (ReadOnly || _path.Length == 0)
        {
            return;
        }

        try
        {
            JsonFileStore.WriteAtomic(_path, Players);
        }
        catch (Exception ex)
        {
            logger.Error(loc.Log("log.progressSaveFailed", _path, ex.Message));
        }
    }
}
