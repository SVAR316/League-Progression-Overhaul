using System.Text.Json;
using LeagueProgressionOverhaul.Config;
using LeagueProgressionOverhaul.Services;
using LeagueProgressionOverhaul.Util;
using Microsoft.AspNetCore.Mvc;
using SPTarkov.Server.Core.Models.Common;

namespace LeagueProgressionOverhaul.Web.Controllers;

[ApiController]
[Route("leagueprogression/api")]
public class LeagueController(
    ConfigManager configManager,
    LeagueService service,
    RewardCatalog catalog,
    Localization loc) : ControllerBase
{
    private static JsonResult Json(object? value) => new(value, JsonFileStore.Options);

    private static JsonResult Error(int status, string message) =>
        new(new { error = message }, JsonFileStore.Options) { StatusCode = status };

    private static JsonResult Result(string? error) =>
        error is null ? Json(new { ok = true }) : Error(error == "player not found" ? 404 : 400, error);

    [HttpGet("status")]
    public async Task<IActionResult> Status(CancellationToken cancellationToken) => Json(new
    {
        version = ModMetadata.AssemblyVersion,
        mode = configManager.Current.Mode,
        leaguesScreen = service.LeaguesScreenEnabled,
        leagueUnlockerDetected = service.UnlockerDetected,
        playersCount = (await service.GetPlayersAsync(cancellationToken)).Count,
        serverTime = DateTimeOffset.UtcNow.ToUnixTimeSeconds(),
    });

    [HttpGet("players")]
    public async Task<IActionResult> Players(CancellationToken cancellationToken) =>
        Json(await service.GetPlayersAsync(cancellationToken));

    [HttpGet("players/{id}")]
    public async Task<IActionResult> Player(string id, CancellationToken cancellationToken)
    {
        var player = MongoId.IsValidMongoId(id)
            ? await service.GetPlayerAsync(new MongoId(id), cancellationToken)
            : null;
        return player is null ? Error(404, "player not found") : Json(player);
    }

    [HttpPost("players/{id}/rank")]
    public async Task<IActionResult> SetRank(string id, [FromBody] JsonElement body, CancellationToken cancellationToken)
    {
        if (!MongoId.IsValidMongoId(id))
        {
            return Error(404, "player not found");
        }

        if (body.ValueKind != JsonValueKind.Object
            || !body.TryGetProperty("rank", out var value)
            || value.ValueKind != JsonValueKind.Number
            || !value.TryGetInt32(out var rank)
            || rank is < 0 or > 7)
        {
            return Error(400, "rank must be 0..7");
        }

        return Result(await service.SetRankAsync(new MongoId(id), rank, cancellationToken));
    }

    [HttpPost("players/{id}/reset")]
    public async Task<IActionResult> Reset(string id, CancellationToken cancellationToken) =>
        MongoId.IsValidMongoId(id)
            ? Result(await service.ResetAsync(new MongoId(id), cancellationToken))
            : Error(404, "player not found");

    [HttpPost("players/{id}/round/end")]
    public async Task<IActionResult> EndRound(string id, CancellationToken cancellationToken) =>
        MongoId.IsValidMongoId(id)
            ? Result(await service.EndRoundAsync(new MongoId(id), cancellationToken))
            : Error(404, "player not found");

    [HttpGet("ranks")]
    public IActionResult Ranks()
    {
        var includeArena = configManager.Current.Rewards.IncludeArenaOnly;
        return Json(catalog.Ranks.Select(rank => new
        {
            rank = rank.Rank,
            name = new { en = loc.RankName("en", rank.Rank), ru = loc.RankName("ru", rank.Rank), zh = loc.RankName("ch", rank.Rank) },
            image = rank.Image,
            rewards = catalog.RewardsOf(rank.Rank, includeArena).Select(reward =>
            {
                var target = reward.Customization?.ToString();
                var tpl = reward.Items?[0].Template.ToString();
                var key = target ?? tpl!;
                return new
                {
                    id = reward.Id,
                    type = reward.Type,
                    target,
                    tpl,
                    name = new { en = catalog.ItemName("en", key), ru = catalog.ItemName("ru", key), zh = catalog.ItemName("ch", key) },
                };
            }).ToList(),
        }).ToList());
    }

    [HttpGet("config")]
    public IActionResult GetConfig() => Json(configManager.Current);

    [HttpPost("config")]
    public async Task<IActionResult> SaveConfig([FromBody] JsonElement body, CancellationToken cancellationToken)
    {
        if (!configManager.TrySave(body, out var error))
        {
            return Error(400, error);
        }

        var restartClient = await service.OnConfigChangedAsync(cancellationToken);
        return restartClient
            ? Json(new { ok = true, warning = "Restart the game client to apply the Leagues screen setting." })
            : Json(new { ok = true });
    }
}
