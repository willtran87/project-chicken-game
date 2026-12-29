# Chicken League for Windows

A small Electron app around the packaged game. It opens full screen, needs no connection and keeps farms as files.

```powershell
python design/build-pages.py
node desktop/build.cjs
node tests/desktop.cjs
```

The build uses the newest Electron already on this computer (`%LOCALAPPDATA%\electron\Cache`), or one you name with `--electron`. It downloads nothing. The result is `desktop/dist/Chicken League/`.

| File | What it does |
|---|---|
| `main.js` | The window, the game's files, and a block on all network traffic |
| `preload.js` | The only bridge between the page and the computer |
| `files.js` | Farms as files. Each write replaces the whole file or leaves the old one |
| `steam.js` | Achievements and the controller's real type. The game runs the same without Steam |
| `steam/app_build.vdf` | Upload settings for Steam, with your own numbers to fill in |

Farms are in `%APPDATA%\Chicken League\saves`. Set `CHICKEN_LEAGUE_HOME` to keep them somewhere else.

**F11** or **Alt+Enter** switches full screen. `--windowed` starts in a window and `--dev` turns on the developer tools.

The Steam page, settings and pictures are in [design/store](../design/store/STEAM.md).
