using System;
using EFT;
using EFT.UI;
using HarmonyLib;

namespace LeagueProgressionOverhaul.Client.Patches
{
    /// <summary>
    /// The client only loads and shows leagues in PvP Season. GameModeDescriptor.IsSeasonal is inlined
    /// by IL2CPP, so patching the getter does nothing: instead the mode field itself reads PvpSeason
    /// for the duration of the league methods only, and is restored right after. Async methods are
    /// covered up to their first await.
    /// </summary>
    internal static class LeagueModePatches
    {
        public static void Apply(Harmony harmony)
        {
            // Fetches league state and leaderboard when the main menu opens.
            Patch(harmony, typeof(MainMenuShowOperation), nameof(MainMenuShowOperation.UpdateSeasonsLeaguesInfo), nameof(MenuPrefix));

            // Leagues screen.
            Patch(harmony, typeof(SeasonsLeaguesTab), nameof(SeasonsLeaguesTab.Show), nameof(ScreenPrefix));
            Patch(harmony, typeof(SeasonsLeaderboardTab), nameof(SeasonsLeaderboardTab.Show), nameof(ScreenPrefix));
            Patch(harmony, typeof(SeasonsLeaderboardTab), nameof(SeasonsLeaderboardTab.ShowAsync), nameof(ScreenPrefix));
            Patch(harmony, typeof(SeasonsLeaderboardTab), nameof(SeasonsLeaderboardTab.ShowSync), nameof(ScreenPrefix));

            // Diagnostics only: tells why the tab is still disabled.
            try
            {
                harmony.Patch(
                    AccessTools.Method(typeof(SeasonsLeaderboardTab), nameof(SeasonsLeaderboardTab.ShowDisabledState)),
                    postfix: new HarmonyMethod(typeof(LeagueModePatches), nameof(DisabledPostfix)));
            }
            catch (Exception ex)
            {
                Plugin.Logger.LogWarning($"Diagnostic patch skipped: {ex.Message}");
            }
        }

        private static void Patch(Harmony harmony, Type type, string method, string prefix)
        {
            var name = $"{type.Name}.{method}";
            try
            {
                var target = AccessTools.Method(type, method);
                if (target == null)
                {
                    Plugin.Logger.LogWarning($"Method not found, skipped: {name}");
                    return;
                }

                harmony.Patch(
                    target,
                    prefix: new HarmonyMethod(typeof(LeagueModePatches), prefix),
                    finalizer: new HarmonyMethod(typeof(LeagueModePatches), nameof(Restore)));
                Plugin.Logger.LogInfo($"Patched {name}");
            }
            catch (Exception ex)
            {
                Plugin.Logger.LogWarning($"Failed to patch {name}: {ex.Message}");
            }
        }

        private static void MenuPrefix(MainMenuShowOperation __instance, out GameModeDescriptor __state)
        {
            __state = null;
            try
            {
                __state = Spoof(__instance._session);
            }
            catch (Exception ex)
            {
                Plugin.Logger.LogWarning($"League mode override failed: {ex.Message}");
            }
        }

        private static void ScreenPrefix(SeasonsHubScreen.SeasonsHubScreenController context, out GameModeDescriptor __state)
        {
            __state = null;
            try
            {
                __state = Spoof(context?.Session);
            }
            catch (Exception ex)
            {
                Plugin.Logger.LogWarning($"League mode override failed: {ex.Message}");
            }
        }

        /// <summary>Returns the descriptor to restore, or null when nothing was changed (not PvE, or nested call).</summary>
        private static GameModeDescriptor Spoof(IEftSession session)
        {
            var descriptor = session?.TryCast<EftClientBackendSession>()?.GameModeDescriptor;
            if (descriptor == null || descriptor._GameMode_k__BackingField != EGameMode.Pve)
            {
                return null;
            }

            descriptor._GameMode_k__BackingField = EGameMode.PvpSeason;
            return descriptor;
        }

        private static void Restore(GameModeDescriptor __state)
        {
            if (__state != null)
            {
                __state._GameMode_k__BackingField = EGameMode.Pve;
            }
        }

        private static void DisabledPostfix(string reason)
        {
            Plugin.Logger.LogWarning($"Leaderboard disabled by the game: {reason}");
        }
    }
}
