using LeagueProgressionOverhaul.Patches;
using LeagueProgressionOverhaul.Services;
using SPTarkov.Common.Models.Logging;
using SPTarkov.DI.Annotations;
using SPTarkov.Server.Core.DI;

namespace LeagueProgressionOverhaul.Entry;

/// <summary>Runs after the database and the profiles are loaded.</summary>
[Injectable(TypePriority = OnLoadOrder.PostLoad + 1)]
public class LeagueLoad(ISptLogger<LeagueLoad> logger, LeagueService service, Localization loc) : IOnLoad
{
    public async Task OnLoadAsync(CancellationToken cancellationToken)
    {
        try
        {
            await service.InitializeAsync(cancellationToken);
        }
        catch (Exception ex)
        {
            logger.Error(loc.Log("log.profileFailed", "*", ex));
        }

        try
        {
            EndRaidPatch.Service = service;
            new EndRaidPatch().Enable();
        }
        catch (Exception ex)
        {
            logger.Error(loc.Log("log.patchFailed", ex.Message));
        }
    }
}
