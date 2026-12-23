using System.Text.Json;
using SPTarkov.Common.Models.Logging;
using SPTarkov.DI.Annotations;

namespace LeagueProgressionOverhaul.Services;

[Injectable(InjectionType.Singleton)]
public class LeagueUnlockerCompat(ISptLogger<LeagueUnlockerCompat> logger, Localization loc)
{
    private string _deliveredPath = string.Empty;
    private DateTime _readStamp;
    private HashSet<string> _delivered = [];

    public bool Detected { get; private set; }

    public void Detect(string modFolder, string policy)
    {
        try
        {
            var other = Path.Combine(Path.GetDirectoryName(Path.TrimEndingDirectorySeparator(modFolder))!, "LeagueUnlocker");
            _deliveredPath = Path.Combine(other, "data", "delivered.json");
            Detected = Directory.Exists(other)
                || AppDomain.CurrentDomain.GetAssemblies().Any(a => a.GetName().Name == "LeagueUnlocker");

            if (Detected)
            {
                logger.Warning(loc.Log("log.unlockerDetected", policy));
            }
        }
        catch (Exception ex)
        {
            logger.Error(loc.Log("log.unlockerReadFailed", "LeagueUnlocker", ex.Message));
        }
    }

    /// <summary>
    ///     Whether LeagueUnlocker already mailed the items to "profileId:RegistrationDate".
    ///     Null when its data exists but cannot be read (do not send anything then).
    /// </summary>
    public bool? WasDelivered(string key)
    {
        if (!Detected)
        {
            return false;
        }

        try
        {
            if (!File.Exists(_deliveredPath))
            {
                return false;
            }

            var stamp = File.GetLastWriteTimeUtc(_deliveredPath);
            if (stamp != _readStamp)
            {
                _delivered = JsonSerializer.Deserialize<HashSet<string>>(File.ReadAllText(_deliveredPath)) ?? [];
                _readStamp = stamp;
            }

            return _delivered.Contains(key);
        }
        catch (Exception ex)
        {
            logger.Error(loc.Log("log.unlockerReadFailed", _deliveredPath, ex.Message));
            return null;
        }
    }
}
