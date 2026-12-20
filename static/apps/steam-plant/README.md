# Steam Plant Archive (XP program)

A self-contained page that shows the archive as a desktop program. It touches nothing else in the site.

- Open it at `/apps/steam-plant/index.html` (add `?embed=1` to hide its own title bar). On the desktop it opens from the "Steam Plant Archive" icon or the Start menu.
- `data.json` holds the records and the timeline. **It is sample data for now.** Replace the file with the real export; the page needs no other change.
- Rules built in: nothing is copied or embedded (every record links to its holder), the rights label is shown as the holder's statement, and "Ask before use" / "Link only" stay visible on every row.
- Rooms: Image Room (search, rights filters, detail), Timeline & Record, Rights check, Sources, About.
- Record fields: `id, title, holder, rights_label, rights_class (public|cc|ask|link), use, url, note, kind, people_possible`.
