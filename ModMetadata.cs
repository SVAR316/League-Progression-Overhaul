using SPTarkov.Server.Core.Models.Spt.Mod;
using SPTarkov.Server.Web;

namespace LeagueProgressionOverhaul;

public record ModMetadata : IModMetadata, IModBlazorMetadata
{
    // Keep the version a plain literal (the Forge check reads it from IL) and in step with the csproj.
    public const string AssemblyVersion = "1.0.0";

    public string ModGuid { get; init; } = "com.zloymolodoy.leagueprogression";
    public string Name { get; init; } = "LeagueProgressionOverhaul";
    public string Author { get; init; } = "zloymolodoy";
    public List<string>? Contributors { get; init; }
    public SemanticVersioning.Version Version { get; init; } = new("1.0.0");
    public SemanticVersioning.Range SptVersion { get; init; } = new("~5.0.0");
    public bool HasPrepatcher { get; init; }
    public List<string>? Incompatibilities { get; init; }
    public Dictionary<string, SemanticVersioning.Range>? ModDependencies { get; init; }
    public string? Url { get; init; } = "https://github.com/SVAR316/League-Progression-Overhaul";
    public string License { get; init; } = "MIT";

    public string? WWWRootUrl { get; init; } = "leagueprogression";
    public string? HomePage { get; init; } = "/leagueprogression/app.html";
    public string? HomePageDescription { get; init; } = "League ranks, weekly rounds and rank rewards.";
}
