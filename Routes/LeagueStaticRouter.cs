using System.Collections.Concurrent;
using LeagueProgressionOverhaul.Services;
using SPTarkov.Common.Models.Logging;
using SPTarkov.DI.Annotations;
using SPTarkov.Server.Core.DI;
using SPTarkov.Server.Core.Models.Common;
using SPTarkov.Server.Core.Models.Eft.Common;
using SPTarkov.Server.Core.Utils;

namespace LeagueProgressionOverhaul.Routes;

/// <summary>League routes the SPT server does not implement; /client/leagues/ranks stays vanilla.</summary>
[Injectable]
public class LeagueStaticRouter(JsonUtil jsonUtil, LeagueRoutes routes) : StaticRouter(jsonUtil,
[
    new RouteAction<EmptyRequestData>(LeagueRoutes.State,
        async (url, _, sessionId, _, ct) => await routes.StateAsync(url, sessionId, ct)),
    new RouteAction<EmptyRequestData>(LeagueRoutes.Leaderboard,
        async (url, _, sessionId, _, ct) => await routes.LeaderboardAsync(url, sessionId, ct)),
    new RouteAction<EmptyRequestData>(LeagueRoutes.Acknowledge,
        async (url, _, sessionId, _, ct) => await routes.AcknowledgeAsync(url, sessionId, ct)),
]);

[Injectable(InjectionType.Singleton)]
public class LeagueRoutes(
    ISptLogger<LeagueRoutes> logger,
    Localization loc,
    LeagueService service,
    HttpResponseUtil http)
{
    public const string State = "/client/leagues/state";
    public const string Leaderboard = "/client/leagues/leaderboard";
    public const string Acknowledge = "/client/leagues/acknowledge";

    private readonly ConcurrentDictionary<string, bool> _seen = new();

    public async ValueTask<string> StateAsync(string url, MongoId sessionId, CancellationToken cancellationToken)
    {
        Trace(State, sessionId);
        try
        {
            return http.GetBody(await service.GetStateAsync(sessionId, cancellationToken));
        }
        catch (Exception ex)
        {
            logger.Error(loc.Log("log.routeFailed", url, ex));
            return http.GetBody(new StateDto());
        }
    }

    public async ValueTask<string> LeaderboardAsync(string url, MongoId sessionId, CancellationToken cancellationToken)
    {
        Trace(Leaderboard, sessionId);
        try
        {
            return http.GetBody(await service.GetLeaderboardAsync(sessionId, cancellationToken));
        }
        catch (Exception ex)
        {
            logger.Error(loc.Log("log.routeFailed", url, ex));
            return http.GetBody(new LeaderboardDto());
        }
    }

    public async ValueTask<string> AcknowledgeAsync(string url, MongoId sessionId, CancellationToken cancellationToken)
    {
        Trace(Acknowledge, sessionId);
        try
        {
            await service.AcknowledgeAsync(sessionId, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.Error(loc.Log("log.routeFailed", url, ex));
        }

        return http.NullResponse();
    }

    private void Trace(string route, MongoId sessionId)
    {
        var text = loc.Log("log.route", route, sessionId);
        if (_seen.TryAdd(route, true))
        {
            logger.Info(text);
        }
        else
        {
            logger.Debug(text);
        }
    }
}
