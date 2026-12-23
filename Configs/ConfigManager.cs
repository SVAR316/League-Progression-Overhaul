using System.Text.Json;
using LeagueProgressionOverhaul.Util;
using SPTarkov.Common.Models.Logging;
using SPTarkov.DI.Annotations;

namespace LeagueProgressionOverhaul.Config;

/// <summary>Holds the live config; a successful load or save swaps the whole object.</summary>
[Injectable(InjectionType.Singleton)]
public class ConfigManager(ISptLogger<ConfigManager> logger, Localization loc)
{
    private readonly object _sync = new();
    private volatile ModConfig _current = new();
    private string _path = string.Empty;

    public ModConfig Current => _current;

    public void Load(string modFolder)
    {
        _path = Path.Combine(modFolder, "config", "config.json");
        try
        {
            if (!File.Exists(_path))
            {
                logger.Warning(loc.Log("log.configMissing"));
                return;
            }

            var config = JsonSerializer.Deserialize<ModConfig>(File.ReadAllText(_path), JsonFileStore.Options)
                ?? throw new InvalidDataException("empty");
            if (config.Validate() is { } error)
            {
                throw new InvalidDataException(error);
            }

            _current = config;
        }
        catch (Exception ex)
        {
            logger.Error(loc.Log("log.configInvalid", ex.Message));
        }
    }

    public bool TrySave(JsonElement body, out string error)
    {
        error = string.Empty;
        try
        {
            var config = body.Deserialize<ModConfig>(JsonFileStore.Options);
            if (config is null)
            {
                error = "empty config";
                return false;
            }

            if (config.Validate() is { } invalid)
            {
                error = invalid;
                logger.Warning(loc.Log("log.configInvalid", invalid));
                return false;
            }

            lock (_sync)
            {
                JsonFileStore.WriteAtomic(_path, config);
                _current = config;
            }

            logger.Info(loc.Log("log.configSaved"));
            return true;
        }
        catch (Exception ex)
        {
            error = ex.Message;
            logger.Error(loc.Log("log.configInvalid", ex.Message));
            return false;
        }
    }
}
