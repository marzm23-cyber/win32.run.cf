# Player code notice

The layout and style rules in `player.css` (grid sizes, menu bar, tab buttons, silver body gradient,
playlist pane proportions) are adapted from
"Windows Media Player 7 Series: WebApp" by rmellis (ywa.app),
https://github.com/rmellis/Windows-Media-Player-7-WebApp-Clone, licensed GPL-2.0.
The full licence text is in `LICENSE-GPL-2.0.txt`.

Because of that, the player code in this folder is GPL-2.0 when this site is made public:
the source must be offered and the licence kept.

(In this XP repo the `skin/` folder, `player.css`, `index.html` and `console/plate.png` were NOT brought over; only the console player is here.)

`skin/` in the Win95 repo held that project's default-skin images (tabs in three states, transport/controls plate in three states,
top swoosh, corner plates, left extension, transport tile, 16px logo), captured pixel-exact on Dec 20, 2026.
They are Microsoft's Windows Media Player 7 artwork as redistributed by that project. They are NOT cleared:
private spec build only, on Marcellus's decision (route 1). Replace before any public release.

Not taken: its script, CDN scripts, ffmpeg, YouTube/radio/voice features, other skins.

## Artwork
`console/plate.png` is cut from Apple's 1996 home page and is NOT cleared. Marcellus chose on Dec 20 to use it
anyway, knowing a takedown request is possible. If one arrives, delete the file; the player then shows a plain grey body.
