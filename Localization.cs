using System.Text.Json;
using SPTarkov.Common.Models.Logging;
using SPTarkov.DI.Annotations;
using SPTarkov.Server.Core.Models.Spt.Tables;
using SPTarkov.Server.Core.Services.Locales;
using Path = System.IO.Path;

namespace LeagueProgressionOverhaul;

/// <summary>
///     Texts from &lt;mod&gt;/locales/&lt;lang&gt;.json. Server log follows the server locale; mail texts are injected
///     into every game locale so each player reads them in the client language. Fallback is English.
/// </summary>
[Injectable(InjectionType.Singleton)]
public class Localization(ISptLogger<Localization> logger, LocaleTable localeTable, LocaleService localeService)
{
    public const string Prefix = "[LeagueProgression] ";
    private const string Fallback = "en";

    private readonly Dictionary<string, Dictionary<string, string>> _texts = new(StringComparer.OrdinalIgnoreCase);
    private string _serverLocale = Fallback;

    public static string RankUpKey(int rank) => $"lpo_rankup_{rank}";

    public static string RankDownKey(int rank) => $"lpo_rankdown_{rank}";

    public static string StayKey(int rank) => $"lpo_stay_{rank}";

    public static string RewardsKey(int rank) => $"lpo_rewards_{rank}";

    public void Load(string modFolder)
    {
        var dir = Path.Combine(modFolder, "locales");
        if (Directory.Exists(dir))
        {
            foreach (var file in Directory.GetFiles(dir, "*.json"))
            {
                try
                {
                    var table = JsonSerializer.Deserialize<Dictionary<string, string>>(File.ReadAllText(file));
                    if (table is not null)
                    {
                        _texts[Path.GetFileNameWithoutExtension(file)] = table;
                    }
                }
                catch (Exception ex)
                {
                    logger.Error($"{Prefix}Cannot read locale file {file}: {ex.Message}");
                }
            }
        }

        try
        {
            _serverLocale = Alias(localeService.GetDesiredServerLocale() ?? Fallback);
        }
        catch
        {
            _serverLocale = Fallback;
        }

        RegisterMailTexts();
    }

    /// <summary>The game code for Simplified Chinese is "ch".</summary>
    private static string Alias(string lang) =>
        lang.ToLowerInvariant() is "zh" or "zh-cn" or "cn" ? "ch" : lang;

    /// <summary>Prefixed text in the server locale.</summary>
    public string Log(string key, params object?[] args) => Prefix + Format(_serverLocale, key, args);

    public string RankName(string lang, int rank) => Lookup(lang, $"rank.{rank}") ?? rank.ToString();

    private string Format(string lang, string key, params object?[] args)
    {
        var text = Lookup(lang, key) ?? key;
        try
        {
            return args.Length == 0 ? text : string.Format(text, args);
        }
        catch (FormatException)
        {
            return text;
        }
    }

    private string? Lookup(string lang, string key)
    {
        if (_texts.TryGetValue(lang, out var table) && table.TryGetValue(key, out var text))
        {
            return text;
        }

        // "es-es" -> "es"
        var dash = lang.IndexOf('-');
        if (dash > 0 && _texts.TryGetValue(lang[..dash], out table) && table.TryGetValue(key, out text))
        {
            return text;
        }

        return _texts.TryGetValue(Fallback, out table) && table.TryGetValue(key, out text) ? text : null;
    }

    private void RegisterMailTexts()
    {
        if (localeTable.Global is null)
        {
            return;
        }

        foreach (var (lang, lazy) in localeTable.Global)
        {
            var entries = new Dictionary<string, string>();
            for (var rank = 1; rank <= 7; rank++)
            {
                var name = RankName(lang, rank);
                entries[RankUpKey(rank)] = Format(lang, "mail.rankup", name);
                entries[RankDownKey(rank)] = Format(lang, "mail.rankdown", name);
                entries[StayKey(rank)] = Format(lang, "mail.stay", name);
                entries[RewardsKey(rank)] = Format(lang, "mail.rewards", name);
            }

            lazy.AddTransformer(table =>
            {
                if (table is not null)
                {
                    foreach (var (key, value) in entries)
                    {
                        table[key] = value;
                    }
                }

                return table!;
            });
        }
    }
}
