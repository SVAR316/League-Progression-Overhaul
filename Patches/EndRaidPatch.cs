using System.Reflection;
using LeagueProgressionOverhaul.Services;
using SPTarkov.Reflection.Patching;
using SPTarkov.Server.Core.Models.Common;
using SPTarkov.Server.Core.Models.Eft.Match;
using SPTarkov.Server.Core.Services.InRaid;

namespace LeagueProgressionOverhaul.Patches;

/// <summary>Reads the raid results before the server processes them.</summary>
public class EndRaidPatch : AbstractPatch
{
    internal static LeagueService? Service;

    protected override MethodBase GetTargetMethod()
    {
        return typeof(LocationLifecycleService).GetMethod(
            nameof(LocationLifecycleService.EndLocalRaidAsync),
            BindingFlags.Instance | BindingFlags.Public)!;
    }

    [PatchPrefix]
    public static void Prefix(MongoId sessionId, EndLocalRaidRequestData request)
    {
        // RecordRaid catches and logs everything.
        Service?.RecordRaid(sessionId, request);
    }
}
