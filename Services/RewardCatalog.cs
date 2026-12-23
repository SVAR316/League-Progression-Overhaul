using SPTarkov.Common.Models.Logging;
using SPTarkov.DI.Annotations;
using SPTarkov.Server.Core.Models.Common;
using SPTarkov.Server.Core.Models.Eft.Common.Tables;
using SPTarkov.Server.Core.Models.Spt.Tables;
using SPTarkov.Server.Core.Services.Locales;

namespace LeagueProgressionOverhaul.Services;

/// <summary>A reward is either a customization unlock (Customization + UnlockType) or a set of items.</summary>
public sealed record CatalogReward(
    string Id,
    string Type,
    MongoId? Customization,
    string? UnlockType,
    List<Item>? Items,
    bool ArenaOnly);

public sealed record CatalogRank(int Rank, string Image, List<CatalogReward> Rewards);

[Injectable(InjectionType.Singleton)]
public class RewardCatalog(
    ISptLogger<RewardCatalog> logger,
    TemplateTable templateTable,
    LocaleService localeService,
    Localization loc)
{
    public IReadOnlyList<CatalogRank> Ranks { get; private set; } = [];

    public void Load()
    {
        var ranks = new List<CatalogRank>();
        var index = 0;
        foreach (var rank in templateTable.LeagueRanks ?? [])
        {
            index++;
            if (rank is null)
            {
                continue;
            }

            // league_rank_<group>_<n>_<rankId>
            var parts = (rank.Name ?? string.Empty).Split('_');
            var number = parts.Length >= 2 && int.TryParse(parts[^2], out var n) ? n : index;
            if (number is < 1 or > 7)
            {
                continue;
            }

            var rewards = new List<CatalogReward>();
            foreach (var entry in rank.Rewards ?? [])
            {
                if (entry?.Reward is { } reward && Read(reward) is { } parsed)
                {
                    rewards.Add(parsed);
                }
            }

            ranks.Add(new CatalogRank(number, rank.Picture ?? string.Empty, rewards));
        }

        Ranks = ranks.OrderBy(r => r.Rank).ToList();
    }

    public IEnumerable<CatalogReward> RewardsOf(int rank, bool includeArenaOnly) =>
        Ranks.Where(r => r.Rank == rank).SelectMany(r => r.Rewards).Where(r => includeArenaOnly || !r.ArenaOnly);

    public string ItemName(string lang, string id)
    {
        try
        {
            if (localeService.GetLocaleDb(lang).TryGetValue($"{id} Name", out var name) && name.Length > 0)
            {
                return name;
            }
        }
        catch (Exception ex)
        {
            logger.Debug($"{Localization.Prefix}No locale '{lang}': {ex.Message}");
        }

        return MongoId.IsValidMongoId(id) && templateTable.Customization.TryGetValue(new MongoId(id), out var custom)
            ? custom.Name ?? id
            : id;
    }

    private CatalogReward? Read(Reward reward)
    {
        var type = reward.Type?.ToString() ?? string.Empty;
        var arenaOnly = reward.AvailableInGameEditions is { Count: > 0 } editions
            && editions.All(e => e.Equals("arena", StringComparison.OrdinalIgnoreCase));

        if (type == "CustomizationDirect")
        {
            if (reward.Target is not null && MongoId.IsValidMongoId(reward.Target))
            {
                var id = new MongoId(reward.Target);
                if (GetUnlockType(id) is { } unlockType)
                {
                    return new CatalogReward(reward.Id.ToString(), type, id, unlockType, null, arenaOnly);
                }
            }
        }
        else if (reward.Items is { Count: > 0 } items && items.All(i => templateTable.Items.ContainsKey(i.Template)))
        {
            return new CatalogReward(reward.Id.ToString(), type, null, null, items, arenaOnly);
        }

        logger.Warning(loc.Log("log.invalidReward", reward.Id));
        return null;
    }

    private string? GetUnlockType(MongoId id)
    {
        if (!templateTable.Customization.TryGetValue(id, out var item))
        {
            return null;
        }

        return (string?)item.Parent switch
        {
            CustomisationTypeId.UPPER or CustomisationTypeId.LOWER or CustomisationTypeId.SUITS => CustomisationType.SUITE,
            CustomisationTypeId.DOG_TAGS => CustomisationType.DOG_TAG,
            CustomisationTypeId.HEAD => CustomisationType.HEAD,
            CustomisationTypeId.VOICE => CustomisationType.VOICE,
            CustomisationTypeId.GESTURES => CustomisationType.GESTURE,
            CustomisationTypeId.ENVIRONMENT_UI => CustomisationType.ENVIRONMENT,
            CustomisationTypeId.WALL => CustomisationType.WALL,
            CustomisationTypeId.FLOOR => CustomisationType.FLOOR,
            CustomisationTypeId.CEILING => CustomisationType.CEILING,
            CustomisationTypeId.LIGHT => CustomisationType.LIGHT,
            CustomisationTypeId.SHOOTING_RANGE_MARK => CustomisationType.SHOOTING_RANGE_MARK,
            CustomisationTypeId.MANNEQUIN_POSE => CustomisationType.MANNEQUIN_POSE,
            _ => null,
        };
    }
}
