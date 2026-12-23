using LeagueProgressionOverhaul.Services;
using SPTarkov.DI.Annotations;
using SPTarkov.Server.Core.DI;

namespace LeagueProgressionOverhaul.Entry;

/// <summary>Round ends, milestone checks and new profiles.</summary>
[Injectable(InjectionType.Singleton, TypePriority = OnUpdateOrder.HealthCallbacks + 110)]
public class LeagueUpdate(LeagueService service) : IOnUpdate
{
    private static readonly TimeSpan Interval = TimeSpan.FromSeconds(30);
    private DateTime _lastRun = DateTime.UtcNow;

    public async Task<bool> OnUpdateAsync(long secondsSinceLastRun, CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        if (now - _lastRun < Interval)
        {
            return false;
        }

        _lastRun = now;
        await service.ProcessAllAsync(cancellationToken);
        return true;
    }
}
