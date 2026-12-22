# Site library: photos, films and words

Marcellus fills in three Notion tables. A sync turns them into one file, `static/json/library.json`, which the XP and Win95 sites both read. No code to touch.

| Notion table | What goes in a row |
| --- | --- |
| XP site photo library | one photo: Title, Series, Year, Caption, Order, Photo (drop the file), Alt text, and ticks for Show on XP, Show on Win95, Wallpaper, Profile picture, Favorite, Outtake. Date added fills itself |
| XP site film library | one film: Title, Year, Description, Order, Film (drop the file) or Film link, Poster, Length, Show on XP, Show on Win95 |
| XP site words and links | one line of text or one link, with "Where" saying which program uses it (About, Links, Desktop, Startup, Shared Folder, LAN Party Archive, Photostream, Journal, Webring, Downloads, Internet Explorer, Messenger) |

A row reaches a site only when that site's tick (**Show on XP** or **Show on Win95**) is on. "Private note" is never exported.

## The file: `static/json/library.json` (format version 1)

```json
{
  "version": 1,
  "sample": false,
  "media_base": "",
  "photos": [
    { "id": "p1", "series": "", "title": "", "year": 2019, "caption": "", "alt": "", "order": 1,
      "src": "https://... or path", "width": 1600, "height": 1067,
      "wallpaper": false, "profile": false, "favorite": false, "outtake": false,
      "added": "2026-12-22", "sites": ["xp", "win95"] }
  ],
  "series": [ { "name": "", "order": 1, "count": 1, "cover": "p1" } ],
  "films": [
    { "id": "f1", "title": "", "year": 2019, "description": "", "order": 1,
      "src": "", "poster": "", "length": "0:10", "added": "2026-12-22", "sites": ["xp"] }
  ],
  "words": {
    "About": [ { "key": "", "text": "", "link": "", "order": 1, "sites": ["xp"] } ],
    "Links": [], "Desktop": [], "Startup": [], "Shared Folder": [], "LAN Party Archive": [],
    "Photostream": [], "Journal": [], "Webring": [], "Downloads": [], "Internet Explorer": [], "Messenger": []
  }
}
```
The committed file is empty (`sample: false`, no rows) until Marcellus fills the tables in. Each program must filter on its own site: keep rows whose `sites` includes `"xp"` (or `"win95"`). `outtake` photos are only for the Outtakes folder, not for Photostream or the viewer.

Rules for programs reading it:
- `src`, `poster` are either a path under the site (`files/...`) or a full `https://` URL. Programs must treat both the same. When `media_base` is set, a relative `src` is `media_base + src`.
- Everything is already filtered (only shown rows) and sorted by `order`, then title. Photos keep their order inside a series; `series` is sorted by `order` too (the lowest photo order in it).
- Text fields are plain text. A missing value is an empty string, never null. `width` and `height` may be missing.
- Photos flagged `wallpaper` are the desktop and startup backgrounds. `profile` is for the (on hold) Profile page. `favorite` is for Photostream highlights.
- `words.<Where>` is a list of `{ key, text, link, order }`. `key` is the name Marcellus typed in the Key column (for example `greeting`, `reply 1`, `about`).
- If the file is missing or `photos` is empty, programs show their own empty state. Never crash.
- Version bumps only add fields. A program must ignore fields it doesn't know.

## Where the files live
The repo is public, so photos and films are not committed. The sync uploads them to a host Marcellus chooses (see `scripts/library-sync.mjs`). Until then `src` can be a link he pastes.

## Sync
`node scripts/library-sync.mjs rows.json` where rows.json is `{ "photos": [...], "films": [...], "words": [...] }` with the Notion column names. Fixes are always plain-English messages naming the row.
