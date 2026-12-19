# Music player (brushed-metal, 2005 style)

A self-contained music player page. It touches nothing else in the site.

- Open it at `/apps/itunes-player/index.html`. Add `?chrome=0` to hide its own metal title bar
  (useful when it sits inside a desktop window that already has one).
- Later it can be shown inside a desktop window with an iframe pointing at that address.
- `tracks.js` holds the song list, albums and playlists. Every track is filler: with no `src`,
  the player makes a short synthesized demo tune. Put a hosted audio URL in `src` to play a real file,
  and an image URL in an album's `art` for a real cover.
- `assets/` holds the metal texture, buttons and icons. They are original drawings, made by
  `assets/make_assets.py` (run it again to regenerate them). No logos.

## How it behaves
- Double-click a song, or select it and press Enter, to play. Space pauses. Up/Down move the selection, Left/Right skip.
- Click a column header to sort; click again to reverse. Search filters as you type.
- Browse shows Genre / Artist / Album columns. Unticked songs are skipped.
- Click in My Rating on the selected song to rate it. A play is counted when a song finishes.
- The + button makes a playlist (type a name, press Enter). Drag songs onto it; Delete removes a song from it. Double-click its name to rename.
- "My Top Rated" and "Recently Played" fill themselves from ratings and play counts.
- Play counts, ratings, your playlists and the volume are remembered in the visitor's own browser. Nothing is uploaded.

## Menus, equalizer and visualizer
- The menu bar works: File (new playlist, add songs from your own computer for this visit, exit), Edit, Controls, Visualizer, Advanced and Help.
- The equalizer (blue button, bottom right, or Advanced > Equalizer) has a preamp, 10 bands and presets, and is remembered.
- The visualizer (button next to it, or Ctrl+Y) draws from the music that is playing. Double-click it for full screen.
- Both use the browser's built-in Web Audio, no libraries. One rule that follows from this: a real song hosted on a
  different website must be served with an "Access-Control-Allow-Origin" header, or it will not load. Songs kept in
  this site's own folders need nothing.
- `menus.js` holds all of this; `player.js` is the core player.

The look is modelled on 2005-era screenshots. No code or artwork is copied from any other project.
