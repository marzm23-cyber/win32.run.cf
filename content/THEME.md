# The skin (look and names)

Everything that carries a brand or a logo lives in `static/theme/`. To change a part, replace the file with one of your own with the same name and a similar shape. All of these are plain placeholders made for this site.

| Part | File | Size it was made at |
| --- | --- | --- |
| Desktop picture | `static/theme/wallpaper.jpg` | 1920 x 1200 |
| Start button | `static/theme/start-button.png` | 128 x 39 |
| Small logo (shut-down panel, About) | `static/theme/mark.png` | 256 x 256 |
| Big logo on the shut-down screen | `static/theme/logo.png` | 851 x 500 |
| Wide logo | `static/theme/logo-horizontal.png` | 1000 x 198 |
| Opening screen picture | `static/theme/loading.jpg` | 571 x 349 |
| Small line at the bottom of the opening screen | `static/theme/loading-brand.jpg` | 170 x 34 |
| Program icons | `static/theme/icons/` (browser, player, notes, flash, viewer and the file icons) | 100 to 512 px square |

Program names ("Browser", "Player", "Notes", "Flash") are set in `src/lib/system.js`, `src/routes/xp/start_menu.svelte` and the program files in `src/routes/xp/programs/`. The page title is in `src/app.html`.

## Still from the original (your call, not changed)
- The sounds in `static/audio/` (start-up and shut-down). You asked to keep the start-up sound.
- The window frames, taskbar and system icons (My Computer, folders, Recycle Bin, cursors). They come with the original XP-style code.
- Minesweeper (a game with Microsoft's name and icon).
- The Start menu's Log Off / Turn Off Computer wording.
