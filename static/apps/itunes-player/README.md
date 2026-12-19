# Music player (brushed-metal mockup)

A self-contained music player page. It touches nothing else in the site.

- Open it at `/apps/itunes-player/index.html` (or open the file directly).
- Later it can be shown inside a desktop window with an iframe pointing at that address.
- `tracks.js` holds the song list, albums and playlists. All tracks are placeholders:
  with no `src`, the player makes a short synthesized demo tune.
- To use real hosted audio, put the file's URL in a track's `src`. For cover art, put an image URL in an album's `art`.
- Look and feel is inspired by classic brushed-metal media players. Everything (CSS, icons, art) is original; no logos and no code copied from any other project.
