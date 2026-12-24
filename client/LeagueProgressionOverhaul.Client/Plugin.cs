using System;
using BepInEx;
using BepInEx.Configuration;
using BepInEx.Logging;
using BepInEx.Unity.IL2CPP;
using HarmonyLib;
using LeagueProgressionOverhaul.Client.Patches;

namespace LeagueProgressionOverhaul.Client
{
    [BepInPlugin(PluginGuid, PluginName, PluginVersion)]
    public class Plugin : BasePlugin
    {
        public const string PluginGuid = "com.zloymolodoy.leagueprogression.client";
        public const string PluginName = "League Progression Overhaul Client";
        public const string PluginVersion = "1.0.0";

        internal static ManualLogSource Logger;

        public override void Load()
        {
            Logger = Log;

            var enabled = Config.Bind(
                "Leagues",
                "EnableLeaderboardPatch",
                true,
                "Make the Leagues leaderboard work in PvE mode (restart required)");

            if (!enabled.Value)
            {
                Logger.LogInfo("Leaderboard patch disabled in config");
                return;
            }

            try
            {
                LeagueModePatches.Apply(new Harmony(PluginGuid));
            }
            catch (Exception ex)
            {
                Logger.LogError($"Failed to apply patches: {ex}");
            }
        }
    }
}
