// Spire Advisor Link: a READ-ONLY bridge between Slay the Spire 2 and the Spire Run Advisor.
//
// It answers GET requests from this PC only (localhost) with the current game state: your hand,
// energy, enemies and their intents, rewards, shops, events and the map. It has no way to play,
// click or change anything: there are no POST handlers, no input, and no Harmony patches.
//
// The state-reading code (McpMod.StateBuilder.cs, McpMod.MultiplayerState.cs, McpMod.Helpers.cs)
// comes from STS2MCP by Yikun Ji (Kunologist), MIT licence (see LICENSE), with the two places
// that clicked buttons (opening chests and the Fake Merchant) removed.

using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Net;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading;
using System.Threading.Tasks;
using Godot;
using MegaCrit.Sts2.Core.Modding;
using MegaCrit.Sts2.Core.Multiplayer.Game;

namespace SpireAdvisorLink;

[ModInitializer("Initialize")]
public static partial class McpMod
{
    public const string Version = "1.0.0";
    public const int Port = 15527; // STS2MCP uses 15526; both can be installed side by side

    private static HttpListener? _listener;
    private static readonly ConcurrentQueue<Action> _mainThreadQueue = new();
    internal static readonly JsonSerializerOptions _jsonOptions = new()
    {
        WriteIndented = false,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
        PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
    };

    public static void Initialize()
    {
        try
        {
            var tree = (SceneTree)Engine.GetMainLoop();
            tree.Connect(SceneTree.SignalName.ProcessFrame, Callable.From(ProcessMainThreadQueue));
            _listener = new HttpListener();
            _listener.Prefixes.Add($"http://127.0.0.1:{Port}/");
            _listener.Prefixes.Add($"http://localhost:{Port}/");
            _listener.Start();
            new Thread(ServerLoop) { IsBackground = true, Name = "SpireAdvisorLink" }.Start();
            GD.Print($"[Spire Advisor Link] v{Version} (read-only) listening on http://127.0.0.1:{Port}/");
        }
        catch (Exception ex)
        {
            // Never let the bridge break the game: just report and stay off.
            GD.PrintErr($"[Spire Advisor Link] Not started: {ex.Message}");
        }
    }

    private static void ProcessMainThreadQueue()
    {
        int n = 0;
        while (n++ < 4 && _mainThreadQueue.TryDequeue(out var action))
        {
            try { action(); }
            catch (Exception ex) { GD.PrintErr($"[Spire Advisor Link] {ex.GetType().Name}: {ex.Message}"); }
        }
    }

    internal static Task<T> RunOnMainThread<T>(Func<T> func)
    {
        var tcs = new TaskCompletionSource<T>(TaskCreationOptions.RunContinuationsAsynchronously);
        _mainThreadQueue.Enqueue(() =>
        {
            try { tcs.SetResult(func()); }
            catch (Exception ex) { tcs.SetException(ex); }
        });
        return tcs.Task;
    }

    private static void ServerLoop()
    {
        while (_listener?.IsListening == true)
        {
            try
            {
                var context = _listener.GetContext();
                ThreadPool.QueueUserWorkItem(_ => HandleRequest(context));
            }
            catch (HttpListenerException) { break; }
            catch (ObjectDisposedException) { break; }
        }
    }

    private static bool IsMultiplayerRun()
    {
        try
        {
            return MegaCrit.Sts2.Core.Runs.RunManager.Instance.IsInProgress
                && MegaCrit.Sts2.Core.Runs.RunManager.Instance.NetService.Type.IsMultiplayer();
        }
        catch { return false; }
    }

    private static void HandleRequest(HttpListenerContext context)
    {
        var request = context.Request;
        var response = context.Response;
        try
        {
            // Only this PC, only reading.
            if (!IPAddress.IsLoopback(request.RemoteEndPoint.Address)) { SendError(response, 403, "Local only"); return; }
            if (request.HttpMethod != "GET") { SendError(response, 405, "Spire Advisor Link is read-only"); return; }

            string path = request.Url?.AbsolutePath ?? "/";
            if (path == "/")
            {
                SendJson(response, new Dictionary<string, object?> { ["name"] = "Spire Advisor Link", ["version"] = Version, ["read_only"] = true, ["status"] = "ok" });
                return;
            }
            Func<Dictionary<string, object?>>? build = path switch
            {
                "/api/v1/singleplayer" => IsMultiplayerRun() ? null : BuildGameState,
                "/api/v1/multiplayer" => IsMultiplayerRun() ? BuildMultiplayerGameState : null,
                _ => null
            };
            if (build == null)
            {
                if (path == "/api/v1/singleplayer") SendError(response, 409, "Multiplayer run is active. Use /api/v1/multiplayer instead.");
                else if (path == "/api/v1/multiplayer") SendError(response, 409, "Not in a multiplayer run.");
                else SendError(response, 404, "Not found");
                return;
            }
            var task = RunOnMainThread(build);
            if (!task.Wait(TimeSpan.FromSeconds(3))) { SendError(response, 503, "The game is busy"); return; }
            SendJson(response, task.Result);
        }
        catch (Exception ex)
        {
            // A game update may rename things this reads: report "unavailable", never crash the game.
            try { SendError(response, 500, $"Unavailable: {ex.GetBaseException().Message}"); } catch { }
        }
    }
}
