# Steam Plant Archive (XP program)

A self-contained page that shows the archive as a desktop program. It touches nothing else in the site.

- Open it at `/apps/steam-plant/index.html` (add `?embed=1` to hide its own title bar). On the desktop it opens from the "Steam Plant Archive" icon or the Start menu.
- `data.json` holds the records and the timeline. **It is sample data for now.** Replace the file with the real export; the page needs no other change.
- Rules built in: nothing is copied or embedded (every record links to its holder), the rights label is shown as the holder's statement, and "Ask before use" / "Link only" stay visible on every row.
- Rooms: Image Room (search, rights filters, detail), Timeline & Record, Rights check, Sources, About.
- Record fields: `id, title, holder, rights_label, rights_class (public|cc|ask|link), use, url, note, kind, people_possible`.
- Optional `thumb` (https address or site path): shown in the link preview only for `public` or `cc` records. Without it the preview shows the original placeholder drawing. Clicking "Preview & open at the holder" opens a small window (title, description, rights, Open or Cancel) before anyone leaves.

## Filling it from Notion ("sync archive")
Records live in two Notion tables on the XP build plan page: **XP site archive library (Steam Plant)** and **XP site archive timeline (Steam Plant)**.
Each record needs a Link to the holder, a Rights label (the holder's own words) and a Rights class. Rows with "Show on site" unticked are skipped.
When Marcellus says "sync archive", Claude exports the ticked rows to a file, runs `node scripts/archive-sync.mjs rows.json` (which refuses rows with missing links or rights) and opens a pull request that replaces `data.json`. Nothing goes live until it is merged.
